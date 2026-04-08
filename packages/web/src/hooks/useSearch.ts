import { useState, useCallback, useEffect, useRef } from "react";
import type { StorageObject } from "@tack/shared";
import { api } from "../api";

export interface UseSearchState {
  query: string;
  results: StorageObject[];
  loading: boolean;
  error: string | null;
  isSearching: boolean;
}

export interface UseSearchActions {
  setQuery: (query: string) => void;
  search: () => Promise<void>;
  clear: () => void;
}

export function useSearch(
  bucket: string | null,
): [UseSearchState, UseSearchActions] {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StorageObject[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const isSearching = query.length > 0;

  const search = useCallback(async () => {
    if (!bucket || !query.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await api.search(bucket, query.trim());
      setResults(result.objects);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [bucket, query]);

  const clear = useCallback(() => {
    setQuery("");
    setResults([]);
    setError(null);
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (query.trim().length >= 2) {
      debounceRef.current = setTimeout(() => {
        search();
      }, 300);
    } else {
      setResults([]);
    }

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, search]);

  return [
    { query, results, loading, error, isSearching },
    { setQuery, search, clear },
  ];
}
