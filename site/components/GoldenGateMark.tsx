// Two drawings of the Golden Gate Bridge, because one can't serve both sizes:
// a solid silhouette on a pixel grid for the nav, and a finer elevation for
// the home page poster. In both, the main cable hangs tower top to tower top.
export function GoldenGateMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 52 20" fill="none" className={className} aria-hidden="true">
      <path d="M13 0h3v20h-3zM36 0h3v20h-3zM0 13h52v2H0z" fill="currentColor" />
      <path
        d="M0 12.5Q8.5 10.5 14.5 1Q26 21 37.5 1Q43.5 10.5 52 12.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

const TOWERS = [46, 154];
const DECK = 46;

// Height of the main cable at x: one parabola between the towers, and a
// shallower one from each tower down to the deck. Matches the path below.
function cableY(x: number) {
  if (x > 46 && x < 154) return 43 - 39 * ((x - 100) / 50.5) ** 2;
  const t = (x < 100 ? x : 200 - x) / 42.5;
  return (1 - t) ** 2 * DECK + 2 * t * (1 - t) * 32 + t ** 2 * 4;
}

const SUSPENDERS = Array.from({ length: 33 }, (_, i) => 4 + i * 6).filter((x) => !TOWERS.includes(x));

// The deck is drawn far past the viewBox so it can run off both sides of a
// full-bleed block; the parent clips it.
export function GoldenGatePoster({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 64"
      fill="none"
      stroke="currentColor"
      className={`overflow-visible ${className}`}
      role="img"
      aria-label="Golden Gate Bridge"
    >
      <path d={SUSPENDERS.map((x) => `M${x} ${cableY(x).toFixed(2)}V${DECK}`).join("")} strokeWidth="0.4" />
      <path d="M0 46Q21.25 32 42.5 4M49.5 4Q100 82 150.5 4M157.5 4Q178.75 32 200 46" strokeWidth="1.3" />
      <path d={`M-1000 ${DECK + 1}H1200`} strokeWidth="2" />
      {TOWERS.map((x) => (
        <g key={x} strokeWidth="2">
          <path d={`M${x - 3.5} 3V64M${x + 3.5} 3V64`} />
          <path d={[4, 13, 23, 34, 56].map((y) => `M${x - 3.5} ${y}h7`).join("")} />
        </g>
      ))}
    </svg>
  );
}
