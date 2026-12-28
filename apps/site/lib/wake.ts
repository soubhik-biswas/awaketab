import { useSyncExternalStore } from 'react';
import {
  createStorage,
  creditMinutes,
  countDay,
  type ISession as IStoredSession,
  type TEndReason,
} from '@awaketab/core';
import { createWakeLock, type IChangeEvent, type IWakeLockHandle, type TLockState } from '@awaketab/wake';
import {
  IDLE_SESSION,
  isAwake,
  isDue,
  isLive,
  reduce,
  type ISession,
  type TLockMode,
  type TSessionEvent,
} from '@/lib/tool/session';

export { elapsedSec, isAwake, isLive, remainSec } from '@/lib/tool/session';
export type { TPauseReason, TWakeState } from '@/lib/tool/session';

type TAnnounceKind = 'start' | 'extend' | 'lowtime' | 'hidden' | 'refused' | 'paused' | 'ended';
type TFinishReason = 'completed' | 'user';

interface IAnnounce {
  id: number;
  kind: TAnnounceKind;
  endsAt: number | null;
  extendSec: number;
}

export interface IWakeSnapshot extends ISession {
  peerHolds: boolean;
  announce: IAnnounce | null;
  // When a refused session with a fixed end stopped counting, so its clock can stand still.
  frozenAt?: number | null;
}

interface IStopped {
  snap: IWakeSnapshot;
  awakeSec: number;
  sessionId: string;
  fixedEnd: number | null;
  at: number;
}

interface IFinished {
  startedAt: number;
  endedAt: number;
  totalSec: number;
  awakeSec: number;
  reason: TFinishReason;
}

type TEvents = {
  lowtime: { endsAt: number };
  ended: { endedAt: number };
  extended: { sec: number; endsAt: number };
  refused: { advice: IWakeSnapshot['advice'] };
  finished: IFinished;
};

type TListener<K extends keyof TEvents> = (ev: TEvents[K]) => void;

const LOW_TIME_SEC = 300;
const RESUME_NO_END_MS = 12 * 3_600_000;
const CHANNEL = 'awaketab';
// A tab that holds the lock says so every few seconds; one that has been silent this long is taken for closed.
const HEARTBEAT_MS = 3_000;
const PEER_TIMEOUT_MS = 10_000;
// A refused lock is asked for again this often while the tab is in view.
const RETRY_MS = 15_000;

const INITIAL: IWakeSnapshot = { ...IDLE_SESSION, peerHolds: false, announce: null };

