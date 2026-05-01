import {
  forwardRef,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  trailing?: ReactNode;
}

const baseField =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50";

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & FieldProps
>(function Input({ label, hint, error, className, trailing, id, ...rest }, ref) {
  return (
    <label className="block" htmlFor={id}>
      {label && (
        <span className="mb-1.5 block text-xs font-medium text-slate-700">{label}</span>
      )}
      <div className="relative">
        <input
          id={id}
          ref={ref}
          className={cn(baseField, "h-10", trailing && "pr-10", error && "border-rose-400", className)}
          {...rest}
        />
        {trailing && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div>
        )}
      </div>
      {(hint || error) && (
        <span
          className={cn(
            "mt-1 block text-[11px]",
            error ? "text-rose-600" : "text-slate-500",
          )}
        >
          {error || hint}
        </span>
      )}
    </label>
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps
>(function Textarea({ label, hint, error, className, id, ...rest }, ref) {
  return (
    <label className="block" htmlFor={id}>
      {label && (
        <span className="mb-1.5 block text-xs font-medium text-slate-700">{label}</span>
      )}
      <textarea
        id={id}
        ref={ref}
        className={cn(baseField, "min-h-[88px] py-2 leading-5", error && "border-rose-400", className)}
        {...rest}
      />
      {(hint || error) && (
        <span
          className={cn(
            "mt-1 block text-[11px]",
            error ? "text-rose-600" : "text-slate-500",
          )}
        >
          {error || hint}
        </span>
      )}
    </label>
  );
});
