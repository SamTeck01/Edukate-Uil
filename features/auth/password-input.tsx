"use client";
import { useState } from "react";
import { ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { inputClass } from "./field";

/** Password input, hidden by default, with an accessible show/hide toggle. */
export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <input {...props} type={shown ? "text" : "password"} className={inputClass} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-controls={props.id}
        className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full"
      >
        <Icon icon={shown ? ViewOffSlashIcon : ViewIcon} size={19} />
      </button>
    </>
  );
}
