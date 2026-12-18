// Where an intersection's corner actually is. DataSF tags each crash with its
// distance in feet from the intersection: at 0 ft the coordinates are the
// city's own point for that corner, while others can be half a block away, so
// averaging them all drifts down the street.
export interface LocatedCrash {
  tb_latitude?: string;
  tb_longitude?: string;
  distance?: string;
}

export interface Corner {
  lat: number;
  lon: number;
  exact: boolean; // false when no crash was recorded right at the corner
}

export function cornerOf(rows: LocatedCrash[]): Corner | null {
  const points = rows
    .map((r) => ({
      lat: parseFloat(r.tb_latitude ?? ""),
      lon: parseFloat(r.tb_longitude ?? ""),
      feet: parseFloat(r.distance ?? ""),
    }))
    .filter((p) => !Number.isNaN(p.lat) && !Number.isNaN(p.lon));
  if (points.length === 0) return null;

  // Most common 0 ft point, not their mean: two streets can meet twice, and
  // the midpoint of two corners is neither of them.
  const tally = new Map<string, { lat: number; lon: number; n: number }>();
  for (const { lat, lon, feet } of points) {
    if (feet !== 0) continue;
    const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
    const entry = tally.get(key) ?? { lat, lon, n: 0 };
    entry.n += 1;
    tally.set(key, entry);
  }
  const best = [...tally.values()].sort((a, b) => b.n - a.n)[0];
  if (best) return { lat: Number(best.lat.toFixed(6)), lon: Number(best.lon.toFixed(6)), exact: true };

  const mean = (key: "lat" | "lon") =>
    Number((points.reduce((sum, p) => sum + p[key], 0) / points.length).toFixed(6));
  return { lat: mean("lat"), lon: mean("lon"), exact: false };
}
