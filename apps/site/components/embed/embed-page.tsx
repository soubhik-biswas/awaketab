'use client';

import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { CodeBlock } from '@/components/site/article/code-block';
import { WRAP } from '@/components/site/article/frame';
import { DataTable, tx } from '@/components/site/blocks';
import { Opening } from '@/components/site/page-hero';
import { Page } from '@/components/site/page-parts';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { LOCALE_META } from '@/i18n/locales';
import {
  EMBED_BOX,
  EMBED_CREDIT_URL,
  EMBED_LOCALES,
  EMBED_MODES,
  EMBED_PRESETS,
  EMBED_SIZES,
  EMBED_THEMES,
  embedPath,
  embedQuery,
  reservedHeight,
  type TEmbedLocale,
} from '@/lib/embed/protocol';
import {
  DEFAULT_SNIPPET,
  iframeSnippet,
  loaderSnippet,
  SNIPPET_SANDBOX,
  type ISnippetOptions,
} from '@/lib/embed/snippet';
import type { TToken } from '@/lib/markdown';
import { cn } from '@/lib/utils';

const LENGTHS = EMBED_PRESETS.filter((p) => p !== 'until');
// The sample page belongs to somebody else, so it has its own type.
const SAMPLE = 'font-[Georgia,serif]';
const API_CODE = `AwakeTabEmbed.on("state", (s) => console.log(s.status));
button.onclick = () =>
  AwakeTabEmbed.start({ preset: "p30" });
AwakeTabEmbed.setTheme("dark");
AwakeTabEmbed.stop();`;
const ATTRIBUTES: ReadonlyArray<readonly [string, string]> = [
  ['data-mode', EMBED_MODES.join(', ')],
  ['data-theme', EMBED_THEMES.join(', ')],
  ['data-size', EMBED_SIZES.join(', ')],
  ['data-preset', EMBED_PRESETS.join(', ')],
  ['data-until', '17:30, data-preset="until"'],
  ['data-lang', EMBED_LOCALES.join(', ')],
];

const noop = () => () => undefined;
const useOrigin = () =>
  useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => 'https://awaketab.com',
  );

