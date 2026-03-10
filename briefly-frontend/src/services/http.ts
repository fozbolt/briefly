const DEFAULT_TIMEOUT_MS = 12000;

function sanitizeUrlForError(input: string): string {
  try {
    const parsed = new URL(input);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return input.split('?')[0].split('#')[0];
  }
}

export async function fetchJson<T>(
  input: string,
  init?: RequestInit,
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(input, {
      ...init,
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = '';
      try {
        const text = await response.text();
        if (text) {
          try {
            const parsed = JSON.parse(text) as { message?: unknown };
            if (typeof parsed.message === 'string' && parsed.message.trim().length > 0) {
              detail = `: ${parsed.message.trim()}`;
            }
          } catch {
            const cleaned = text.trim();
            if (cleaned.length > 0) {
              detail = `: ${cleaned.slice(0, 200)}`;
            }
          }
        }
      } catch {
        // ignore body parsing errors
      }
      throw new Error(`HTTP ${response.status} for ${sanitizeUrlForError(input)}${detail}`);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export async function postJson<TResponse>(
  input: string,
  payload: unknown,
  init?: RequestInit
): Promise<TResponse> {
  return fetchJson<TResponse>(input, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    body: JSON.stringify(payload),
    ...init,
  });
}
