import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** Labelled input wrapper matching the artboard's .field (54px, radius 18, white, soft shadow). */
export function Field({ id, label, icon, error, children, trailing, labelAside, className, shake }: {
  id: string; label: string; icon?: IconSvgElement; error?: string; children: React.ReactNode;
  trailing?: React.ReactNode; labelAside?: React.ReactNode; className?: string; /** bump to shake on submit */ shake?: number;
}) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="mb-1.5 ml-1 block text-[13px] font-semibold">{label}</label>
        {labelAside}
      </div>
      <div className={cn(
        "field-glow flex h-[54px] items-center gap-2.5 rounded-[18px] border-[1.5px] bg-white px-4 shadow-field focus-within:border-sage-3",
        error ? "border-[#E5584F]" : "border-white",
        !!shake && error && (shake % 2 ? "shake" : "shake-b"),
      )}>
        {icon && <Icon icon={icon} size={19} className="shrink-0 text-grey-text" />}
        {children}
        {trailing}
      </div>
      {error && <p key={error} id={`${id}-error`} className="msg-in ml-1 mt-1.5 text-[13px] text-danger">{error}</p>}
    </div>
  );
}

export const inputClass = "min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-grey-text";
