/** Buhari's avatar: lime orb. `thinking` makes it breathe (1.6 s loop; disabled under reduced motion). */
export function Orb({ thinking = false, size = 32 }: { thinking?: boolean; size?: number }) {
  return (
    <span aria-hidden="true" data-thinking={thinking || undefined} style={{ width: size, height: size }}
      className={`inline-block shrink-0 rounded-full bg-lime shadow-[inset_-3px_-4px_0_var(--lime-deep)] ${thinking ? "thinking [animation-iteration-count:infinite]" : ""}`} />
  );
}
