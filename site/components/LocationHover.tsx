"use client";

import { useRef, useState } from "react";
import { satelliteUrl } from "@/lib/satellite";

// Matches the rendered popup box (220px image + padding + border) so the
// viewport-clamping math below has a size to clamp against.
const POPUP_WIDTH = 236;
const POPUP_HEIGHT = 260;

export function LocationHover({
  name,
  lat,
  lon,
  children,
}: {
  name: string;
  lat: number | null;
  lon: number | null;
  children: React.ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLSpanElement>(null);

  if (lat == null || lon == null) return <>{children}</>;

  // Centering the popup on the trigger (e.g. the page's own <h1>, which can
  // sit right at the left edge of a narrow content column) pushes it past
  // the edge of the viewport. Measuring the trigger's position on hover and
  // clamping to the viewport keeps the whole popup on-screen instead.
  function handleEnter() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const margin = 8;
      const left = Math.max(
        margin,
        Math.min(rect.left + rect.width / 2 - POPUP_WIDTH / 2, window.innerWidth - POPUP_WIDTH - margin)
      );
      const showAbove = rect.top > POPUP_HEIGHT + margin;
      const top = showAbove ? rect.top - POPUP_HEIGHT - margin : rect.bottom + margin;
      setStyle({ position: "fixed", left, top, width: POPUP_WIDTH });
    }
    setHovered(true);
  }

  return (
    <span
      ref={triggerRef}
      className="underline decoration-dotted underline-offset-4 cursor-help"
      onMouseEnter={handleEnter}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
      {hovered && (
        <span
          style={style}
          className="z-10 border border-foreground bg-background p-[7px]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={satelliteUrl(lat, lon)}
            alt={`Satellite view of ${name}`}
            width={220}
            height={220}
            className="block contrast-125 grayscale"
          />
          <span className="mt-1.5 block text-xs opacity-70">{name}</span>
        </span>
      )}
    </span>
  );
}
