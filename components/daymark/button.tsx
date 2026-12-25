import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[12px] px-4 text-[13.5px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-45 cursor-pointer whitespace-nowrap",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:opacity-92",
        "primary-hero": "bg-now text-now-foreground hover:opacity-92",
        secondary:
          "border border-input bg-transparent text-foreground hover:bg-background",
        "secondary-hero":
          "border border-white/25 bg-transparent text-hero-foreground hover:bg-white/10",
        destructive:
          "border border-destructive bg-transparent text-destructive hover:bg-destructive/10",
        ghost: "bg-transparent text-foreground hover:bg-background",
        "ghost-hero": "bg-transparent text-hero-foreground hover:bg-white/10",
      },
      size: {
        default: "h-11 px-4",
        icon: "h-11 w-11 p-0",
        sm: "h-10 px-3 text-[13px]",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
