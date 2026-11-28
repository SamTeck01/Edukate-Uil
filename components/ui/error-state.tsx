"use client";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "./icon";

/** Error state: readable message + retry. */
export function ErrorState({ title = "Something went wrong", message, onRetry }: {
  title?: string; message: string; onRetry?: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-[24px] bg-white px-6 py-8 text-center shadow-card">
      <span className="flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger">
        <Icon icon={Alert02Icon} size={26} />
      </span>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-xs text-sm text-text-2">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-5 inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-white">Try again</button>
      )}
    </div>
  );
}
