import { Search, X } from "lucide-react";

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  onClear: () => void;
  loading: boolean;
  disabled?: boolean;
}

export function SearchBar({
  query,
  onQueryChange,
  onClear,
  loading,
  disabled,
}: SearchBarProps) {
  return (
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        {loading ? (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-vault-accent"></div>
        ) : (
          <Search className="h-4 w-4 text-vault-text-muted" />
        )}
      </div>
      <input
        type="text"
        value={query}
        onChange={e => onQueryChange(e.target.value)}
        placeholder="SEARCH OBJECTS, TAGS, METADATA..."
        disabled={disabled}
        className="block w-full pl-10 pr-10 py-2 bg-vault-selected border border-vault-border rounded-lg text-sm text-vault-text placeholder-vault-text-muted placeholder:text-xs focus:outline-none focus:ring-2 focus:ring-vault-accent focus:border-transparent disabled:opacity-50"
      />
      {query && (
        <button
          onClick={onClear}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-vault-text-muted hover:text-vault-text"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
