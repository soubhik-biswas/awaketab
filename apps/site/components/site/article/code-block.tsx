'use client';

import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { TToken } from '@/lib/markdown';
import { cn } from '@/lib/utils';

const TOKEN: Partial<Record<TToken[0], string>> = { kw: 'font-semibold', tag: 'font-semibold', com: 'text-ink-2' };

// A command or a file. Copy puts it on the clipboard and says "Copied" for 2 s; when the browser refuses, the code
// is selected so the keyboard can copy it. Long lines wrap, so nothing scrolls sideways.
export function CodeBlock({
  file,
  lines,
  copy,
  copied,
  copyLabel,
  className,
}: {
  file?: string;
  lines: readonly TToken[][];
  copy: string;
  copied: string;
  copyLabel?: string;
  // Older callers name a scroll region; the lines wrap and there is none.
  scrollLabel?: string;
  className?: string;
}) {
  const t = useTranslations('content.daylight');
  const [state, setState] = useState<'ready' | 'done' | 'failed'>('ready');
  const code = useRef<HTMLPreElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const select = (): void => {
    if (code.current) window.getSelection()?.selectAllChildren(code.current);
    setState('failed');
  };
  const onCopy = (): void => {
    const text = lines.map((line) => line.map(([, part]) => part).join('')).join('\n');
    window.clearTimeout(timer.current);
    // The clipboard is missing on pages without https.
    const clipboard = navigator.clipboard as Clipboard | undefined;
    if (!clipboard) {
      select();
      return;
    }
    clipboard.writeText(text).then(() => {
      setState('done');
      timer.current = window.setTimeout(() => setState('ready'), 2000);
    }, select);
  };
  const done = state === 'done';
  const label = 'col-start-1 row-start-1 inline-flex items-center gap-2 transition-opacity duration-quick';
  return (
    <div className={cn('max-w-[760px]', className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-control bg-well py-1 ps-4 pe-1 dark:shadow-[inset_0_0_0_1.5px_var(--line)]">
        <div className="min-w-0 flex-[1_1_220px] py-3">
          {file?.includes('.') && <p className="m-0 mb-2 type-caption font-semibold text-ink-2">{file}</p>}
          <pre
            ref={code}
            className="m-0 font-mono text-[14px] leading-[1.6] font-medium wrap-anywhere whitespace-pre-wrap"
          >
            {lines.map((tokens, i) => (
              <code key={i} className="block font-[inherit]">
                {tokens.length === 0
                  ? '\u00a0'
                  : tokens.map(([kind, text], k) => (
                      <span key={k} className={TOKEN[kind]}>
                        {text}
                      </span>
                    ))}
              </code>
            ))}
          </pre>
        </div>
        <Button variant="ghost" onClick={onCopy} aria-label={copyLabel ?? copy} className="ms-auto flex-none px-3">
          <span className="grid">
            <span aria-hidden={done} className={cn(label, done && 'opacity-0')}>
              <Copy className="size-5" strokeWidth={1.75} aria-hidden="true" />
              {copy}
            </span>
            <span aria-hidden={!done} className={cn(label, !done && 'opacity-0')}>
              <Check className="size-5" strokeWidth={1.75} aria-hidden="true" />
              {copied}
            </span>
          </span>
        </Button>
      </div>
      <p role="status" className={cn('m-0', state === 'failed' ? 'mt-2 type-small text-ink-2' : 'sr-only')}>
        {done ? copied : state === 'failed' ? t('copyFailed') : ''}
      </p>
    </div>
  );
}
