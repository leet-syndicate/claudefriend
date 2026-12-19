import { SPOKEN_LANGUAGES } from "./languages";
import { Select } from "./Select";

interface LanguageSelectProps {
  value: string;
  onChange: (code: string) => void;
  disabled: boolean;
}

const OPTIONS = SPOKEN_LANGUAGES.map((l) => ({ value: l.code, label: l.name }));

export function LanguageSelect({ value, onChange, disabled }: LanguageSelectProps) {
  return (
    <Select
      label="Spoken language"
      value={value}
      options={OPTIONS}
      disabled={disabled}
      onChange={onChange}
    />
  );
}
