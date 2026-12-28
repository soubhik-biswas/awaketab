'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { CRASH_COPY, crashLocale } from '@/components/tool/crash-copy';
import { LOCALE_META, type TLocale } from '@/i18n/locales';
import { wake } from '@/lib/wake';

const never = () => () => undefined;

const STYLES = `
html{color-scheme:light dark}
body{margin:0;min-height:100svh;display:flex;align-items:center;padding:24px;box-sizing:border-box;background:linear-gradient(#d5dae2,#c2c9d4) fixed;color:#11151c;font-family:"Hanken Grotesk","Helvetica Neue",ui-sans-serif,system-ui,sans-serif}
main{display:flex;flex-direction:column;align-items:flex-start;gap:16px;width:100%;max-width:560px;margin:0 auto}
h1{margin:0;font-size:36px;line-height:1.1;font-weight:600;letter-spacing:-0.028em;text-wrap:balance}
p{margin:0;font-size:20px;line-height:1.42;font-weight:500;color:#39414e}
button{margin-top:8px;min-height:56px;padding:8px 24px;border:1.5px solid #2a3ccb;border-radius:12px;background:#2a3ccb;color:#fff;font:inherit;font-size:17px;font-weight:600;cursor:pointer}
button:hover{background:#2231ab}
button:focus-visible{outline:3px solid #11151c;outline-offset:3px}
@media (prefers-color-scheme:dark){body{background:linear-gradient(#1a1f28,#12161d) fixed;color:#f0f3f8}p{color:#b7c0cd}button{border-color:#9dacff;background:#9dacff;color:#0b1030}button:hover{background:#b3beff}button:focus-visible{outline-color:#f0f3f8}}
`;

// The last screen, for a failure in the page's own layout. Nothing above it is left, so it brings its own words and
// styles; the session is stopped because nothing on screen could show or stop it any more.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  const locale: TLocale = useSyncExternalStore(
    never,
    () => crashLocale(window.location.pathname),
    () => 'en',
  );
  const copy = CRASH_COPY[locale];
  useEffect(() => {
    wake.stop();
  }, [error]);
  return (
    <html lang={LOCALE_META[locale].htmlLang}>
      <head>
        <title>AwakeTab</title>
        <style>{STYLES}</style>
      </head>
      <body>
        <main role="alert">
          <h1>{copy.h}</h1>
          <p>{copy.d}</p>
          <button type="button" onClick={() => window.location.reload()}>
            {copy.btn}
          </button>
        </main>
      </body>
    </html>
  );
}
