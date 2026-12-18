"use client";

import { useEffect, useId, useRef, useState } from "react";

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
  const [active, setActive] = useState(-1); // keyboard-highlighted row, -1 for none
  const inputRef = useRef<HTMLInputElement>(null);
  const pickedRef = useRef<string | null>(null);
  const listId = useId();

  useEffect(() => {
    // Picking a suggestion also changes `value`; don't search for it again,
    // which would reopen the list.
    if (value.trim().length < 3 || value === pickedRef.current) return;
    let stale = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const resp = await fetch(`/api/intersections?q=${encodeURIComponent(value)}`);
        const data = await resp.json();
        if (stale) return;
        setSuggestions(data.suggestions ?? []);
        setActive(-1);
        setOpen(document.activeElement === inputRef.current);
      } finally {
        if (!stale) setLoading(false);
      }
    }, 400); // debounced -- DataSF is our own data, but no reason to query on every keystroke
    return () => {
      stale = true;
      clearTimeout(timer);
      setLoading(false);
    };
  }, [value]);

  const showList = open && suggestions.length > 0 && value.trim().length >= 3;

  function pick(s: Suggestion) {
    pickedRef.current = s.location;
    onSelect(s);
    setOpen(false);
    setActive(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (suggestions.length === 0) return;
      e.preventDefault();
      setOpen(true);
      const last = suggestions.length - 1;
      const next =
        e.key === "ArrowDown" ? (active >= last ? 0 : active + 1) : active <= 0 ? last : active - 1;
      setActive(next);
    } else if (e.key === "Enter" && showList && active >= 0) {
      e.preventDefault(); // choose the suggestion instead of submitting the form
      pick(suggestions[active]);
    } else if (e.key === "Escape" && showList) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        required
        role="combobox"
        aria-label="Intersection / street"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          pickedRef.current = null;
          onChange(e.target.value);
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => suggestions.length > 0 && value !== pickedRef.current && setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setActive(-1);
        }}
        placeholder="Start typing, e.g. 16th St & Mission St"
        className="w-full field"
      />
      {loading && <div className="absolute right-3 top-3.5 text-xs opacity-70">searching…</div>}
      <div
        id={listId}
        role="listbox"
        aria-label="Matching intersections"
        hidden={!showList}
        className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto border border-foreground bg-background"
      >
        {showList &&
          suggestions.map((s, i) => (
            <div
              key={s.location}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              onMouseDown={(e) => {
                e.preventDefault(); // keep focus in the input
                if (e.button === 0) pick(s);
              }}
              className={`cursor-pointer px-3 py-2.5 text-sm hover:bg-foreground hover:text-background ${
                i === active ? "bg-foreground text-background" : ""
              }`}
            >
              {s.location}
              {s.neighborhood && <span className="ml-2 font-normal opacity-70">· {s.neighborhood}</span>}
            </div>
          ))}
      </div>
      <p className="mt-2 text-xs leading-relaxed font-normal opacity-70">
        Suggestions come from past SF crash data. If your intersection isn&apos;t listed, just type
        it — the neighborhood will stay unset, which is fine.
      </p>
    </div>
  );
}
