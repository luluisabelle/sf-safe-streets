"use client";

import { useEffect, useRef, useState } from "react";

interface Suggestion {
  location: string;
  lat: number;
  lon: number;
  neighborhood: string | null;
}

export function IntersectionAutocomplete({
  value,
  onChange,
  onSelect,
}: {
  value: string;
  onChange: (text: string) => void;
  onSelect: (s: Suggestion) => void;
}) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const resp = await fetch(`/api/intersections?q=${encodeURIComponent(value)}`);
        const data = await resp.json();
        setSuggestions(data.suggestions ?? []);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, 400); // debounced -- DataSF is our own data, but no reason to query on every keystroke
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value]);

  return (
    <div className="relative">
      <input
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Start typing, e.g. 16th St & Mission St"
        className="w-full rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/20"
      />
      {loading && <div className="absolute right-3 top-2.5 text-xs opacity-50">searching…</div>}
      {open && suggestions.length > 0 && (
        <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-md border border-black/10 bg-background shadow-lg dark:border-white/20">
          {suggestions.map((s) => (
            <button
              key={s.location}
              type="button"
              onMouseDown={() => {
                onSelect(s);
                setOpen(false);
              }}
              className="block w-full px-3 py-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10"
            >
              {s.location}
              {s.neighborhood && <span className="ml-2 opacity-60">· {s.neighborhood}</span>}
            </button>
          ))}
        </div>
      )}
      <p className="mt-1 text-xs opacity-50">
        Suggestions come from past SF crash data. If your intersection isn&apos;t listed, just type
        it — the neighborhood will stay unset, which is fine.
      </p>
    </div>
  );
}
