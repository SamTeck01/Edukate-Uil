import Link from "next/link";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/ui/icon";

type Act = { label: string; href?: string; onClick?: () => void };

const BTN = "inline-flex h-12 items-center justify-center rounded-full px-6 font-semibold";

/** Shared S24 layout: code, plain-language title, message, and always a way back. Never shows technical details. */
export function StatusPage({ icon, code, title, message, primary, secondary }: {
  icon: IconSvgElement; code?: string; title: string; message: string; primary: Act; secondary?: Act;
}) {
  const render = (a: Act, cls: string) =>
    a.href ? <Link href={a.href} className={`${BTN} ${cls}`}>{a.label}</Link>
      : <button type="button" onClick={a.onClick} className={`${BTN} ${cls}`}>{a.label}</button>;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-mist px-[18px] py-10">
      <div role={code === "403" ? "alert" : undefined} className="flex w-full max-w-sm flex-col items-center rounded-[24px] bg-white px-6 py-10 text-center shadow-card">
        <span className="flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger"><Icon icon={icon} size={26} /></span>
        {code && <p className="mt-4 text-sm font-semibold text-grey-text">{code}</p>}
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">{title}</h1>
        <p className="mt-2 text-sm text-text-2">{message}</p>
        <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          {render(primary, "bg-ink text-white")}
          {secondary && render(secondary, "bg-mist text-ink")}
        </div>
      </div>
    </main>
  );
}
