import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-8 w-full rounded-lg border border-[#1e1e1e] bg-[#0a0a0a] px-3 py-1.5 text-[13px] text-[#f0f0f0] placeholder:text-[#3d3d3d] transition-colors",
        "focus:outline-none focus:border-[#7c5cfc] focus:ring-1 focus:ring-[#7c5cfc40]",
        "disabled:cursor-not-allowed disabled:opacity-30",
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
