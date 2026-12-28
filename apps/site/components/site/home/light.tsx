// One still shaft of light from the top of the day to its end. The slanted edge and the window bars are one gradient,
// so a drawing this tall needs no blur filter.
export function DayLight() {
  return (
    <svg className="site-beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient
          id="site-beam-panes"
          gradientUnits="userSpaceOnUse"
          spreadMethod="repeat"
          x1="8"
          y1="0"
          x2="21.8122"
          y2="-12.4309"
        >
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.03" stopColor="currentColor" />
          <stop offset="0.9" stopColor="currentColor" />
          <stop offset="0.93" stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M8 0H100V100H98Z" fill="url(#site-beam-panes)" />
    </svg>
  );
}
