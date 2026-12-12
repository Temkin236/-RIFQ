import type { ComponentProps } from "react";

/** Floating glass card. `interactive` adds the gentle hover lift. */
export function Card({ className = "", interactive = false, ...props }: ComponentProps<"div"> & { interactive?: boolean }) {
  return <div className={`glass rounded-3xl ${interactive ? "lift" : ""} ${className}`} {...props} />;
}
