const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export function resolveCurrentRachaId(
  routeId: string | string[] | undefined,
  fallback: string,
): string {
  const value = Array.isArray(routeId) ? routeId[0] : routeId;
  if (typeof value === "string" && OBJECT_ID_PATTERN.test(value)) {
    return value;
  }
  return fallback;
}
