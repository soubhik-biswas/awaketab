'use client';

import { Backdrop, cardOf, dial, Eyebrow, FaceAt, Headline, Logo, MainButton, Text } from './kit';

export function Soc01() {
  return (
    <>
      <Backdrop p={0.08} plain />
      <Logo tone="light" center y={117} size={44} />
      <Eyebrow center y={181} size={22}>
        Launching today
      </Eyebrow>
      <Headline center y={258} size={92}>
        Keep this screen awake.
      </Headline>
      <FaceAt face="ring" theme="light" cx={540} cy={667} size={dial(394)} />
      <Text center y={997} className="text-ink-2" style={{ fontSize: 28, fontWeight: 500 }}>
        Free · no install · awaketab.com
      </Text>
    </>
  );
}

export function Soc02() {
  return (
    <>
      <Backdrop p={0.08} plain />
      <Logo tone="light" center y={244} size={55} />
      <Eyebrow center y={323} size={28}>
        One tap, and it is free
      </Eyebrow>
      <Headline center y={405} size={110}>
        Keep this
      </Headline>
      <Headline center y={511} size={110}>
        screen awake.
      </Headline>
      <FaceAt face="aurora" theme="light" cx={540} cy={1036} size={cardOf(590)} />
      <MainButton x={390} y={1510} w={300} h={100} size={34}>
        Try it free
      </MainButton>
      <Text center y={1664} className="text-ink-2" style={{ fontSize: 28, fontWeight: 500 }}>
        awaketab.com
      </Text>
    </>
  );
}

export function PromoSmall() {
  return (
    <>
      <Backdrop p={0.52} />
      <Logo tone="light" x={31} y={47} size={24} />
      <Headline x={31} y={95} size={34}>
        Keep this
      </Headline>
      <Headline x={31} y={133} size={34}>
        screen awake.
      </Headline>
      <Text x={31} y={175} className="text-ink-2" style={{ fontSize: 15, fontWeight: 500 }}>
        Free · one tap
      </Text>
      <FaceAt face="ring" theme="light" cx={358} cy={140} size={dial(190)} />
    </>
  );
}

export function PromoMarquee() {
  return (
    <>
      <Backdrop p={0.52} />
      <Logo tone="light" x={98} y={139} size={30} />
      <Headline x={97} y={226} size={72}>
        Keep this screen
      </Headline>
      <Headline x={97} y={312} size={72}>
        awake.
      </Headline>
      {[
        'One tap and your screen stays on, for a recipe, a',
        'slide deck or a dashboard. 75 clock faces, all free.',
      ].map((l, i) => (
        <Text key={l} x={97} y={388 + i * 33} className="text-ink-2" style={{ fontSize: 22 }}>
          {l}
        </Text>
      ))}
      <FaceAt face="ring" theme="light" cx={1070} cy={240} size={dial(376)} />
    </>
  );
}
