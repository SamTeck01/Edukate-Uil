import { cn } from "@/lib/utils";

const VARIANTS = {
  lime: "btn-lime text-ink",
  ink: "bg-ink text-white",
  white: "bg-white text-ink shadow-card",
  soft: "bg-lime-soft text-[#2F5A20]",
} as const;
const SIZES = { md: "h-[46px] px-5 text-[15px]", lg: "h-14 px-7 text-base", sm: "h-11 px-4 text-sm" } as const;

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES; loading?: boolean; loadingLabel?: string;
};

/**
 * Pill button. Press feedback comes from the global :active rule (docs/MOTION.md).
 * Loading: the label stays in place (invisible) so the width is locked, and a 3-dot pulse shows on top.
 */
export function Button({ variant = "lime", size = "lg", loading, loadingLabel = "Working", className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn("relative inline-flex items-center justify-center gap-2 rounded-full font-semibold disabled:cursor-not-allowed", VARIANTS[variant], SIZES[size], disabled && !loading && "opacity-60", className)}
    >
      <span className={cn("inline-flex items-center gap-2 transition-opacity duration-[var(--dur-fast)]", loading && "opacity-0")}>{children}</span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="sr-only">{loadingLabel}</span>
          <span aria-hidden="true" className="dots flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-current" />)}</span>
        </span>
      )}
    </button>
  );
}
