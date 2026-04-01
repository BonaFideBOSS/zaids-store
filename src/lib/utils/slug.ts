/**
 * Generate a URL-safe slug from a given name.
 *
 * - Lowercases the input
 * - Replaces any non-alphanumeric character sequences with a single hyphen
 * - Strips leading/trailing hyphens
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
