// Shared classification options for reports and experiences. The reporter
// picks these themselves at submission time (a plain dropdown) rather than
// having a model infer them from free text -- no LLM call, no risk of a
// wrong guess slipping into filterable data. Code does the sorting/
// filtering in the data view; the model is never asked to classify.
export const INCIDENT_TYPES = [
  { value: "near_miss", label: "Near-miss" },
  { value: "collision", label: "Collision" },
  { value: "speeding", label: "Speeding" },
  { value: "blocked_crosswalk", label: "Blocked crosswalk / bike lane" },
  { value: "failure_to_yield", label: "Failure to yield" },
  { value: "red_light_running", label: "Red-light running" },
  { value: "other", label: "Other" },
] as const;

export type IncidentType = (typeof INCIDENT_TYPES)[number]["value"];

export const TIME_OF_DAY = [
  { value: "morning", label: "Morning" },
  { value: "midday", label: "Midday" },
  { value: "evening", label: "Evening" },
  { value: "night", label: "Night" },
] as const;

export type TimeOfDay = (typeof TIME_OF_DAY)[number]["value"];

export function incidentTypeLabel(value: string | null): string {
  return INCIDENT_TYPES.find((t) => t.value === value)?.label ?? "Unclassified";
}

export function timeOfDayLabel(value: string | null): string {
  return TIME_OF_DAY.find((t) => t.value === value)?.label ?? "Unspecified";
}
