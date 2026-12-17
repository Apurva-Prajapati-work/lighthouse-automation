export const MAX_PAGES_HARD_CAP = 100;
export const MAX_FILTER_PATTERN_COUNT = 50;
export const MAX_FILTER_PATTERN_LENGTH = 256;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function validateMaxPages(
  value: number | undefined,
  defaultMaxPages: number,
  fieldName = "maxPages"
): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (!Number.isInteger(value) || value < 1) {
    throw new ValidationError(
      `Invalid ${fieldName} value: ${value}. Must be a positive integer.`
    );
  }

  const cap = Math.min(defaultMaxPages, MAX_PAGES_HARD_CAP);

  return Math.min(value, cap);
}

export function validateUrlFilterPatterns(
  patterns: string[] | undefined,
  fieldName: string
): string[] | undefined {
  if (patterns === undefined) {
    return undefined;
  }

  if (patterns.length > MAX_FILTER_PATTERN_COUNT) {
    throw new ValidationError(
      `${fieldName} must contain at most ${MAX_FILTER_PATTERN_COUNT} patterns`
    );
  }

  for (const pattern of patterns) {
    if (pattern.length > MAX_FILTER_PATTERN_LENGTH) {
      throw new ValidationError(
        `${fieldName} patterns must be at most ${MAX_FILTER_PATTERN_LENGTH} characters`
      );
    }
  }

  return patterns;
}