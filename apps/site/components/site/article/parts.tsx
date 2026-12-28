import { ArrowDown, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Sign } from '@/components/daylight/sign';
import { WindowLight } from '@/components/daylight/window-light';
import type { TArticle } from '@/lib/content';
import { inline, splitArticle, tokenize, type ISection } from '@/lib/markdown';
import { cn } from '@/lib/utils';
import type { TWakeState } from '@/lib/wake';
import { Callout, DataTable, html, status, Steps, tx, type IStep, type TCell } from '../blocks';
import { lockPillLabel, type TLock } from '../pill-copy';
import { Checklist } from './checklist';
import { CodeBlock } from './code-block';
import { Picture } from './picture';

export type TT = (key: string, values?: Record<string, string | number>) => string;

const SIGN: Record<TLock, TWakeState> = {
  idle: 'idle',
  requesting: 'starting',
  held: 'running',
  lost: 'needsyou',
  denied: 'blocked',
  unsupported: 'unsupported',
  fallback: 'fallback',
};

const RESULT: Record<string, Parameters<typeof status>[0]> = {
  works: 'yes',
  pauses: 'paused',
  blocked: 'blocked',
  fallback: 'fallback',
  no: 'no',
  untested: 'untested',
};

function Rich({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn('at-prose', className)}>
      <span dangerouslySetInnerHTML={{ __html: inline(text) }} />
    </span>
  );
}

