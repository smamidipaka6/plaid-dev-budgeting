import * as React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  color?: string;
}

export function Badge({ className, color, style, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium tracking-wide",
        className
      )}
      style={{
        backgroundColor: color ? `${color}18` : "#1e1e1e",
        color: color ?? "#888",
        border: `1px solid ${color ? `${color}30` : "#2a2a2a"}`,
        ...style,
      }}
      {...props}
    >
      {children}
    </span>
  );
}
