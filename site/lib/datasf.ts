// Fetch helper for the DataSF (Socrata) API -- the TypeScript twin of
// tools/datasf.py. No caching here (serverless, stateless requests); the
// Python version's cache is for notebook/eval iteration speed, not needed
// for a single request-response web call.

const DATASETS = {
  crashes_injury: "ubvf-ztfx",
  high_injury_network_2022: "8vtn-qytr",
} as const;

type DatasetName = keyof typeof DATASETS;

// SoQL ($where) interpolates strings the same way raw SQL does -- a value
// isn't safe to embed just because it came from server code. Every existing
// interpolated value is either hardcoded or validated against a fixed
// allowlist (e.g. SF_NEIGHBORHOODS) before it reaches a query, so this
// hasn't mattered yet. It will the moment free-text user input is
// interpolated directly (e.g. an intersection search box), so the escape
// helper exists before that lands, not after.
export function escapeSoqlString(value: string): string {
  return value.replace(/'/g, "''");
}

export async function fetchDataset(
  name: DatasetName,
  params: { where?: string; limit?: number; select?: string } = {}
): Promise<Record<string, string>[]> {
  const resourceId = DATASETS[name];
  const url = new URL(`https://data.sfgov.org/resource/${resourceId}.json`);
  url.searchParams.set("$limit", String(params.limit ?? 50000));
  if (params.where) url.searchParams.set("$where", params.where);
  if (params.select) url.searchParams.set("$select", params.select);

  // Socrata's edge intermittently rejects valid requests: 425 "Too Early" in
  // production, and 428 on roughly a third of requests in one local test.
  // Retrying absorbs it rather than surfacing a tool error the model then
  // has to notice and retry on its own.
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 300 * attempt + Math.random() * 200));
    const resp = await fetch(url.toString(), { cache: "no-store" });
    if (resp.ok) return resp.json();
    lastError = new Error(`DataSF fetch failed: ${resp.status} ${resp.statusText}`);
  }
  throw lastError;
}
