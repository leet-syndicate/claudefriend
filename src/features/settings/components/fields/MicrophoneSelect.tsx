import { Select } from "../controls/Select";
import type { Microphone } from "../../types";

interface MicrophoneSelectProps {
  value: string | null;
  microphones: readonly Microphone[];
  onChange: (name: string | null) => void;
  disabled: boolean;
}

export function MicrophoneSelect({
  value,
  microphones,
  onChange,
  disabled,
}: MicrophoneSelectProps) {
  const missing = value !== null && !microphones.some((m) => m.name === value);
  const options = [
    { value: "", label: "System default" },
    ...(missing ? [{ value, label: `${value} (not connected)` }] : []),
    ...microphones.map((m) => ({ value: m.name, label: m.name })),
  ];

  return (
    <Select
      label="Microphone"
      value={value ?? ""}
      options={options}
      disabled={disabled}
      onChange={(v) => onChange(v || null)}
    />
  );
}