function Rows({ rows }: { rows: NonNullable<TArticle['rows']>[string] }) {
  return (
    <ul role="list" className="m-0 max-w-[760px] list-none p-0">
      {rows.map((row, i) => (
        <li key={i} className="border-t border-line py-4">
          {row.value !== undefined ? (
            <span className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 type-body">
              <Rich text={row.title} />
              <span className="font-semibold">{row.value}</span>
            </span>
          ) : (
            <>
              <h3 className="m-0 type-subhead">
                <Rich text={row.title} />
              </h3>
              {(row.text ?? row.link) && (
                <p className="m-0 mt-1 max-w-[62ch] type-body">
                  {row.text && <Rich text={row.text} />}{' '}
                  {row.link && (
                    <a href={row.link.href} className="at-link">
                      {row.link.label}
                    </a>
                  )}
                </p>
              )}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

function Picks({ picks }: { picks: NonNullable<TArticle['picks']>[string] }) {
  return (
    <ul role="list" className="m-0 max-w-[760px] list-none p-0">
      {picks.map((pick, i) => (
        <li key={i} className="border-t border-line py-4">
          <h3 className="m-0 type-body font-semibold">
            <Rich text={pick.title} />
          </h3>
          <p className="m-0 type-body">
            <Rich text={pick.text} />
          </p>
        </li>
      ))}
    </ul>
  );
}

function Pills({ pills, t }: { pills: NonNullable<TArticle['pills']>; t: TT }) {
  return (
    <dl className="m-0 max-w-[760px] [--hole:var(--sheet)]">
      {pills.map((row, i) => (
        <div key={i} className="flex items-start gap-4 border-t border-line py-4">
          <Sign state={SIGN[row.state]} className="mt-0.5 size-6" />
          <div className="min-w-0">
            <dt className="type-body font-semibold">{lockPillLabel(t, row.state)}</dt>
            <dd className="m-0 type-body">
              <Rich text={row.text} />
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

function Lifecycle({ data, t }: { data: NonNullable<TArticle['lifecycle']>; t: TT }) {
  const node = (state: TLock) => (
    <span className="inline-flex items-center gap-2 type-body font-semibold">
      <Sign state={SIGN[state]} />
      {lockPillLabel(t, state)}
    </span>
  );
  const edge = (text: string, mono = false) => (
    <span className="inline-flex items-center gap-1.5 type-small text-ink-2">
      <ArrowRight className="hidden size-5 min-[700px]:inline" strokeWidth={1.75} aria-hidden="true" />
      <ArrowDown className="size-5 min-[700px]:hidden" strokeWidth={1.75} aria-hidden="true" />
      <span className={mono ? 'font-mono' : undefined}>{text}</span>
    </span>
  );
  const chain = (...nodes: ReactNode[]) => (
    <li className="flex flex-col items-start gap-2 border-t border-line py-4 min-[700px]:flex-row min-[700px]:flex-wrap min-[700px]:items-center min-[700px]:gap-3">
      {nodes.map((item, i) => (
        <span key={i}>{item}</span>
      ))}
    </li>
  );
  return (
    <figure className="m-0 [--hole:var(--sheet)]">
      <h3 className="m-0 mb-3 type-subhead">{data.title}</h3>
      <p className="sr-only">{data.desc}</p>
      <ol role="list" className="m-0 list-none p-0">
        {chain(node('idle'), edge('request()', true), node('requesting'), edge(data.edges.granted), node('held'))}
        {chain(node('held'), edge(data.edges.hidden), node('lost'), edge(data.edges.visible), node('requesting'))}
      </ol>
      <p className="m-0 mt-6 mb-3 type-body font-semibold">{data.others}</p>
      <ol role="list" className="m-0 list-none p-0">
        {chain(node('requesting'), edge('NotAllowedError', true), node('denied'))}
        {chain(node('idle'), edge(data.edges.noApi), node('unsupported'), edge(data.edges.tap), node('fallback'))}
        {chain(node('held'), edge('release()', true), node('idle'))}
      </ol>
      <figcaption className="mt-3 type-small text-ink-2">{data.caption}</figcaption>
    </figure>
  );
}

function Figures({ figures }: { figures: NonNullable<TArticle['figures']> }) {
  const shown = figures.filter((f) => f.src);
  if (shown.length === 0) return null;
  return (
    <div className="grid grid-cols-1 gap-6 min-[700px]:grid-cols-2">
      {shown.map((fig, i) => (
        <figure key={i} className="m-0 grid content-start gap-2">
          <Picture src={fig.src ?? ''} width={fig.width} height={fig.height} alt={fig.alt} />
          <figcaption className="type-small text-ink-2">{fig.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

const COMMAND = /`((?:powercfg|pmset|caffeinate|systemd-inhibit|gsettings|xset|adb|npm)\b[^`]*)`/u;

// A command inside a step gets its own line with a Copy button under the words.
function command(text: string, t: TT): ReactNode {
  const found = COMMAND.exec(text)?.[1];
  if (!found?.includes(' ')) return null;
  return <CodeBlock lines={[tokenize(found, 'sh')]} copy={t('copy')} copied={t('copied')} className="mt-3" />;
}

const FRAMES: ReadonlyArray<{ lock: TLock; p: number; slat: number }> = [
  { lock: 'idle', p: 0.55, slat: 0.2 },
  { lock: 'requesting', p: 0.52, slat: 0.45 },
  { lock: 'held', p: 0.42, slat: 1 },
];

// The three steps of one session as the light a visitor sees at each of them.
function SessionFrames({ steps, tp }: { steps: NonNullable<TArticle['steps']>; tp: TT }) {
  return (
    <ol role="list" className="m-0 grid list-none gap-8 p-0 min-[700px]:grid-cols-3 min-[700px]:gap-3">
      {steps.map((step, i) => {
        const frame = FRAMES[i];
        return (
          <li key={i} id={`step-${String(i + 1)}`} className="group scroll-mt-6">
            {frame && (
              <div
                aria-hidden="true"
                className="at-screen flex h-[200px] items-center justify-center rounded-panel px-4 min-[700px]:rounded-none min-[700px]:group-first:rounded-s-panel min-[700px]:group-last:rounded-e-panel min-[1000px]:h-[260px]"
              >
                <WindowLight p={frame.p} slat={frame.slat} glow={0.9} />
                <span className="relative z-1 flex items-center gap-2 type-body font-semibold">
                  <Sign state={SIGN[frame.lock]} />
                  {lockPillLabel(tp, frame.lock)}
                </span>
              </div>
            )}
            <h3 className="m-0 mt-4 type-subhead">
              <Rich text={step.title} />
            </h3>
            <p className="m-0 mt-1 type-body">
              <Rich text={step.text} />
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function ArticleSteps({ a, t, tp }: { a: TArticle; t: TT; tp: TT }) {
  const steps = a.steps ?? [];
  if (a.kind === 'learn') return <SessionFrames steps={steps} tp={tp} />;
  const items: IStep[] = steps.map((step) => ({
    title: <Rich text={step.title} />,
    body: <span dangerouslySetInnerHTML={{ __html: inline(step.text) }} />,
    ...(step.path ? { path: step.path } : {}),
    extra: (
      <>
        {a.kind === 'guides' && command(step.text, t)}
        {step.shotSrc && (
          <div className="mt-4 max-w-[320px]">
            <Picture src={step.shotSrc} width={step.shotWidth} height={step.shotHeight} alt={step.shot ?? step.title} />
          </div>
        )}
      </>
    ),
  }));
  return (
    <>
      <Steps items={items} large={a.kind === 'for'} />
      {a.stepsDone && <p className="m-0 max-w-[68ch] border-t border-line pt-4 type-body">{a.stepsDone}</p>}
    </>
  );
}

function Part({ a, name, arg, t, tp }: { a: TArticle; name: string; arg: string; t: TT; tp: TT }) {
  const missing = (): never => {
    throw new Error(
      `${a.kind}/${a.locale}/${a.enSlug}: block ::${name}${arg ? ` ${arg}` : ''} has no frontmatter data`,
    );
  };
  switch (name) {
    case 'steps':
      return a.steps ? <ArticleSteps a={a} t={t} tp={tp} /> : missing();
    case 'figures':
      return a.figures ? <Figures figures={a.figures} /> : missing();
    case 'pills':
      return a.pills ? <Pills pills={a.pills} t={tp} /> : missing();
    case 'checklist':
      return a.checklist ? (
        <Checklist
          page={`${a.kind}/${a.enSlug}`}
          items={a.checklist.map(inline)}
          counter={t('checked', { n: '{n}', total: a.checklist.length })}
          large={a.kind === 'for'}
        />
      ) : (
        missing()
      );
    case 'matrix': {
      const m = a.matrix ?? missing();
      const rows: TCell[][] = m.rows.map((r) => [
        html(inline(r.what), true),
        status(RESULT[r.result] ?? 'no', r.label),
        html(inline(r.text)),
      ]);
      return <DataTable label={m.label} cols={m.cols} rows={rows} template="1.3fr 0.9fr 1.6fr" />;
    }
    case 'rows':
      return a.rows?.[arg] ? <Rows rows={a.rows[arg]} /> : missing();
    case 'compare': {
      const c = a.compare ?? missing();
      const own = c.cols.findIndex((col) => col.us);
      const cols = [c.what, ...c.cols.map((col) => col.name)];
      const rows: TCell[][] = c.rows.map((r) => [
        tx(
          <>
            <Rich text={r.what} />
            {r.same && <span className="block type-small text-ink-2">{t('same')}</span>}
          </>,
          true,
        ),
        ...r.cells.map((cell) => html(inline(cell))),
      ]);
      const template = ['1.1fr', ...c.cols.map(() => '1fr')].join(' ');
      return (
        <DataTable
          label={c.label}
          cols={cols}
          rows={rows}
          template={template}
          {...(own >= 0 ? { mark: own + 1 } : {})}
        />
      );
    }
    case 'picks':
      return a.picks?.[arg] ? <Picks picks={a.picks[arg]} /> : missing();
    case 'code': {
      const code = a.code?.[arg] ?? missing();
      const lines = code.text
        .replace(/\n$/u, '')
        .split('\n')
        .map((line) => tokenize(line, code.lang));
      return (
        <CodeBlock
          file={arg}
          lines={lines}
          copy={t('copy')}
          copied={t('copied')}
          copyLabel={t('copyFile', { file: arg })}
        />
      );
    }
    case 'note': {
      const note = a.notes?.[arg] ?? missing();
      return (
        <Callout tone="info" title={note.kicker} className="max-w-[760px]">
          <span dangerouslySetInnerHTML={{ __html: inline(note.text) }} />
        </Callout>
      );
    }
    case 'lifecycle':
      return a.lifecycle ? <Lifecycle data={a.lifecycle} t={tp} /> : missing();
    default:
      return missing();
  }
}

const WIDE = new Set(['matrix', 'compare', 'figures', 'lifecycle']);

// Sections with a table or a drawing need the whole width of the page.
export const isWide = (section: ISection): boolean =>
  section.parts.some((part) => (part.kind === 'html' ? part.html.includes('<table') : WIDE.has(part.name)));

export const has = (section: ISection, name: string): boolean =>
  section.parts.some((part) => part.kind === 'block' && part.name === name);

export const sectionsOf = (a: TArticle): ISection[] => splitArticle(a.html);

function Parts({ parts, a, t, tp }: { parts: ISection['parts']; a: TArticle; t: TT; tp: TT }) {
  return parts.map((part, i) =>
    part.kind === 'html' ? (
      <div key={i} className="at-prose type-body" dangerouslySetInnerHTML={{ __html: part.html }} />
    ) : (
      <Part key={i} a={a} name={part.name} arg={part.arg} t={t} tp={tp} />
    ),
  );
}

export type TSectionForm = 'plain' | 'split';

// One named part of an article. `split` puts the heading, and the words that lead into a block, beside it.
export function Section({
  id,
  title,
  label,
  form = 'plain',
  aside,
  children,
  className,
}: {
  id?: string | undefined;
  title?: ReactNode;
  label?: string;
  form?: TSectionForm;
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const headId = id && title ? `${id}-h` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headId}
      aria-label={headId ? undefined : label}
      className={cn(
        'min-w-0 scroll-mt-6',
        form === 'split' &&
          'grid gap-5 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] min-[900px]:items-start min-[900px]:gap-18',
        className,
      )}
    >
      {(title ?? aside) && (
        <div className={cn('grid gap-4', form === 'plain' && 'mb-5')}>
          {title && (
            <h2 id={headId} className="m-0 type-heading text-balance">
              {title}
            </h2>
          )}
          {aside}
        </div>
      )}
      <div className="grid min-w-0 gap-6 [&>*]:min-w-0">{children}</div>
    </section>
  );
}

export function ArticleSection({
  section,
  form = 'plain',
  a,
  t,
  tp,
  className,
}: {
  section: ISection;
  form?: TSectionForm;
  a: TArticle;
  t: TT;
  tp: TT;
  className?: string;
}) {
  const first = section.parts[0];
  const beside = form === 'split' && section.parts.length > 1 && first?.kind === 'html' ? first : undefined;
  return (
    <Section
      id={section.id}
      form={form}
      {...(section.title ? { title: section.title } : { label: a.h1 })}
      {...(beside ? { aside: <Parts parts={[beside]} a={a} t={t} tp={tp} /> } : {})}
      {...(className ? { className } : {})}
    >
      <Parts parts={beside ? section.parts.slice(1) : section.parts} a={a} t={t} tp={tp} />
    </Section>
  );
}
