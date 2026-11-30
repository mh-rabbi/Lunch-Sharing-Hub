type TransformArg = { value: unknown };

/** Trims strings; also accepts numbers (e.g. enrollId: 1025 → "1025"). */
export const toTrimmedString = ({ value }: TransformArg) =>
  typeof value === 'number'
    ? String(value)
    : typeof value === 'string'
      ? value.trim()
      : value;

/** Trims and lowercases (emails). */
export const toLowerTrimmed = ({ value }: TransformArg) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

/** Query-string boolean: "true"/"false" → true/false. */
export const toBoolean = ({ value }: TransformArg) =>
  value === 'true' ? true : value === 'false' ? false : value;
