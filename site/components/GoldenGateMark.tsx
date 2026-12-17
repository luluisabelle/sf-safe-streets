// A simplified Golden Gate Bridge silhouette in International Orange (the
// bridge's actual paint color, #C0362C) -- two towers, a deck, and the
// catenary main cables dipping between them and rising to the anchorages
// outside. Kept geometric/minimal rather than photorealistic so it reads
// well small (nav, favicon) and large (hero).
export function GoldenGateMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Golden Gate Bridge"
    >
      {/* deck */}
      <line x1="0" y1="62" x2="200" y2="62" stroke="currentColor" strokeWidth="3" />

      {/* towers */}
      {[55, 145].map((x) => (
        <g key={x} stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <line x1={x - 10} y1="62" x2={x - 10} y2="10" />
          <line x1={x + 10} y1="62" x2={x + 10} y2="10" />
          <line x1={x - 10} y1="22" x2={x + 10} y2="22" />
          <line x1={x - 10} y1="40" x2={x + 10} y2="40" />
          <line x1={x - 10} y1="10" x2={x + 10} y2="10" />
        </g>
      ))}

      {/* main cables: dip between towers, rise to anchorages outside */}
      <path
        d="M 5 34 Q 55 8 100 34 Q 145 8 195 34"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M 5 50 Q 55 22 100 50 Q 145 22 195 50"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* suspender cables */}
      {[20, 35, 70, 85, 115, 130, 165, 180].map((x) => (
        <line key={x} x1={x} y1={x < 100 ? 34 + Math.abs(x - 55) * 0.3 : 34 + Math.abs(x - 145) * 0.3} x2={x} y2="62" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      ))}
    </svg>
  );
}
