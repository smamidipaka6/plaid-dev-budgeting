"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Option {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  className?: string;
}

export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = "All",
  className,
}: MultiSelectProps) {
  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter(v => v !== value)
        : [...selected, value]
    );
  };

  const label = selected.length === 0
    ? placeholder
    : selected.length === 1
      ? options.find(o => o.value === selected[0])?.label ?? "1 selected"
      : `${selected.length} selected`;

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          className={cn(
            "flex h-8 items-center justify-between gap-2 rounded-lg border border-[#1e1e1e] bg-[#0a0a0a] px-3 text-[13px] text-[#c0c0c0] transition-colors",
            "hover:border-[#2a2a2a] hover:text-[#f0f0f0]",
            "focus:outline-none focus:border-[#7c5cfc] focus:ring-1 focus:ring-[#7c5cfc40]",
            selected.length > 0 && "border-[#7c5cfc40] text-[#f0f0f0]",
            className
          )}
        >
          <span className="truncate">{label}</span>
          <div className="flex items-center gap-1 shrink-0">
            {selected.length > 0 && (
              <span
                role="button"
                onClick={e => { e.stopPropagation(); onChange([]); }}
                className="flex items-center justify-center h-3.5 w-3.5 rounded-full text-[#555] hover:text-[#f87171] transition-colors"
              >
                <X className="h-2.5 w-2.5" />
              </span>
            )}
            <ChevronDown className="h-3.5 w-3.5 text-[#444]" />
          </div>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className={cn(
            "z-50 min-w-[200px] rounded-xl border border-[#2a2a2a] bg-[#111] shadow-2xl shadow-black/50 p-1",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          )}
        >
          {options.map(opt => {
            const checked = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                onClick={() => toggle(opt.value)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] text-[#c0c0c0] hover:bg-[#1e1e1e] hover:text-[#f0f0f0] transition-colors text-left"
              >
                <div
                  className={cn(
                    "h-3.5 w-3.5 rounded shrink-0 flex items-center justify-center border transition-all",
                    checked
                      ? "bg-[#7c5cfc] border-[#7c5cfc]"
                      : "border-[#333] bg-transparent"
                  )}
                >
                  {checked && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
                </div>
                {opt.label}
              </button>
            );
          })}

          {selected.length > 0 && (
            <>
              <div className="my-1 h-px bg-[#1e1e1e]" />
              <button
                onClick={() => onChange([])}
                className="flex w-full items-center px-2.5 py-1.5 text-[12px] text-[#555] hover:text-[#888] transition-colors rounded-lg"
              >
                Clear all
              </button>
            </>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
