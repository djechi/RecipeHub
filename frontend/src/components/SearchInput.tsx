import { HiMagnifyingGlass, HiXMark } from "react-icons/hi2";

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
};

export default function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  className = "",
}: SearchInputProps) {
  return (
    <div className={`search-bar ${className}`}>
      <HiMagnifyingGlass className="search-bar-icon" aria-hidden />
      <input
        type="text"
        role="searchbox"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="search-bar-input"
        autoComplete="off"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="search-bar-clear"
          aria-label="Clear search"
        >
          <HiXMark className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
