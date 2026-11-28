"use client";
import { Toaster as Sonner } from "sonner";
import { Alert02Icon, CheckmarkCircle02Icon, InformationCircleIcon, Loading03Icon } from "@hugeicons/core-free-icons";
import { Icon } from "./icon";

/** App-wide toasts (success confirmations, errors). Use `toast` from "sonner". */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      duration={3000}
      icons={{
        success: <Icon icon={CheckmarkCircle02Icon} size={18} className="text-success" />,
        error: <Icon icon={Alert02Icon} size={18} className="text-danger" />,
        info: <Icon icon={InformationCircleIcon} size={18} />,
        loading: <Icon icon={Loading03Icon} size={18} className="animate-spin" />,
      }}
      toastOptions={{
        style: { borderRadius: 18, fontFamily: "var(--font-sans)", color: "var(--ink)", border: "1px solid #fff" },
      }}
    />
  );
}
