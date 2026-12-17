// "SaFer Streets" -- the S and F sized up to read as both "Safer" and "SF"
// at once. className controls the base text size; the S/F scale relative
// to it via em-based sizing so this works at nav size or hero size.
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="text-[1.3em] font-bold text-accent">S</span>
      <span>a</span>
      <span className="text-[1.3em] font-bold text-accent">F</span>
      <span>er Streets</span>
    </span>
  );
}
