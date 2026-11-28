import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react";

/** Hugeicons at the design's default stroke (1.5). Decorative unless a label is given. */
export function Icon({ strokeWidth = 1.5, size = 20, ...props }: HugeiconsIconProps) {
  return <HugeiconsIcon strokeWidth={strokeWidth} size={size} aria-hidden={props["aria-label"] ? undefined : true} {...props} />;
}
