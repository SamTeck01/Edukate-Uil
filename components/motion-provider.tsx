"use client";
import { MotionConfig } from "motion/react";

/** Framer Motion honours prefers-reduced-motion everywhere (transforms dropped, opacity kept). */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
