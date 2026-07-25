import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const textVariants = cva("", {
  variants: {
    variant: {
      hero:     "text-2xl font-semibold tracking-tight",
      title:    "text-xl font-semibold tracking-tight text-[#f0f0f0]",
      heading:  "text-lg font-semibold text-[#f0f0f0]",
      label:    "text-base font-medium",
      body:     "text-sm",
      small:    "text-xs",
      // Small caps label above a page/section heading (e.g. "Overview" 's "July").
      overline: "text-sm font-medium uppercase tracking-[0.12em] text-[#666]",
      // Micro caps label inside a card/menu (e.g. CardTitle, SelectLabel).
      eyebrow:  "text-xs font-medium uppercase tracking-[0.1em]",
    },
  },
  defaultVariants: { variant: "body" },
});

export interface TextProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof textVariants> {
  as?: React.ElementType;
}

const Text = React.forwardRef<HTMLElement, TextProps>(
  ({ className, variant, as: Comp = "span", ...props }, ref) => (
    <Comp ref={ref} className={cn(textVariants({ variant, className }))} {...props} />
  )
);
Text.displayName = "Text";

export { Text, textVariants };
