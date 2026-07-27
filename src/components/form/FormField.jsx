import React from "react";

export default function FormField({ label, className = "", ...props }) {
  return (
    <label className={`flex flex-col gap-2 flex-1 min-w-[220px] ${className}`}>
      <span className="text-[13px] font-medium text-text-heading">{label}</span>
      <input
        className="rounded-sm border border-surface-border px-4 py-3.5 text-sm text-text-heading placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
        {...props}
      />
    </label>
  );
}
