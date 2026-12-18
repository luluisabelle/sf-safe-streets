// DataSF stores street names in all caps ("FREDERICK ST & STANYAN ST").
// Display-only: stored values and lookups keep the original string.
export function displayStreetName(name: string): string {
  if (name !== name.toUpperCase()) return name; // typed by a person, leave it alone
  return name
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    .replace(/\bMc([a-z])/g, (_, c: string) => `Mc${c.toUpperCase()}`);
}