function Segments<T extends string>({
  label,
  value,
  options,
  onChange,
  help,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
  help?: string;
}) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <span id={id} className="type-small font-semibold">
        {label}
      </span>
      <ToggleGroup
        type="single"
        variant="segment"
        value={value}
        onValueChange={(v) => {
          const next = options.find((o) => o.value === v);
          if (next) onChange(next.value);
        }}
        aria-labelledby={id}
        {...(help ? { 'aria-describedby': `${id}-help` } : {})}
        className="w-full"
      >
        {options.map((o) => (
          <ToggleGroupItem key={o.value} value={o.value} className="flex-1 px-1 type-small whitespace-normal">
            {o.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {help && (
        <p id={`${id}-help`} className="m-0 type-small text-ink-2">
          {help}
        </p>
      )}
    </div>
  );
}

function Preview({ opts, lang }: { opts: ISnippetOptions; lang: TEmbedLocale }) {
  const tf = useTranslations('embed');
  const slot = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const src = useMemo(() => `${embedPath(lang)}?${embedQuery({ ...opts, lang }, '')}`, [opts, lang]);
  const box = EMBED_BOX[opts.size];
  useLayoutEffect(() => {
    const el = slot.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setWidth(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={slot}>
      <iframe
        key={src}
        src={src}
        title={tf('frame.title')}
        allow="screen-wake-lock"
        referrerPolicy="strict-origin"
        sandbox={SNIPPET_SANDBOX}
        className="block max-w-full border-0"
        style={{
          width: box.width,
          height: reservedHeight(opts, width),
          borderRadius: box.radius,
          colorScheme: 'light dark',
        }}
      />
      <a
        href={EMBED_CREDIT_URL}
        rel="nofollow"
        className="mt-1 inline-flex min-h-11 items-center type-caption text-inherit underline underline-offset-3"
      >
        {tf('attribution')}
      </a>
    </div>
  );
}

// The builder's code: a change shows at once, and copying says so for two seconds or selects the code for the keys.
function YourCode({ code }: { code: string }) {
  const t = useTranslations('surfaces.embedPage');
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const line = useRef<HTMLElement | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const select = () => {
    setState('failed');
    if (line.current) window.getSelection()?.selectAllChildren(line.current);
  };
  const copy = async () => {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      select();
      return;
    }
    setState('done');
    timer.current = window.setTimeout(() => setState('idle'), 2000);
  };
  const done = state === 'done';
  const face =
    'col-start-1 row-start-1 inline-flex items-center justify-center gap-2.5 transition-opacity duration-quick';
  return (
    <section aria-labelledby="embed-code" className="order-3 min-w-0">
      <h2 id="embed-code" className="m-0 type-subhead">
        {t('page.code')}
      </h2>
      <pre className="m-0 mt-3 rounded-control bg-well p-4 font-mono type-small leading-[1.6] font-medium wrap-anywhere whitespace-pre-wrap">
        <code ref={line} className="font-[inherit]">
          {code}
        </code>
      </pre>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button
          type="button"
          size="md"
          className="w-full min-w-46 min-[600px]:w-auto"
          onClick={() => {
            void copy();
          }}
        >
          <span className="grid">
            <span aria-hidden={done} className={cn(face, done && 'opacity-0')}>
              <Copy aria-hidden="true" />
              {t('page.copy')}
            </span>
            <span aria-hidden={!done} className={cn(face, !done && 'opacity-0')}>
              <Check aria-hidden="true" />
              {t('copied')}
            </span>
          </span>
        </Button>
        <p className="m-0 flex-[1_1_240px] type-small">
          {state === 'failed' ? (
            <b className="font-semibold">{t('page.copyFailed')}</b>
          ) : done ? (
            <b className="font-semibold">{t('page.pasteNow')}</b>
          ) : (
            t('page.paste')
          )}{' '}
          {t('page.credit')}
        </p>
        <span role="status" className="sr-only">
          {done ? `${t('copied')}. ${t('page.pasteNow')}` : state === 'failed' ? t('page.copyFailed') : ''}
        </span>
      </div>
    </section>
  );
}

// The website widget's page: settings, the live widget on a sample recipe page, the code to paste and a reference.
export function EmbedPage() {
  const t = useTranslations('surfaces.embedPage');
  const tf = useTranslations('embed');
  const tc = useTranslations('content');
  const origin = useOrigin();
  const uid = useId();
  const [opts, setOpts] = useState<ISnippetOptions>(DEFAULT_SNIPPET);
  const set = (patch: Partial<ISnippetOptions>) => setOpts((o) => ({ ...o, ...patch }));
  const lang: TEmbedLocale = opts.lang ?? 'en';
  const snippet = loaderSnippet(opts, origin);
  const frame = iframeSnippet(opts, tf('frame.title'), origin, tf('attribution'));
  const block = (file: string, code: string) => (
    <CodeBlock
      file={file}
      lines={code.split('\n').map((l): TToken[] => [['id', l]])}
      copy={tc('copy')}
      copied={tc('copied')}
      copyLabel={tc('copyFile', { file })}
      scrollLabel={tc('codeScroll', { file })}
    />
  );

  return (
    <Page className="pb-0 min-[600px]:pb-0">
      <Opening>
        <div className="max-w-[760px] pt-2 pb-8">
          <h1 className="m-0 type-title">{t('h1')}</h1>
          <p className="m-0 mt-4.5 at-lead">{t('page.lead')}</p>
        </div>
      </Opening>

      <section
        aria-labelledby={`${uid}-build`}
        className={cn(
          'grid items-start gap-8 py-8 min-[1000px]:grid-cols-[340px_minmax(0,1fr)] min-[1000px]:gap-16 min-[1000px]:pt-12 min-[1000px]:pb-18',
          WRAP,
        )}
      >
        <h2 id={`${uid}-build`} className="sr-only">
          {t('builder')}
        </h2>
        <div className="order-2 flex min-w-0 flex-col gap-6 min-[1000px]:order-0">
          <Segments
            label={t('mode._')}
            value={opts.mode}
            onChange={(mode) => set({ mode })}
            options={EMBED_MODES.map((m) => ({ value: m, label: t(`mode.${m}`) }))}
            help={t(`page.modeHelp.${opts.mode}`)}
          />
          <Segments
            label={t('size._')}
            value={opts.size}
            onChange={(size) => set({ size })}
            options={EMBED_SIZES.map((m) => ({ value: m, label: t(`size.${m}`) }))}
            help={t('page.sizeHelp')}
          />
          <Segments
            label={t('theme._')}
            value={opts.theme}
            onChange={(theme) => set({ theme })}
            options={EMBED_THEMES.map((m) => ({ value: m, label: t(`theme.${m}`) }))}
          />
          <div className="grid gap-2 [&_[data-slot=native-select-wrapper]]:w-full">
            <Label htmlFor={`${uid}-length`}>{t('length._')}</Label>
            <NativeSelect
              id={`${uid}-length`}
              value={opts.preset}
              onChange={(e) => {
                const preset = LENGTHS.find((p) => p === e.target.value);
                if (preset) set({ preset });
              }}
            >
              {LENGTHS.map((p) => (
                <NativeSelectOption key={p} value={p}>
                  {t(`length.${p}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="grid gap-2 [&_[data-slot=native-select-wrapper]]:w-full">
            <Label htmlFor={`${uid}-lang`}>{t('lang._')}</Label>
            <NativeSelect
              id={`${uid}-lang`}
              value={opts.lang ?? ''}
              onChange={(e) => set({ lang: EMBED_LOCALES.find((l) => l === e.target.value) ?? null })}
            >
              <NativeSelectOption value="">{t('lang.page')}</NativeSelectOption>
              {EMBED_LOCALES.map((l) => (
                <NativeSelectOption key={l} value={l}>
                  {LOCALE_META[l].label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </div>

        <div className="contents min-w-0 min-[1000px]:grid min-[1000px]:gap-8">
          <figure className="order-1 m-0 min-w-0 overflow-hidden rounded-panel border-[1.5px] border-edge">
            <figcaption className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-line bg-well px-5 py-3 type-small">
              <span className="font-mono font-medium wrap-anywhere">{t('page.sample.address')}</span>
              <span className="text-ink-2">{t('page.sample.note')}</span>
            </figcaption>
            <div className="px-4 pt-6 pb-8 min-[600px]:px-10 min-[600px]:pt-8 min-[600px]:pb-10">
              <p className={cn('m-0 text-[36px] leading-[1.15]', SAMPLE)}>{t('page.sample.title')}</p>
              <p className={cn('mt-2 mb-6 text-[17px] leading-normal italic', SAMPLE)}>{t('page.sample.intro')}</p>
              <Preview opts={opts} lang={lang} />
              <div className={cn('mt-6 grid gap-5 min-[600px]:grid-cols-[2fr_3fr]', SAMPLE)}>
                <div>
                  <p className="m-0 font-bold">{t('page.sample.need')}</p>
                  <ul className="m-0 list-disc ps-5">
                    {(['rice', 'stock', 'lemon', 'onion'] as const).map((key) => (
                      <li key={key}>{t(`page.sample.${key}`)}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="m-0 font-bold">{t('page.sample.method')}</p>
                  <ol className="m-0 list-decimal ps-5">
                    {(['step1', 'step2', 'step3'] as const).map((key) => (
                      <li key={key}>{t(`page.sample.${key}`)}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </figure>
          <YourCode code={snippet} />
        </div>
      </section>

      <div className="bg-wall-hi [--hole:var(--wall-hi)]">
        <section aria-labelledby={`${uid}-dev`} className={cn('pt-12 pb-16', WRAP)}>
          <h2 id={`${uid}-dev`} className="m-0 type-heading">
            {t('page.dev')}
          </h2>
          <div className="mt-6 grid gap-10 min-[1000px]:grid-cols-[5fr_6fr] min-[1000px]:gap-18">
            <div className="min-w-0">
              <h3 className="m-0 mb-2 type-subhead">{t('page.attributes')}</h3>
              <DataTable
                label={t('page.attributes')}
                cols={[t('page.attribute'), t('page.values')]}
                template="1fr 2fr"
                rows={ATTRIBUTES.map(([name, values]) => [
                  tx(<code className="font-mono">{name}</code>, true),
                  tx(<span className="wrap-anywhere">{values}</span>),
                ])}
              />
              <h3 className="m-0 mt-8 mb-2 type-subhead">{t('licence')}</h3>
              <p className="m-0 max-w-[68ch]">{t('licenceBody')}</p>
            </div>
            <div className="min-w-0">
              <h3 className="m-0 mb-2 type-subhead">{t('page.control')}</h3>
              <p className="m-0 mb-4 max-w-[68ch]">{t('page.controlBody')}</p>
              {block('window.AwakeTabEmbed', API_CODE)}
              <div id="allow" className="scroll-mt-6 pt-8">
                <h3 className="m-0 mb-2 type-subhead">{t('page.noScripts')}</h3>
                <p className="m-0 mb-4 max-w-[68ch]">{t('page.noScriptsBody')}</p>
                {block('iframe.html', frame)}
              </div>
            </div>
          </div>
        </section>
      </div>
    </Page>
  );
}
