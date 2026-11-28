import Link from "next/link";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "./icon";

type Action = { label: string; href: string } | { label: string; onClick: () => void };

/** Empty state: always says why it's empty and offers a next action. */
export function EmptyState({ icon, title, description, action }: {
  icon: IconSvgElement; title: string; description: string; action?: Action;
}) {
  return (
    <div className="flex flex-col items-center rounded-[24px] bg-white px-6 py-8 text-center shadow-card">
      <span className="flex size-14 items-center justify-center rounded-full bg-mint text-mint-fg">
        <Icon icon={icon} size={26} />
      </span>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-xs text-sm text-text-2">{description}</p>
      {action && ("href" in action ? (
        <Link href={action.href} className="mt-5 inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-white">{action.label}</Link>
      ) : (
        <button type="button" onClick={action.onClick} className="mt-5 inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-white">{action.label}</button>
      ))}
    </div>
  );
}
