'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { RotateCw, Send, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { localePath } from '@/i18n/locales';
import { ROUTES } from '@/lib/routes';
import { RATINGS, sendFeedback, TOPICS, type TTopic } from '@/lib/tool/feedback';
import { toolUi, type TRating } from '@/lib/tool/ui';
import { useGlance } from '../context';
import { GoRow, LIST, PanelHeading, usePanelText } from './rows';
import { PanelFoot } from './shell';

const MAX = 1000;
const FOOT_BTN = 'h-auto min-h-14 w-full px-3 py-2 leading-[1.15] whitespace-normal';

type TStep = 'rest' | 'sending' | 'failed' | 'thanks';

function Thanks() {
  const g = useGlance();
  const p = usePanelText();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <h3 ref={heading} tabIndex={-1} className="m-0 type-heading outline-none">
        {p('feedback.thanks')}
      </h3>
      <p className="m-0">{p('feedback.thanksD')}</p>
      <PanelHeading>{p('feedback.while')}</PanelHeading>
      <div className={LIST}>
        <GoRow
          title={p('settings.help')}
          desc={p('settings.helpD')}
          go={() => {
            g.a.open('help');
          }}
        />
        <GoRow
          title={p('feedback.changes')}
          desc={p('feedback.changesD')}
          href={localePath(g.lang, ROUTES.changelog)}
        />
      </div>
      <PanelFoot>
        <Button
          variant="secondary"
          size="md"
          className={FOOT_BTN}
          onClick={() => {
            g.a.close();
          }}
        >
          {p('feedback.back')}
        </Button>
      </PanelFoot>
    </>
  );
}

export function FeedbackPanel() {
  const g = useGlance();
  const { t } = g;
  const p = usePanelText();
  const id = useId();
  const [rating, setRating] = useState<TRating | null>(g.ui.rating);
  const [topics, setTopics] = useState<TTopic[]>([]);
  const [text, setText] = useState('');
  const [step, setStep] = useState<TStep>('rest');
  const sending = step === 'sending';

  const send = async () => {
    if (!rating || sending) return;
    setStep('sending');
    const ok = await sendFeedback({ rating, topics, text, device: g.device, sessions: g.journey.sessions });
    if (ok) toolUi.set({ first: false, rating: null });
    setStep(ok ? 'thanks' : 'failed');
  };

  if (step === 'thanks') return <Thanks />;
  return (
    <>
      {step === 'failed' ? (
        <div
          role="alert"
          className="mt-2 mb-6 flex gap-3 rounded-control border-[1.5px] border-blocked p-4 leading-[1.4]"
        >
          <WifiOff className="size-6 flex-none text-blocked" strokeWidth={1.75} aria-hidden="true" />
          <p className="m-0 leading-[1.4]">
            <strong className="font-bold">{p('feedback.failed')}</strong> {p('feedback.failedD')}
          </p>
        </div>
      ) : null}
      <fieldset disabled={sending} className="m-0 min-w-0 border-0 p-0">
        <p id={`${id}-how`} className="m-0 type-subhead">
          {p('feedback.how')}
        </p>
        <ToggleGroup
          type="single"
          variant="chip"
          value={rating ?? ''}
          onValueChange={(value) => {
            const hit = RATINGS.find((r) => r === value);
            if (hit) setRating(hit);
          }}
          aria-labelledby={`${id}-how`}
          className="mt-3 grid w-full grid-cols-3 gap-2"
        >
          {RATINGS.map((r) => (
            <ToggleGroupItem
              key={r}
              value={r}
              className="h-auto min-h-14 w-full min-w-0 rounded-control px-2 type-body leading-[1.1] font-semibold whitespace-normal"
            >
              {p(`feedback.rate.${r}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p id={`${id}-topics`} className="m-0 mt-7 type-subhead">
          {p('feedback.about')}
        </p>
        <ToggleGroup
          type="multiple"
          variant="chip"
          value={topics}
          onValueChange={(values) => {
            setTopics(TOPICS.filter((topic) => values.includes(topic)));
          }}
          aria-labelledby={`${id}-topics`}
          className="mt-3 flex w-full flex-wrap gap-2"
        >
          {TOPICS.map((topic) => (
            <ToggleGroupItem key={topic} value={topic}>
              {t(`feedback.topic.${topic}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <label htmlFor={`${id}-note`} className="mt-7 mb-1.5 block type-small font-semibold">
          {p('feedback.note')} <span className="font-normal text-ink-2">{p('feedback.optional')}</span>
        </label>
        <Textarea
          id={`${id}-note`}
          value={text}
          maxLength={MAX}
          onChange={(e) => {
            setText(e.target.value);
          }}
          placeholder={p('feedback.example')}
          aria-describedby={`${id}-privacy`}
          className="min-h-28 w-full"
        />
      </fieldset>
      <p id={`${id}-privacy`} className="m-0 mt-4 type-small text-ink-2">
        {p('feedback.privacy')}
      </p>
      <PanelFoot>
        <Button
          variant="secondary"
          size="md"
          loading={sending}
          disabled={!rating}
          aria-describedby={rating ? undefined : `${id}-first`}
          className={FOOT_BTN}
          onClick={() => {
            void send();
          }}
        >
          {step === 'failed' ? (
            <RotateCw className="size-5" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Send className="size-5" strokeWidth={1.75} aria-hidden="true" />
          )}
          {sending ? t('feedback.sending') : step === 'failed' ? t('feedback.retry') : t('feedback.send')}
        </Button>
        {rating ? null : (
          <p id={`${id}-first`} className="m-0 text-center type-small text-ink-2">
            {p('feedback.first')}
          </p>
        )}
      </PanelFoot>
    </>
  );
}
