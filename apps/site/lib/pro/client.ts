'use client';

import { DEFAULT_SETTINGS } from '@awaketab/core';
import { authClient, signOutEverywhere } from '@/lib/auth/client';
import { PRO_ENABLED } from '@/lib/features';
import { SETTINGS_KEY } from '@/lib/tool/settings';
import { isRecord } from '@/lib/tool/store';
import {
  MIX_KEYS,
  STUDIO_KEY,
  type IProAccount,
  type IProDevice,
  type IProLicense,
  type IProSnapshot,
  type IProSource,
  type TDeviceList,
  type TSoundMix,
  type IStudioSettings,
  type TMixKey,
  setProSource,
} from '@/lib/tool/pro';
import { forgetAccount, readAccount } from './account';
import { deviceKind } from './device';
import {
  deactivateDevice,
  fetchActivations,
  forgetLicense,
  isProActive,
  lapseState,
  LICENSE_KEY,
  readLicense,
  renewsAt,
  sha256Hex,
  type IActivation,
} from './license';
import { MAX_DEVICES, portalUrl } from './plans';
import { syncAccount } from './session';

const DEFAULT_STUDIO: IStudioSettings = { lamp: '', glow: 70 };
const DEFAULT_MIX: TSoundMix = { rain: 40, cafe: 0, fire: 25, brown: 0 };

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as unknown;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Blocked storage: the choice lasts for this visit only.
  }
}

function readStudio(): IStudioSettings {
  const raw = readJson(STUDIO_KEY);
  if (!isRecord(raw)) return { ...DEFAULT_STUDIO };
  const lamp = typeof raw.lamp === 'string' && /^#[0-9a-f]{6}$/iu.test(raw.lamp) ? (raw.lamp as `#${string}`) : '';
  const glow = Number(raw.glow);
  return { lamp, glow: Number.isFinite(glow) ? Math.min(100, Math.max(0, Math.round(glow / 5) * 5)) : 70 };
}

function readMix(): TSoundMix {
  const raw = readJson(SETTINGS_KEY);
  const fs = isRecord(raw) && isRecord(raw.focusSound) ? raw.focusSound : null;
  if (!fs || !isRecord(fs.mix)) return { ...DEFAULT_MIX };
  const out = { ...DEFAULT_MIX };
  for (const k of MIX_KEYS) {
    const v = Number(fs.mix[k]);
    out[k] = Number.isFinite(v) && v >= 0 && v <= 1 ? Math.round(v * 20) * 5 : 0;
  }
  return out;
}

function writeMix(mix: TSoundMix): void {
  const raw = readJson(SETTINGS_KEY);
  const base = isRecord(raw) ? raw : { ...DEFAULT_SETTINGS };
  const fs = isRecord(base.focusSound) ? base.focusSound : DEFAULT_SETTINGS.focusSound;
  // Layers this store does not know (the newer sounds) are kept as they are.
  const known = new Set<string>(MIX_KEYS);
  const kept = isRecord(fs.mix) ? Object.entries(fs.mix).filter(([k]) => !known.has(k)) : [];
  const m: Record<string, unknown> = Object.fromEntries(kept);
  for (const k of MIX_KEYS) if (mix[k] > 0) m[k] = mix[k] / 100;
  writeJson(SETTINGS_KEY, { ...DEFAULT_SETTINGS, ...base, focusSound: { ...fs, mix: m } });
}

function accountFrom(): IProAccount | null {
  const acct = readAccount();
  return acct ? { name: acct.name, method: acct.method } : null;
}

function licenseFrom(): IProLicense | null {
  const lic = readLicense();
  if (!lic) return null;
  return {
    plan: lic.plan === 'pro_lifetime' ? 'lifetime' : lic.plan === 'pro_monthly' ? 'monthly' : 'yearly',
    periodEnd: renewsAt(lic),
    until: lic.exp * 1000,
    lapse: lapseState(lic.plan, lic.exp),
  };
}

async function devicesFrom(rows: IActivation[]): Promise<IProDevice[]> {
  const here = readLicense()?.deviceId;
  const hereHash = here ? await sha256Hex(here) : '';
  return rows
    .map((row) => ({
      id: row.devHash,
      name: row.label,
      kind: deviceKind(row.label),
      lastSeen: row.at,
      current: row.devHash === hereHash,
    }))
    .sort((a, b) => Number(b.current) - Number(a.current) || a.name.localeCompare(b.name));
}

