const TECHNICAL_PATTERN =
  /muitas tentativas|rate[\s-]?limit|limite|identificador|script|invalid input|objectid|mongodb|too many requests/i;

export function userFacingError(message: string | undefined, fallback: string): string {
  const text = message?.trim() ?? "";
  if (!text || TECHNICAL_PATTERN.test(text)) {
    return fallback;
  }
  return text;
}

export async function readApiError(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return userFacingError(data.error, fallback);
  } catch {
    return fallback;
  }
}
