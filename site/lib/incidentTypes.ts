// Shared classification options for reports and experiences. The reporter
// picks these themselves at submission time (plain dropdowns) rather than
// having a model infer them from free text -- no LLM call, no risk of a
// wrong guess slipping into filterable data. Code does the sorting/
// filtering in the data view; the model is never asked to classify.
//
// Split into two independent axes, not one flat list: OUTCOME is "what
// happened" (did anyone get hit or not), CONTRIBUTING_FACTOR is "why" (an
// optional guess at the cause). A single list that mixed "near-miss" in
// with "speeding"/"blocked crosswalk" forced a false choice -- a near-miss
// caused by speeding had to be filed as one or the other, losing whichever
// wasn't picked. Outcome matters enough to get its own dedicated handling
// (near-misses are the one category of community data official DataSF
// records can never contain at all -- a collision eventually shows up
// there, a near-miss never does), which is why it's required while the
// cause is just a helpful optional guess.
//
// "hazard" covers ongoing problems where nobody was hit or nearly hit (a
// short signal, a blind corner). Without it those had to be filed as a
// near-miss or collision, and letters to officials repeated the claim. For
// the same reason neither the forms nor the API assume an outcome.
export const OUTCOMES = [
  { value: "collision", label: "Collision" },
  { value: "near_miss", label: "Near-miss" },
  { value: "hazard", label: "Hazard or concern" },
] as const;

export type Outcome = (typeof OUTCOMES)[number]["value"];

export const CONTRIBUTING_FACTORS = [
  { value: "speeding", label: "Speeding" },
  { value: "blocked_crosswalk", label: "Blocked crosswalk / bike lane" },
  { value: "failure_to_yield", label: "Failure to yield" },
  { value: "red_light_running", label: "Red-light running" },
  { value: "other", label: "Other" },
] as const;

export type ContributingFactor = (typeof CONTRIBUTING_FACTORS)[number]["value"];

export const TIME_OF_DAY = [
  { value: "morning", label: "Morning" },
  { value: "midday", label: "Midday" },
  { value: "evening", label: "Evening" },
  { value: "night", label: "Night" },
] as const;

export type TimeOfDay = (typeof TIME_OF_DAY)[number]["value"];

export function outcomeLabel(value: string | null): string {
  return OUTCOMES.find((o) => o.value === value)?.label ?? "Unspecified";
}

export function contributingFactorLabel(value: string | null): string {
  return CONTRIBUTING_FACTORS.find((f) => f.value === value)?.label ?? "Not specified";
}

export function timeOfDayLabel(value: string | null): string {
  return TIME_OF_DAY.find((t) => t.value === value)?.label ?? "Unspecified";
}
