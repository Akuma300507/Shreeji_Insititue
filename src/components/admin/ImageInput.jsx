import React, { useRef, useState } from "react";

export default function ImageInput({
  label,
  value,
  onChange,
  defaultValue = "",
  placeholder = "https://... or upload from device",
  helperText = "Paste image URL or choose file from device",
}) {
  const fileInputRef = useRef(null);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose a valid image file (JPG, PNG, WebP, etc.)");
      return;
    }

    if (file.size > 2.5 * 1024 * 1024) {
      setError("Image is over 2.5MB. For best performance, use a compressed image under 2MB.");
    } else {
      setError("");
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-2 w-full min-w-0">
      {label && (
        <label className="text-xs font-semibold text-text-heading truncate">
          {label}
        </label>
      )}

      {/* Row 1: Compact thumbnail + upload action buttons */}
      <div className="flex items-center gap-2.5 w-full min-w-0 flex-wrap sm:flex-nowrap">
        {/* Thumbnail Preview */}
        <div className="relative w-12 h-12 rounded-md border border-surface-border bg-surface-soft overflow-hidden shrink-0 flex items-center justify-center group shadow-sm">
          {value ? (
            <img
              src={value}
              alt="Preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = "https://placehold.co/100x100?text=No+Img";
              }}
            />
          ) : (
            <span className="text-[10px] text-text-muted text-center leading-none px-1">
              No Image
            </span>
          )}
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="absolute inset-0 bg-black/75 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] font-semibold transition-opacity"
              title="Clear Image"
            >
              Clear
            </button>
          )}
        </div>

        {/* Upload Button & Status */}
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 bg-surface-soft hover:bg-surface-border text-text-heading rounded-sm text-xs font-medium border border-surface-border transition-colors flex items-center gap-1 shrink-0"
          >
            📁 Choose File
          </button>

          {defaultValue && defaultValue !== value && (
            <button
              type="button"
              onClick={() => onChange(defaultValue)}
              className="px-2 py-1.5 text-text-muted hover:text-text-heading text-xs font-medium transition-colors shrink-0"
              title="Restore default image"
            >
              ↺ Reset
            </button>
          )}

          {value && value.startsWith("data:") && (
            <span className="text-[10px] text-emerald-600 font-semibold truncate ml-auto">
              ✓ Uploaded
            </span>
          )}
        </div>
      </div>

      {/* Row 2: Full-width URL Input with min-w-0 */}
      <div className="w-full min-w-0">
        <input
          type="text"
          value={value || ""}
          onChange={(e) => {
            setError("");
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          className="w-full min-w-0 block rounded-sm border border-surface-border px-2.5 py-1.5 text-xs text-text-heading placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-red/30"
        />
      </div>

      {/* Helper & Error messages */}
      <div className="flex items-center justify-between text-[11px] text-text-muted w-full min-w-0">
        <span className="truncate">{helperText}</span>
      </div>
      {error && <span className="text-[11px] text-primary-red break-words">{error}</span>}
    </div>
  );
}
