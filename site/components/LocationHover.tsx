"use client";

import { useState } from "react";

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

  if (lat == null || lon == null) return <>{children}</>;

  return (
    <span
      className="relative underline decoration-dotted underline-offset-4 cursor-help"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
      {hovered && (
        <span className="absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 rounded-md border border-black/10 bg-background p-1 shadow-lg dark:border-white/20">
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
