// "SaFer Streets" -- the S and F sized up to read as both "Safer" and "SF"
// at once. className controls the base text size; the S/F scale relative
// to it via em-based sizing so this works at nav size or hero size.
// `plain` drops the accent color, for use on top of an accent background.
export function Wordmark({ className, plain = false }: { className?: string; plain?: boolean }) {
  const big = `text-[1.3em] font-bold ${plain ? "" : "text-accent"}`;
  return (
    <span className={className}>
      <span className={big}>S</span>
      <span>a</span>
      <span className={big}>F</span>
      <span>er Streets</span>
    </span>
  );
}
