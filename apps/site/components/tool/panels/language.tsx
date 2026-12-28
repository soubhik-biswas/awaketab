'use client';

import { useId, useRef, useState } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { LOCALE_META } from '@/i18n/locales';
import { localeDial } from '@/lib/clock-format';
import { clockTime } from '@/lib/tool/clock';
import { isToolLang, type TToolLang } from '@/lib/tool/strings';
import { cn } from '@/lib/utils';
import { useGlance, useTickValue } from '../context';
import { LANG_NAMES, LIST, ROW, ROW_PRESS, RowText, usePanelText } from './rows';

const LANGS: readonly TToolLang[] = ['en', 'de', 'es', 'fr', 'pt-br', 'ja', 'zh', 'hi'];

export function LanguagePanel() {
  const g = useGlance();
  const { t, settings } = g;
  const p = usePanelText();
  const id = useId();
  const now = useTickValue((tick) => Math.floor(tick.now / 60_000)) * 60_000;
  const [pick, setPick] = useState<TToolLang>(g.lang);
  const arrows = useRef(false);
  const choose = (lang: TToolLang) => {
    if (lang !== g.lang) g.a.setLang(lang);
  };
  return (
    <>
      <p id={`${id}-lead`} className="m-0 mt-4 mb-2 text-ink-2">
        {p('language.lead')}
      </p>
      <span id={`${id}-keys`} className="sr-only">
        {p('language.keys')}
      </span>
      <RadioGroup
        value={pick}
        onValueChange={(value) => {
          if (isToolLang(value)) setPick(value);
        }}
        onKeyDownCapture={(e) => {
          arrows.current = e.key.startsWith('Arrow');
          if (e.key === 'Enter') choose(pick);
        }}
        onKeyUpCapture={() => {
          arrows.current = false;
        }}
        aria-label={t('panel.language.t')}
        aria-describedby={`${id}-lead ${id}-keys`}
        className={cn('block', LIST)}
      >
        {LANGS.map((lang) => (
          <label key={lang} className={cn(ROW, ROW_PRESS)}>
            <RadioGroupItem
              value={lang}
              aria-labelledby={`${id}-${lang}-t ${id}-${lang}-d`}
              onClick={() => {
                // A new language loads its own page, so arrows only move the choice; Enter or Space confirms it.
                if (!arrows.current) choose(lang);
              }}
            />
            <RowText
              id={`${id}-${lang}`}
              title={<span lang={LOCALE_META[lang].htmlLang}>{LANG_NAMES[lang]}</span>}
              desc={lang === g.lang ? undefined : t(`lang.${lang}`)}
            />
            <span lang={LOCALE_META[lang].htmlLang} className="flex-none text-end type-small text-ink-2">
              {clockTime(now, lang, settings.clockSet ? g.fmt : localeDial(lang))}
            </span>
          </label>
        ))}
      </RadioGroup>
    </>
  );
}
