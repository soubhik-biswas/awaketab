import { Check, CircleHelp, Info, Minus, Plus, TriangleAlert, Undo2, Video, X, type LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import './article.css';

export interface IStep {
  title: ReactNode;
  body: ReactNode;
  // Where to go for this step ("Settings › General › About").
  path?: string;
  extra?: ReactNode;
}

export function Steps({ items, large = false }: { items: readonly IStep[]; large?: boolean }) {
  return (
    <ol className="m-0 max-w-[760px] list-none p-0">
      {items.map((item, i) => (
        <li
          key={i}
          id={`step-${String(i + 1)}`}
          className="flex scroll-mt-6 gap-4 border-t border-line py-4 min-[600px]:gap-5"
        >
          <span aria-hidden="true" className="w-7.5 flex-none type-heading leading-[1.1] font-medium text-ink-2">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className={cn('m-0', large ? 'type-lead leading-[1.3] font-semibold' : 'type-subhead')}>
              {item.title}
            </h3>
            {item.path && <p className="m-0 my-1 type-small font-semibold">{item.path}</p>}
            <div className={cn('mt-1 at-prose', large ? 'type-subhead leading-normal font-normal' : 'type-body')}>
              <div>{item.body}</div>
            </div>
            {item.extra}
          </div>
        </li>
      ))}
    </ol>
  );
}

type TStatusKind = 'yes' | 'fallback' | 'no' | 'paused' | 'blocked' | 'untested';

export type TCell =
  { kind: TStatusKind; text: string } | { kind: 'text'; text: ReactNode; bold?: boolean; html?: string };

const CELL_ICON: Record<TStatusKind, LucideIcon> = {
  yes: Check,
  fallback: Video,
  no: X,
  paused: Undo2,
  blocked: X,
  untested: CircleHelp,
};

export const yes = (text: string): TCell => ({ kind: 'yes', text });
export const no = (text: string): TCell => ({ kind: 'no', text });
export const tx = (text: ReactNode, bold = false): TCell => ({ kind: 'text', text, bold });
export const status = (kind: TStatusKind, text: string): TCell => ({ kind, text });
export const html = (markup: string, bold = false): TCell => ({ kind: 'text', text: null, html: markup, bold });

function CellBody({ cell }: { cell: TCell }) {
  if (cell.kind === 'text')
    return cell.html ? (
      <span className={cn('at-prose', cell.bold && 'font-semibold')} dangerouslySetInnerHTML={{ __html: cell.html }} />
    ) : (
      <span className={cn(cell.bold && 'font-semibold')}>{cell.text}</span>
    );
  const Icon = CELL_ICON[cell.kind];
  return (
    <span className="inline-flex items-start gap-2 font-semibold">
      <Icon className="mt-px size-5 flex-none" strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0">{cell.text}</span>
    </span>
  );
}

// "1fr 1.4fr" as column widths for a real table.
function widths(template: string | undefined, count: number): string[] {
  const parts = template?.split(/\s+/u).map((x) => Number.parseFloat(x)) ?? [];
  const sum = parts.reduce((a, b) => a + b, 0);
  return parts.length === count && sum > 0 ? parts.map((x) => `${((x / sum) * 100).toFixed(1)}%`) : [];
}

// A table from 700 px. Below that each row is a list: its title, then every value beside its column's name. The
// roles are written out because the display changes.
export function DataTable({
  label,
  cols,
  rows,
  template,
  mark,
}: {
  label: string;
  cols: readonly string[];
  rows: ReadonlyArray<readonly TCell[]>;
  template?: string;
  // The column that is AwakeTab's own.
  mark?: number;
}) {
  const w = widths(template, cols.length);
  const own = (c: number) => (c === mark ? 'min-[700px]:bg-wall-hi min-[700px]:px-4' : undefined);
  const after = (c: number) => (mark !== undefined && c === mark + 1 ? 'min-[700px]:ps-5' : undefined);
  return (
    <table className="at-rt" role="table" aria-label={label}>
      <thead role="rowgroup">
        <tr role="row">
          {cols.map((col, i) => (
            <th
              key={i}
              role="columnheader"
              scope="col"
              className={cn(own(i), after(i))}
              style={w[i] ? ({ '--w': w[i] } as CSSProperties) : undefined}
            >
              {col}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row, r) => (
          <tr key={r} role="row">
            {row.map((cell, c) =>
              c === 0 ? (
                <th key={c} role="rowheader" scope="row" className={own(c)}>
                  <CellBody cell={cell} />
                </th>
              ) : (
                <td key={c} role="cell" className={cn(own(c), after(c))}>
                  <span className="at-lab" aria-hidden="true">
                    {cols[c]}
                  </span>
                  <div className="min-w-0">
                    <CellBody cell={cell} />
                  </div>
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type TTone = 'info' | 'warning';

// The note: a limit, or something that can do harm.
export function Callout({
  tone,
  title,
  children,
  id,
  as: Tag = 'div',
  className,
}: {
  tone: TTone;
  title: ReactNode;
  children: ReactNode;
  id?: string;
  as?: 'div' | 'aside';
  className?: string;
}) {
  const Icon = tone === 'warning' ? TriangleAlert : Info;
  return (
    <Tag
      id={id}
      role="note"
      className={cn(
        'flex scroll-mt-6 items-start gap-4 rounded-panel bg-wall-hi px-5 py-5.5 min-[600px]:px-6 dark:shadow-[inset_0_0_0_1.5px_var(--line)]',
        className,
      )}
    >
      <Icon
        className={cn('mt-0.5 size-6 flex-none', tone === 'warning' && 'text-paused')}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <strong className="block type-subhead">{title}</strong>
        <div className="at-prose type-body">
          <div>{children}</div>
        </div>
      </div>
    </Tag>
  );
}

// Works without scripts: the first answer is open, and the sign says which are.
export function Faq({ items, className }: { items: ReadonlyArray<{ q: string; a: ReactNode }>; className?: string }) {
  return (
    <div className={className}>
      {items.map((item, i) => (
        <details key={i} open={i === 0} className="at-fold border-t border-line">
          <summary className="flex min-h-15 items-center justify-between gap-4 py-3 type-subhead underline-offset-[5px] hover:underline">
            <span className="min-w-0">{item.q}</span>
            <span aria-hidden="true" className="relative size-5 flex-none">
              <Minus className="absolute inset-0 size-5" strokeWidth={1.75} />
              <Plus className="at-plus absolute inset-0 size-5" strokeWidth={1.75} />
            </span>
          </summary>
          <div className="at-prose pb-4.5 type-body">
            <div className="max-w-[62ch]">{item.a}</div>
          </div>
        </details>
      ))}
    </div>
  );
}
