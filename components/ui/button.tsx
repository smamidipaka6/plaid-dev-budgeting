"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#7c5cfc] disabled:pointer-events-none disabled:opacity-30 cursor-pointer select-none",
  {
    variants: {
      variant: {
        default:     "bg-[#7c5cfc] text-white hover:bg-[#6d4ef0] active:scale-[0.98]",
        destructive: "bg-[#2a0f0f] text-[#f87171] border border-[#3d1515] hover:bg-[#3a1515]",
        outline:     "border border-[#2a2a2a] bg-transparent text-[#c0c0c0] hover:bg-[#141414] hover:border-[#333] hover:text-[#f0f0f0]",
        secondary:   "bg-[#141414] text-[#c0c0c0] border border-[#1e1e1e] hover:bg-[#1e1e1e] hover:text-[#f0f0f0]",
        ghost:       "text-[#666] hover:text-[#c0c0c0] hover:bg-[#141414]",
        link:        "text-[#7c5cfc] underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-8 px-3.5 py-1.5",
        sm:      "h-7 px-2.5 text-[12px]",
        lg:      "h-9 px-5",
        icon:    "h-8 w-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
