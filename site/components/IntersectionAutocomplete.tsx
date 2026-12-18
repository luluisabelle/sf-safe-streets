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
        aria-label="Intersection / street"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Start typing, e.g. 16th St & Mission St"
        className="w-full field"
      />
      {loading && <div className="absolute right-3 top-3.5 text-xs opacity-70">searching…</div>}
      {open && suggestions.length > 0 && (
        <div className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto border border-foreground bg-background">
          {suggestions.map((s) => (
            <button
              key={s.location}
              type="button"
              onMouseDown={() => {
                onSelect(s);
                setOpen(false);
              }}
              className="block w-full cursor-pointer px-3 py-2.5 text-left text-sm hover:bg-foreground hover:text-background"
            >
              {s.location}
              {s.neighborhood && <span className="ml-2 font-normal opacity-70">· {s.neighborhood}</span>}
            </button>
          ))}
        </div>
      )}
      <p className="mt-2 text-xs leading-relaxed font-normal opacity-70">
        Suggestions come from past SF crash data. If your intersection isn&apos;t listed, just type
        it — the neighborhood will stay unset, which is fine.
      </p>
    </div>
  );
}
