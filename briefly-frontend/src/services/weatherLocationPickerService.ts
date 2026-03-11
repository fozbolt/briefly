export function sanitizeLocationInput(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return '';
  }

  return trimmed
    .split(' ')
    .map((word) =>
      word
        .split('-')
        .map((chunk) =>
          chunk.length > 0
            ? `${chunk.charAt(0).toUpperCase()}${chunk.slice(1).toLowerCase()}`
            : ''
        )
        .join('-')
    )
    .join(' ');
}

function normalizeKey(value: string): string {
  return sanitizeLocationInput(value).toLocaleLowerCase();
}

export function isLocationSelected(existing: string[], candidate: string): boolean {
  const key = normalizeKey(candidate);
  if (!key) {
    return false;
  }
  return existing.some((location) => normalizeKey(location) === key);
}

export function canAddLocation(existing: string[], candidate: string, maxLocations = 5): boolean {
  const sanitized = sanitizeLocationInput(candidate);
  if (!sanitized) {
    return false;
  }
  if (existing.length >= maxLocations) {
    return false;
  }
  return !isLocationSelected(existing, sanitized);
}

export function buildAvailableLocationOptions(
  pool: string[],
  existing: string[],
  query: string
): string[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const seen = new Set<string>();

  return pool
    .map((location) => sanitizeLocationInput(location))
    .filter((location) => location.length > 0)
    .filter((location) => {
      const key = normalizeKey(location);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .filter((location) => !isLocationSelected(existing, location))
    .filter((location) =>
      normalizedQuery ? location.toLocaleLowerCase().includes(normalizedQuery) : true
    );
}
