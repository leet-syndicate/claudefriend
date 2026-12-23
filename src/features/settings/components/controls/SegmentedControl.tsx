interface Option<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  label: string;
  disabled?: boolean;
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  disabled = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`flex shrink-0 rounded-lg border border-white/10 bg-white/5 p-0.5 ${disabled ? "opacity-40" : ""}`}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          disabled={disabled || option.disabled}
          onClick={() => onChange(option.value)}
          className={`rounded-md px-3 py-1.5 text-xs transition-colors outline-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-white/40 ${option.value === value ? "bg-claude text-white" : "text-white/60 hover:text-white"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
