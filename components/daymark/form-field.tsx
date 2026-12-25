import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

export function FormField({
  id,
  label,
  help,
  error,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[13.5px] font-medium text-foreground"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-[12.5px] leading-[1.45] text-destructive" role="alert">
          {error}
        </p>
      ) : help ? (
        <p className="text-[12.5px] leading-[1.45] text-muted-foreground">
          {help}
        </p>
      ) : null}
    </div>
  );
}

const controlBase =
  "h-11 w-full rounded-[12px] border border-input bg-card px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground disabled:opacity-45";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlBase, className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlBase, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}
