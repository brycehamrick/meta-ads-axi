/**
 * Narrowing helpers shared by every command. All Meta Ads CLI JSON payloads
 * flow through these so unexpected shapes degrade cleanly instead of crashing.
 */

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined;
}

export function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function asRecordArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is Record<string, unknown> => isRecord(row));
}

/** Drop undefined values from a record so TOON output stays clean. */
export function compact(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (value !== undefined) out[key] = value;
  }
  return out;
}

/**
 * Normalize rows to a uniform key set (missing cells become null) so TOON
 * renders them as a compact tabular block instead of a verbose object list.
 */
export function stableRows(
  rows: Array<Record<string, unknown>>,
): Array<Record<string, unknown>> {
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(key);
      }
    }
  }
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const key of keys) {
      out[key] = row[key] === undefined ? null : row[key];
    }
    return out;
  });
}

/**
 * Extract an array of records from a Meta Ads CLI JSON response, handling
 * bare arrays, `{ data: [...] }`, or single-object wrappers.
 */
export function extractRows(payload: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) {
    return asRecordArray(payload);
  }
  if (isRecord(payload)) {
    if (Array.isArray(payload["data"])) return asRecordArray(payload["data"]);
    if (Array.isArray(payload["items"])) return asRecordArray(payload["items"]);
    if (Array.isArray(payload["results"])) return asRecordArray(payload["results"]);
  }
  return [];
}
