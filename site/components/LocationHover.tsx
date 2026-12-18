"use client";

import { useRef, useState } from "react";

// Esri's World Imagery service is public and keyless -- no account/API key
// setup needed, which is why it's the "satellite for now" option. The
// `export` endpoint takes a plain lat/lon bounding box (no slippy-map tile
// math required) and returns a correctly-centered crop.
function satelliteUrl(lat: number, lon: number, size = 220) {
  const delta = 0.0012; // roughly a block and a half across
  const bbox = [lon - delta, lat - delta, lon + delta, lat + delta].join(",");
  const params = new URLSearchParams({
    bbox,
    bboxSR: "4326",
    size: `${size},${size}`,
    format: "png",
    f: "image",
  });
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?${params}`;
}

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
          className="z-10 rounded-md border border-black/10 bg-background p-1 shadow-lg dark:border-white/20"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={satelliteUrl(lat, lon)}
            alt={`Satellite view of ${name}`}
            width={220}
            height={220}
            className="block rounded"
          />
          <span className="mt-1 block text-center text-xs opacity-60">{name}</span>
        </span>
      )}
    </span>
  );
}