class WakeController {
  private snap: IWakeSnapshot = { ...INITIAL };
  private readonly subs = new Set<() => void>();
  private readonly events: { [K in keyof TEvents]: Set<TListener<K>> } = {
    lowtime: new Set(),
    ended: new Set(),
    extended: new Set(),
    refused: new Set(),
    finished: new Set(),
  };
  private native: IWakeLockHandle | null = null;
  private video: IWakeLockHandle | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private channel: BroadcastChannel | null = null;
  private readonly peers = new Map<string, number>();
  private readonly tabId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random());
  private sessionId = '';
  private awakeSec = 0;
  private announceId = 0;
  private started = false;
  private finishing = false;
  private untapped = false;
  private failed = false;
  private beatAt = 0;
  // The end time the person asked for by the clock. It never moves, unlike the end of a length.
  private fixedEnd: number | null = null;
  private stopped: IStopped | null = null;
  private readonly store = typeof window === 'undefined' ? null : createStorage();

  subscribe = (cb: () => void): (() => void) => {
    this.boot();
    this.subs.add(cb);
    return () => {
      this.subs.delete(cb);
    };
  };

  getSnapshot = (): IWakeSnapshot => this.snap;

  getServerSnapshot = (): IWakeSnapshot => INITIAL;

  on<K extends keyof TEvents>(type: K, cb: TListener<K>): () => void {
    this.events[type].add(cb);
    return () => {
      this.events[type].delete(cb);
    };
  }

  private emit<K extends keyof TEvents>(type: K, ev: TEvents[K]) {
    for (const cb of this.events[type]) this.safely(() => cb(ev));
  }

  // Bookkeeping around the session (stats, storage, listeners) must never stop the clock or keep the lock held, so
  // its failures are logged once and left behind.
  private safely(fn: () => void) {
    try {
      fn();
    } catch (error) {
      this.report(error);
    }
  }

  private report(error: unknown) {
    if (this.failed) return;
    this.failed = true;
    console.error(error);
  }

  private notify() {
    for (const cb of this.subs) cb();
  }

  private send(e: TSessionEvent, extra: Partial<IWakeSnapshot> = {}) {
    const before = this.snap;
    const next = reduce(before, e);
    if (next === before && Object.keys(extra).length === 0) return;
    this.snap = { ...before, ...next, ...extra };
    this.notify();
  }

  private patch(extra: Partial<IWakeSnapshot>) {
    this.snap = { ...this.snap, ...extra };
    this.notify();
  }

  private say(kind: TAnnounceKind, extendSec = 0): Pick<IWakeSnapshot, 'announce'> {
    this.announceId += 1;
    return { announce: { id: this.announceId, kind, endsAt: this.snap.endsAt, extendSec } };
  }

  private holding(): boolean {
    return this.native?.state === 'held' || this.video?.state === 'fallback';
  }

  private boot() {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;
    this.native = createWakeLock({ fallback: 'none', reacquireOnVisible: false });
    this.video = createWakeLock({ wakeLock: null, fallback: 'video', reacquireOnVisible: false });
    this.native.on('change', (e) => this.onLock('native', e));
    this.video.on('change', (e) => this.onLock('video', e));
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pagehide', this.onPageHide);
    this.openChannel();
    this.snap = { ...this.snap, now: Date.now(), supported: this.native.supported };
    this.restore();
    this.schedule();
    // A session that survived a reload asks for its lock again by itself: a visible page needs no tap for it in
    // Chromium and Firefox. Where the browser does want one, the session waits as "Needs you".
    if (this.snap.state === 'needsyou' && this.native.supported && document.visibilityState === 'visible') {
      void this.acquire('native', true);
    }
  }

  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(this.tick, 1000 - (Date.now() % 1000) + 5);
  }

  // Whatever goes wrong inside a tick, the next one is still scheduled: a session must always reach its end.
  private tick = () => {
    try {
      this.step(Date.now());
    } catch (error) {
      this.report(error);
    } finally {
      this.schedule();
    }
  };

  private step(now: number) {
    const s = this.snap;
    this.beat(now);
    this.retry(now);
    if (this.stand(now)) return;
    if (isAwake(s.state)) {
      this.awakeSec += 1;
      if (this.awakeSec % 60 === 0) this.safely(() => this.creditMinute(now));
    }
    if (isDue(s, now)) {
      this.send({ type: 'tick', now });
      void this.finish('completed');
      return;
    }
    let extra: Partial<IWakeSnapshot> = {};
    if (isAwake(s.state) && s.pausedAt === null && s.endsAt !== null) {
      const before = Math.ceil((s.endsAt - s.now) / 1000);
      const left = Math.ceil((s.endsAt - now) / 1000);
      if (before > LOW_TIME_SEC && left <= LOW_TIME_SEC) {
        extra = this.say('lowtime');
        this.emit('lowtime', { endsAt: s.endsAt });
      }
    }
    this.send({ type: 'tick', now }, extra);
    if (isLive(this.snap.state) && now % 15_000 < 1000) this.safely(() => this.persist());
  }

  // A refused session is not awake, so its length does not run down: the end moves along with the clock.
  private stand(now: number): boolean {
    const s = this.snap;
    if (s.state !== 'blocked' || s.endsAt === null || this.fixedEnd !== null) return false;
    const gap = Math.max(0, now - s.now);
    this.send({ type: 'tick', now }, { endsAt: s.endsAt + gap, pausedMs: s.pausedMs + gap });
    if (now % 15_000 < 1000) this.safely(() => this.persist());
    return true;
  }

  // Battery saver may be off again, or a power setting changed: the session picks up by itself. An address without
  // https stays refused, so it is not asked again.
  private retry(now: number) {
    const s = this.snap;
    if (s.state !== 'blocked' || s.advice === 'insecure_context' || document.visibilityState !== 'visible') return;
    if (now - (s.checkedAt ?? 0) >= RETRY_MS) this.checkAgain();
  }

  // While this tab keeps the screen awake it repeats its lock state, and peers that have gone quiet are dropped.
  private beat(now: number) {
    if (isAwake(this.snap.state) && now - this.beatAt >= HEARTBEAT_MS) {
      this.beatAt = now;
      this.post({ type: 'lock', tabId: this.tabId, ts: now, state: this.lockNow() });
    }
    for (const [id, seen] of this.peers) {
      if (now - seen > PEER_TIMEOUT_MS) this.peers.delete(id);
    }
    this.syncPeers();
  }

  private lockNow(): TLockState {
    if (!isAwake(this.snap.state)) return 'idle';
    return (this.snap.mode === 'video' ? this.video?.state : this.native?.state) ?? 'idle';
  }

  private syncPeers() {
    const holds = this.peers.size > 0 && !isAwake(this.snap.state);
    if (holds !== this.snap.peerHolds) this.patch({ peerHolds: holds });
  }

  // The lock is asked for again whenever the tab comes back into view.
  private onVisibility = () => {
    const now = Date.now();
    if (document.visibilityState === 'hidden') {
      if (isAwake(this.snap.state)) this.send({ type: 'hidden', now }, this.say('hidden'));
      return;
    }
    if (!this.stand(now)) this.send({ type: 'tick', now });
    this.beat(now);
    const s = this.snap;
    if (isDue(s, now)) {
      void this.finish('completed');
      return;
    }
    if (s.state === 'needsyou' && s.pausedAt === null) {
      void this.acquire(s.mode === 'video' ? 'video' : 'native', true);
    }
  };

  private onPageHide = () => {
    this.settleStop();
    this.persist();
    this.post({ type: 'bye', tabId: this.tabId, ts: Date.now() });
  };

  private onLock(which: TLockMode, e: IChangeEvent) {
    const s = this.snap;
    if (!isLive(s.state)) return;
    if (s.mode !== null && s.mode !== which && e.to !== 'held' && e.to !== 'fallback') return;
    this.post({ type: 'lock', tabId: this.tabId, ts: Date.now(), state: e.to });
    if (s.pausedAt !== null) return;
    const now = Date.now();
    if (e.to === 'held' || e.to === 'fallback') {
      this.untapped = false;
      const wasStarting = s.state === 'starting';
      this.send({ type: 'held', mode: which, now }, wasStarting ? this.say('start') : {});
      this.persist();
      return;
    }
    if (e.to === 'lost' && e.reason === 'released_hidden') {
      if (isAwake(s.state)) this.send({ type: 'hidden', now }, this.say('hidden'));
      return;
    }
    // A fallback clip that stopped playing keeps nothing awake: the session waits for a tap, which can restart it.
    if (e.to === 'lost' && which === 'video') {
      if (isAwake(s.state)) this.send({ type: 'hidden', now }, { advice: e.advice ?? null, checkedAt: now });
      return;
    }
    if (e.to === 'denied' || e.to === 'unsupported') this.refused(which, e.to, e.advice ?? null);
  }

  private refused(which: TLockMode, to: 'denied' | 'unsupported', advice: IWakeSnapshot['advice']) {
    // Asked without a tap: a refusal that names no cause means the browser wants one, which acquire() settles.
    if (this.untapped && noCause(advice)) return;
    const before = this.snap.state;
    this.send({ type: 'refused', mode: which, to, advice, held: this.holding(), now: Date.now() });
    const after = this.snap.state;
    if (after === before) return;
    if (after === 'blocked') {
      this.patch({ ...this.say('refused'), frozenAt: this.fixedEnd === null ? null : Date.now() });
      this.emit('refused', { advice });
    }
    this.persist();
  }

  private async acquire(which: TLockMode, untapped = false) {
    const handle = which === 'native' ? this.native : this.video;
    if (!handle) return;
    this.untapped = untapped;
    if (which === 'video') void this.native?.release();
    else void this.video?.release();
    const result = await handle.request();
    const s = this.snap;
    if (!isLive(s.state) || s.pausedAt !== null) return;
    if (result === 'held' || result === 'fallback') {
      if (s.state !== 'running' && s.state !== 'fallback') {
        this.onLock(which, { from: 'requesting', to: result, reason: 'acquired', at: Date.now() });
      }
      return;
    }
    if (result === 'denied' || result === 'unsupported') {
      const advice = handle.advice;
      if (untapped && !this.holding() && (s.pauseReason === 'hidden' || noCause(advice))) {
        this.patch({ state: 'needsyou', advice, checkedAt: Date.now() });
        this.persist();
        return;
      }
      if (s.state !== 'blocked' && s.state !== 'unsupported' && s.state !== 'needsyou') {
        this.refused(which, result, advice);
      }
    }
  }

  private async releaseAll() {
    await Promise.all([this.native?.release(), this.video?.release()]);
    this.post({ type: 'lock', tabId: this.tabId, ts: Date.now(), state: 'idle' });
  }

  start(totalSec = this.snap.totalSec) {
    this.boot();
    const s = this.snap;
    if (s.state === 'starting' || isAwake(s.state)) return;
    this.settleStop();
    this.fixedEnd = null;
    const now = Date.now();
    this.sessionId = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(now);
    this.awakeSec = 0;
    this.send(
      { type: 'start', now, totalSec, supported: this.native ? this.native.supported : true },
      { peerHolds: false },
    );
    if (this.snap.state === 'starting') void this.acquire('native');
  }

  useFallback() {
    this.boot();
    const s = this.snap;
    if (s.state === 'unsupported' || s.state === 'idle' || s.state === 'ended') {
      this.settleStop();
      this.sessionId = String(Date.now());
      this.awakeSec = 0;
    }
    this.send({ type: 'fallback', now: Date.now() });
    void this.acquire('video');
  }

  checkAgain() {
    const s = this.snap;
    if (s.state !== 'blocked' && s.state !== 'needsyou') return;
    this.patch({ checkedAt: Date.now() });
    void this.acquire('native');
  }

  pause() {
    const before = this.snap.state;
    this.send({ type: 'pause', now: Date.now() });
    if (this.snap.state === before) return;
    // A pause moves the end, so the time asked for no longer holds.
    this.fixedEnd = null;
    this.patch(this.say('paused'));
    void this.releaseAll();
    this.persist();
  }

  resume() {
    const s = this.snap;
    if (s.state !== 'paused' && s.state !== 'needsyou') return;
    this.send({ type: 'resume', now: Date.now() });
    void this.acquire(s.mode === 'video' ? 'video' : 'native');
  }

  toggle() {
    const s = this.snap.state;
    if (s === 'idle' || s === 'ended') this.start();
    else if (s === 'paused' || s === 'needsyou') this.resume();
    else if (isAwake(s)) this.pause();
  }

  stop() {
    const s = this.snap;
    if (isLive(s.state)) this.safely(() => this.record('user', Date.now()));
    void this.releaseAll();
    this.send({ type: 'stop', now: Date.now() });
    this.clearSession();
  }

  // The person's Stop. It can be taken back until settleStop, so the session is only written down then.
  stopWithUndo() {
    const s = this.snap;
    if (!isLive(s.state)) {
      this.stop();
      return;
    }
    this.settleStop();
    this.stopped = {
      snap: s,
      awakeSec: this.awakeSec,
      sessionId: this.sessionId,
      fixedEnd: this.fixedEnd,
      at: Date.now(),
    };
    void this.releaseAll();
    this.send({ type: 'stop', now: Date.now() });
    this.clearSession();
  }

  undoStop() {
    const was = this.stopped;
    if (!was) return;
    const now = Date.now();
    const paused = was.snap.pausedAt !== null;
    if (isLive(this.snap.state) || (!paused && was.snap.endsAt !== null && was.snap.endsAt <= now)) {
      this.settleStop();
      return;
    }
    this.stopped = null;
    this.sessionId = was.sessionId;
    this.awakeSec = was.awakeSec;
    this.fixedEnd = was.fixedEnd;
    this.patch({ ...was.snap, now, state: paused ? 'paused' : 'starting', announce: null });
    this.persist();
    if (!paused) void this.acquire(was.snap.mode === 'video' ? 'video' : 'native');
  }

  settleStop() {
    const was = this.stopped;
    if (!was) return;
    this.stopped = null;
    this.safely(() => this.record('user', was.at, was.snap, was.awakeSec));
  }

  // From an ended session a further stretch starts fresh; otherwise it moves the end time.
  extend(sec: number) {
    const s = this.snap;
    if (sec <= 0) return;
    this.fixedEnd = null;
    if (s.state === 'ended' || s.state === 'idle') {
      this.settleStop();
      this.sessionId = String(Date.now());
      this.awakeSec = 0;
      this.send({ type: 'extend', sec, now: Date.now() }, { peerHolds: false });
      void this.acquire('native');
      this.announceExtend(sec);
      return;
    }
    const before = this.snap.endsAt;
    this.send({ type: 'extend', sec, now: Date.now() });
    if (this.snap.endsAt === before) return;
    this.announceExtend(sec);
    this.persist();
  }

  private announceExtend(sec: number) {
    const endsAt = this.snap.endsAt ?? Date.now();
    this.patch(this.say('extend', sec));
    this.emit('extended', { sec, endsAt });
  }

  undoExtend() {
    this.send({ type: 'undo', now: Date.now() });
    this.persist();
  }

  // Keep awake until a wall-clock time: moves a live session's end, or starts one from idle. `fixed` is an end the
  // person asked for by the clock.
  until(endsAt: number, fixed = true) {
    const s = this.snap;
    if (!isLive(s.state) || s.endsAt === null) {
      const sec = Math.round((endsAt - Date.now()) / 1000);
      if (sec <= 0) return;
      this.start(sec);
      if (fixed) this.fixedEnd = endsAt;
      return;
    }
    this.fixedEnd = fixed ? endsAt : null;
    this.send({ type: 'until', endsAt, now: Date.now() });
    this.persist();
  }

  setLength(totalSec: number) {
    this.fixedEnd = null;
    this.send({ type: 'length', sec: totalSec, now: Date.now() });
    if (isLive(this.snap.state)) this.persist();
  }

  takeOver() {
    for (const target of this.peers.keys()) {
      this.post({ type: 'intent', tabId: this.tabId, ts: Date.now(), target, action: 'stop' });
    }
    this.peers.clear();
    this.patch({ peerHolds: false });
    this.start();
  }

  dismissPeer() {
    this.patch({ peerHolds: false });
  }

  private async finish(reason: TFinishReason) {
    // A tick and a return to the tab can both find the session due; it is recorded once.
    if (this.finishing) return;
    this.finishing = true;
    const s = this.snap;
    const endedAt = s.endsAt ?? Date.now();
    try {
      this.safely(() => this.record(reason, endedAt));
      await this.releaseAll();
      this.send({ type: 'end', now: Date.now() }, this.say('ended'));
      this.emit('ended', { endedAt });
      this.safely(() => this.clearSession());
    } finally {
      this.finishing = false;
    }
  }

  private record(reason: TFinishReason, endedAt: number, s = this.snap, awakeSec = this.awakeSec) {
    if (s.startedAt === null) return;
    const stats = this.store?.stats();
    if (stats && this.store) {
      if (awakeSec % 60 >= 30) creditMinutes(stats, endedAt, 1);
      if (awakeSec >= 60) {
        stats.sessions += 1;
        stats.daySessions = countDay(stats.daySessions, endedAt);
      }
      stats.lastSessionAt = endedAt;
      this.store.writeStats(stats);
    }
    this.emit('finished', { startedAt: s.startedAt, endedAt, totalSec: s.totalSec, awakeSec, reason });
    this.awakeSec = 0;
  }

  private creditMinute(now: number) {
    if (!this.store) return;
    const stats = this.store.stats();
    creditMinutes(stats, now, 1);
    this.store.writeStats(stats);
  }

  private persist() {
    const s = this.snap;
    if (!this.store || s.startedAt === null || !isLive(s.state)) return;
    const status = s.pausedAt !== null ? 'paused' : 'active';
    const session: IStoredSession = {
      v: 1,
      id: this.sessionId || String(s.startedAt),
      // The stored end is the real one; the plan's span leaves the paused time out.
      plan: s.endsAt === null ? { type: 'indefinite' } : { type: 'duration', ms: s.endsAt - s.pausedMs - s.startedAt },
      presetId: presetIdOf(s.totalSec),
      mode: 'standard',
      startedAt: s.startedAt,
      endsAt: s.endsAt,
      status,
      pausedAt: s.pausedAt,
      pausedMs: s.pausedMs,
      endedAt: null,
      endReason: null,
      awakeSeconds: this.awakeSec,
      modeState: {},
      source: 'web',
    };
    this.store.writeSession(session);
  }

  private clearSession() {
    const cur = this.store?.session();
    if (!cur || !this.store) return;
    const reason: TEndReason = this.snap.state === 'ended' ? 'completed' : 'user';
    this.store.writeSession({
      ...cur,
      status: reason === 'completed' ? 'completed' : 'aborted',
      endedAt: Date.now(),
      endReason: reason,
    });
  }

  // A session that was live when the tab closed comes back as "Needs you" until its lock has been asked for again.
  private restore() {
    const saved = this.store?.session();
    if (!saved || (saved.status !== 'active' && saved.status !== 'paused') || saved.source !== 'web') return;
    const now = Date.now();
    const endsAt = saved.endsAt;
    const paused = saved.status === 'paused' && saved.pausedAt !== null;
    const left = endsAt === null ? null : endsAt - (paused && saved.pausedAt !== null ? saved.pausedAt : now);
    if (left !== null && left <= 0) return;
    if (endsAt === null && now - saved.startedAt > RESUME_NO_END_MS) return;
    const totalSec =
      saved.plan.type === 'duration'
        ? Math.round(saved.plan.ms / 1000)
        : endsAt === null
          ? 0
          : Math.round((endsAt - saved.startedAt) / 1000);
    this.sessionId = saved.id;
    this.awakeSec = saved.awakeSeconds;
    this.snap = {
      ...this.snap,
      state: paused ? 'paused' : 'needsyou',
      pauseReason: paused ? 'user' : null,
      totalSec,
      startedAt: saved.startedAt,
      endsAt,
      pausedAt: paused ? saved.pausedAt : null,
      pausedMs: saved.pausedMs,
    };
  }

  private openChannel() {
    if (typeof BroadcastChannel === 'undefined') return;
    this.channel = new BroadcastChannel(CHANNEL);
    this.channel.addEventListener('message', (ev: MessageEvent<TTabMessage | null>) => {
      const msg = ev.data;
      if (!msg || msg.tabId === this.tabId) return;
      const now = Date.now();
      if (msg.type === 'hello') this.post({ type: 'lock', tabId: this.tabId, ts: now, state: this.lockNow() });
      if (msg.type === 'lock') {
        if (msg.state === 'held' || msg.state === 'fallback') this.peers.set(msg.tabId, now);
        else this.peers.delete(msg.tabId);
      }
      if (msg.type === 'bye') this.peers.delete(msg.tabId);
      if (msg.type === 'intent' && msg.target === this.tabId && msg.action === 'stop') this.stop();
      this.syncPeers();
    });
    this.post({ type: 'hello', tabId: this.tabId, ts: Date.now() });
  }

  private post(msg: TTabMessage) {
    try {
      this.channel?.postMessage(msg);
    } catch {
      this.channel = null;
    }
  }

  // Dev-only: the QA tray jumps straight to a drawn state without asking the browser.
  qaJump(patch: Partial<IWakeSnapshot>) {
    this.boot();
    void this.releaseAll();
    this.awakeSec = 0;
    this.patch({ now: Date.now(), ...patch });
  }

  qaEnded() {
    this.emit('ended', { endedAt: this.snap.endedAt ?? Date.now() });
  }
}

type TTabMessage =
  | { type: 'hello'; tabId: string; ts: number }
  | { type: 'lock'; tabId: string; ts: number; state: TLockState }
  | { type: 'intent'; tabId: string; ts: number; target: string; action: 'stop' | 'add'; ms?: number }
  | { type: 'bye'; tabId: string; ts: number };

const noCause = (advice: IWakeSnapshot['advice']): boolean => advice === null || advice === 'hidden_document';

function presetIdOf(sec: number): IStoredSession['presetId'] {
  const map: Record<number, IStoredSession['presetId']> = {
    0: 'pinf',
    900: 'p15',
    1800: 'p30',
    2700: 'p45',
    3600: 'p60',
    7200: 'p120',
    14400: 'p240',
  };
  return map[sec] ?? 'custom';
}

export const wake = new WakeController();

export function useWake(): IWakeSnapshot {
  return useSyncExternalStore(wake.subscribe, wake.getSnapshot, wake.getServerSnapshot);
}
