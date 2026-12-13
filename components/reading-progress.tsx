/**
 * Pure CSS scroll-driven reading progress bar (runs on the compositor thread).
 */
export function ReadingProgress() {
  return (
    <div
      className="reading-progress"
      role="progressbar"
      aria-label="Reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="reading-progress-fill" />
    </div>
  );
}