// The real Pro data behind the tool's Pro views: licence and devices from the licence API, the account from the
// sign-in session (noted on the device as at.v1.account), Face studio and the mixer in local storage.
export function createProSource(): IProSource {
  const subs = new Set<() => void>();
  let snap: IProSnapshot | null = null;
  let devices: IProDevice[] = [];
  let list: TDeviceList = readLicense() ? 'loading' : 'none';
  let expired = false;
  let loading: Promise<void> | null = null;

  const build = (): IProSnapshot => ({
    isPro: isProActive(),
    account: accountFrom(),
    license: licenseFrom(),
    expired,
    devices,
    list,
    maxDevices: MAX_DEVICES,
    studio: readStudio(),
    mix: readMix(),
  });
  const emit = (patch?: Partial<IProSnapshot>) => {
    snap = { ...build(), ...(snap ? { studio: snap.studio, mix: snap.mix } : {}), ...patch };
    for (const cb of subs) cb();
  };
  const refreshDevices = () => {
    loading ??= (async () => {
      const answer = await fetchActivations();
      if (answer === 'none' || (answer !== 'offline' && answer.revoked)) {
        devices = [];
        list = 'none';
      } else if (answer === 'offline' || !Array.isArray(answer.activations)) {
        // No answer is "try again", never "no screens".
        list = 'offline';
      } else {
        devices = await devicesFrom(answer.activations);
        list = 'ready';
      }
      loading = null;
      emit();
    })();
  };
  const refreshSession = async () => {
    const result = await syncAccount();
    if (result.state === 'signed-out') expired = result.expired;
    else if (result.state === 'signed-in') expired = false;
    emit();
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === LICENSE_KEY) refreshDevices();
    emit();
  };
  const onLicense = () => {
    refreshDevices();
    emit();
  };
  const onAccount = () => emit();

  return {
    getSnapshot() {
      snap ??= build();
      return snap;
    },
    subscribe(cb) {
      subs.add(cb);
      if (subs.size === 1) {
        window.addEventListener('storage', onStorage);
        window.addEventListener('at:license', onLicense);
        window.addEventListener('at:account', onAccount);
        if (PRO_ENABLED) {
          refreshDevices();
          void refreshSession();
        }
      }
      return () => {
        subs.delete(cb);
        if (subs.size === 0) {
          window.removeEventListener('storage', onStorage);
          window.removeEventListener('at:license', onLicense);
          window.removeEventListener('at:account', onAccount);
        }
      };
    },
    setStudio(patch) {
      const current = snap ?? build();
      emit({ studio: { ...current.studio, ...patch } });
    },
    // Face studio is free: the look is saved on this device whatever the plan.
    saveStudio() {
      writeJson(STUDIO_KEY, { v: 1, ...(snap ?? build()).studio });
      return Promise.resolve();
    },
    setMix(key: TMixKey, value: number) {
      const current = snap ?? build();
      const mix = { ...current.mix, [key]: Math.min(100, Math.max(0, Math.round(value / 5) * 5)) };
      writeMix(mix);
      emit({ mix });
    },
    async removeDevice(id) {
      const here = devices.find((d) => d.id === id)?.current === true;
      const rows = await deactivateDevice(id);
      if (!rows) return false;
      if (here) {
        // This browser is no longer an activation, so its stored licence is dead.
        devices = [];
        list = 'none';
        forgetLicense();
      } else {
        devices = await devicesFrom(rows);
      }
      emit();
      return true;
    },
    reloadDevices() {
      list = 'loading';
      emit();
      refreshDevices();
    },
    async signOut() {
      await signOutEverywhere();
      forgetAccount();
      emit();
    },
    // Removes the sign-in account and this device's note of it; the purchase record stays with the payment provider.
    async deleteAccount() {
      try {
        await authClient.deleteUser();
      } catch {
        // Offline or no session: the device copy below is still removed.
      }
      forgetAccount();
      emit();
    },
    exportData() {
      const data: Record<string, unknown> = {};
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith('at.v1.') && k !== LICENSE_KEY) data[k] = readJson(k);
      }
      return Promise.resolve(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    },
    billingUrl: () => portalUrl(),
  };
}

let connected = false;

// Call once on the client (the tool does it on mount) to swap the tool's placeholder for the real data.
export function connectPro(): void {
  if (connected || typeof window === 'undefined') return;
  connected = true;
  setProSource(createProSource());
}
