import { Icon } from "@/components/Icons";

export function SearchField({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label?: string;
}) {
  return (
    <label className="search-pill">
      <span className="sr-only">{label || placeholder}</span>
      <Icon name="search" size={18} />
      <input
        role="searchbox"
        type="text"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button type="button" className="clear-btn" aria-label="Clear" onClick={() => onChange("")}>
          <Icon name="xmark" size={11} />
        </button>
      ) : null}
    </label>
  );
}
