// Fetch helper for the DataSF (Socrata) API -- the TypeScript twin of
// tools/datasf.py. No caching here (serverless, stateless requests); the
// Python version's cache is for notebook/eval iteration speed, not needed
// for a single request-response web call.

const DATASETS = {
  crashes_injury: "ubvf-ztfx",
  high_injury_network_2022: "8vtn-qytr",
} as const;

type DatasetName = keyof typeof DATASETS;

export async function fetchDataset(
  name: DatasetName,
  params: { where?: string; limit?: number } = {}
): Promise<Record<string, string>[]> {
  const resourceId = DATASETS[name];
  const url = new URL(`https://data.sfgov.org/resource/${resourceId}.json`);
  url.searchParams.set("$limit", String(params.limit ?? 50000));
  if (params.where) url.searchParams.set("$where", params.where);

  // Seen in production (not locally): intermittent 425 "Too Early" from
  // Socrata's edge, most likely a connection-reuse quirk on Vercel's
  // serverless fetch. A short retry absorbs it rather than surfacing a
  // tool error the model then has to notice and retry on its own.
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 300 * attempt));
    const resp = await fetch(url.toString(), { cache: "no-store" });
    if (resp.ok) return resp.json();
    lastError = new Error(`DataSF fetch failed: ${resp.status} ${resp.statusText}`);
  }
  throw lastError;
}
