import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";

interface Props {
  value: string;
  label?: string;
  truncate?: boolean;
  className?: string;
}

export function CodeBlock({ value, label, truncate = true, className }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard might be unavailable; ignore */
    }
  }

  return (
    <div className={cn("rounded-lg border border-slate-200 bg-slate-900 text-slate-100", className)}>
      {label && (
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {label}
          </span>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      <pre
        className={cn(
          "scrollbar-slim px-3 py-2 font-mono text-[11.5px] leading-5",
          truncate ? "overflow-x-auto whitespace-pre" : "whitespace-pre-wrap break-all",
        )}
      >
        {value || <span className="text-slate-500">— empty —</span>}
      </pre>
    </div>
  );
}
