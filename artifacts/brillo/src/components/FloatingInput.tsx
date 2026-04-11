import { useState, useId } from "react";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function FloatingInput({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  disabled = false,
  className = "",
}: Props) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const active = focused || value.length > 0;

  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        required={required}
        disabled={disabled}
        placeholder=" "
        className={`
          peer w-full h-14 px-4 pt-5 pb-2 rounded-xl border bg-card text-sm text-foreground
          transition-colors outline-none
          ${focused ? "border-primary ring-1 ring-primary/30" : "border-border"}
          ${disabled ? "opacity-50 cursor-not-allowed" : ""}
        `}
      />
      <label
        htmlFor={id}
        className={`
          absolute left-4 transition-all duration-200 pointer-events-none
          ${active
            ? "top-2 text-[10px] font-semibold text-primary"
            : "top-4 text-sm text-muted-foreground"
          }
        `}
      >
        {label}{required && " *"}
      </label>
    </div>
  );
}

interface FloatingTextareaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  required?: boolean;
  className?: string;
}

export function FloatingTextarea({
  label,
  value,
  onChange,
  rows = 3,
  required = false,
  className = "",
}: FloatingTextareaProps) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const active = focused || value.length > 0;

  return (
    <div className={`relative ${className}`}>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        required={required}
        rows={rows}
        placeholder=" "
        className={`
          peer w-full px-4 pt-6 pb-2 rounded-xl border bg-card text-sm text-foreground
          transition-colors outline-none resize-none
          ${focused ? "border-primary ring-1 ring-primary/30" : "border-border"}
        `}
      />
      <label
        htmlFor={id}
        className={`
          absolute left-4 transition-all duration-200 pointer-events-none
          ${active
            ? "top-2 text-[10px] font-semibold text-primary"
            : "top-3 text-sm text-muted-foreground"
          }
        `}
      >
        {label}{required && " *"}
      </label>
    </div>
  );
}

interface FloatingSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  required?: boolean;
  className?: string;
}

export function FloatingSelect({
  label,
  value,
  onChange,
  options,
  required = false,
  className = "",
}: FloatingSelectProps) {
  const id = useId();
  const active = value.length > 0;

  return (
    <div className={`relative ${className}`}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={`
          peer w-full h-14 px-4 pt-5 pb-2 rounded-xl border bg-card text-sm text-foreground
          transition-colors outline-none appearance-none
          ${active ? "border-primary" : "border-border"}
        `}
      >
        <option value="" disabled></option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <label
        htmlFor={id}
        className={`
          absolute left-4 transition-all duration-200 pointer-events-none
          ${active
            ? "top-2 text-[10px] font-semibold text-primary"
            : "top-4 text-sm text-muted-foreground"
          }
        `}
      >
        {label}{required && " *"}
      </label>
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground" />
        </svg>
      </div>
    </div>
  );
}
