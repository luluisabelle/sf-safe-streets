// Esri's World Imagery service is public and keyless -- no account/API key
// setup needed, which is why it's the "satellite for now" option. The
// `export` endpoint takes a plain lat/lon bounding box (no slippy-map tile
// math required) and returns a correctly-centered crop.
export function satelliteUrl(lat: number, lon: number, size = 220) {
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
