const s = 1000;
const m = s * 60;
const h = m * 60;
const d = h * 24;
const w = d * 7;
const y = d * 365.25;
const mo = y / 12;

// Longest supported unit is "milliseconds" (12 characters).
const MAX_UNIT_LENGTH = 12;
// 15 significant digits and 10^15 are both exact in IEEE-754 double, so
// dividing the accumulated integer by 10^fracDigits matches parseFloat().
const MAX_EXACT_DIGITS = 15;

type Years = 'years' | 'year' | 'yrs' | 'yr' | 'y';
type Months = 'months' | 'month' | 'mo';
type Weeks = 'weeks' | 'week' | 'w';
type Days = 'days' | 'day' | 'd';
type Hours = 'hours' | 'hour' | 'hrs' | 'hr' | 'h';
type Minutes = 'minutes' | 'minute' | 'mins' | 'min' | 'm';
type Seconds = 'seconds' | 'second' | 'secs' | 'sec' | 's';
type Milliseconds = 'milliseconds' | 'millisecond' | 'msecs' | 'msec' | 'ms';
type Unit =
  | Years
  | Months
  | Weeks
  | Days
  | Hours
  | Minutes
  | Seconds
  | Milliseconds;

type UnitAnyCase = Capitalize<Unit> | Uppercase<Unit> | Unit;

export type StringValue =
  | `${number}`
  | `${number}${UnitAnyCase}`
  | `${number} ${UnitAnyCase}`;

interface Options {
  /**
   * Set to `true` to use verbose formatting. Defaults to `false`.
   */
  long?: boolean;
}

/**
 * Parse or format the given value.
 *
 * @param value - The string or number to convert
 * @param options - Options for the conversion
 * @throws Error if `value` is not a non-empty string or a number
 */
export function ms(value: StringValue, options?: Options): number;
export function ms(value: number, options?: Options): string;
export function ms(
  value: StringValue | number,
  options?: Options,
): number | string {
  if (typeof value === 'string') {
    return parse(value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('Value provided to ms.format() must be of type number.');
    }
    return options?.long ? fmtLong(value) : fmtShort(value);
  }
  throw new Error(
    `Value provided to ms() must be a string or number. value=${JSON.stringify(value)}`,
  );
}

/**
 * Parse the given string and return milliseconds.
 *
 * @param str - A string to parse to milliseconds
 * @returns The parsed value in milliseconds, or `NaN` if the string can't be
 * parsed
 */
export function parse(str: string): number {
  if (typeof str !== 'string' || str.length === 0 || str.length > 100) {
    throw new Error(
      `Value provided to ms.parse() must be a string with length between 1 and 99. value=${JSON.stringify(str)}`,
    );
  }

  const len = str.length;
  let i = 0;
  let negative = false;
  if (str.charCodeAt(0) === 45) {
    negative = true;
    i = 1;
  }

  let value = 0;
  let digits = 0;
  while (i < len) {
    const code = str.charCodeAt(i);
    if (code < 48 || code > 57) {
      break;
    }
    value = value * 10 + (code - 48);
    digits++;
    i++;
  }

  let fracDigits = 0;
  if (i < len && str.charCodeAt(i) === 46) {
    i++;
    while (i < len) {
      const code = str.charCodeAt(i);
      if (code < 48 || code > 57) {
        break;
      }
      value = value * 10 + (code - 48);
      fracDigits++;
      i++;
    }
    if (fracDigits === 0) {
      return NaN;
    }
  } else if (digits === 0) {
    return NaN;
  }

  let n: number;
  if (digits + fracDigits <= MAX_EXACT_DIGITS) {
    n = fracDigits === 0 ? value : value / 10 ** fracDigits;
    if (negative) {
      n = -n;
    }
  } else {
    n = parseFloat(str.slice(0, i));
  }

  while (i < len && str.charCodeAt(i) === 32) {
    i++;
  }

  const unitLen = len - i;
  if (unitLen === 0) {
    return n;
  }
  if (unitLen > MAX_UNIT_LENGTH) {
    return NaN;
  }

  const unit = str.slice(i).toLowerCase();
  switch (unit) {
    case 'years':
    case 'year':
    case 'yrs':
    case 'yr':
    case 'y':
      return n * y;
    case 'months':
    case 'month':
    case 'mo':
      return n * mo;
    case 'weeks':
    case 'week':
    case 'w':
      return n * w;
    case 'days':
    case 'day':
    case 'd':
      return n * d;
    case 'hours':
    case 'hour':
    case 'hrs':
    case 'hr':
    case 'h':
      return n * h;
    case 'minutes':
    case 'minute':
    case 'mins':
    case 'min':
    case 'm':
      return n * m;
    case 'seconds':
    case 'second':
    case 'secs':
    case 'sec':
    case 's':
      return n * s;
    case 'milliseconds':
    case 'millisecond':
    case 'msecs':
    case 'msec':
    case 'ms':
      return n;
    default:
      return NaN;
  }
}

/**
 * Parse the given StringValue and return milliseconds.
 *
 * @param value - A typesafe StringValue to parse to milliseconds
 * @returns The parsed value in milliseconds, or `NaN` if the string can't be
 * parsed
 */
export function parseStrict(value: StringValue): number {
  return parse(value);
}

/**
 * Short format for `ms`.
 */
function fmtShort(ms: number): StringValue {
  const msAbs = Math.abs(ms);
  if (msAbs < d) {
    if (msAbs < m) {
      if (msAbs >= s) {
        return `${Math.round(ms / s)}s`;
      }
      return `${ms}ms`;
    }
    if (msAbs >= h) {
      return `${Math.round(ms / h)}h`;
    }
    return `${Math.round(ms / m)}m`;
  }
  if (msAbs < w) {
    return `${Math.round(ms / d)}d`;
  }
  if (msAbs < mo) {
    return `${Math.round(ms / w)}w`;
  }
  if (msAbs < y) {
    return `${Math.round(ms / mo)}mo`;
  }
  return `${Math.round(ms / y)}y`;
}

/**
 * Long format for `ms`.
 */
function fmtLong(ms: number): StringValue {
  const msAbs = Math.abs(ms);
  if (msAbs < d) {
    if (msAbs < m) {
      if (msAbs >= s) {
        return plural(ms, msAbs, s, ' second', ' seconds');
      }
      return `${ms} ms`;
    }
    if (msAbs >= h) {
      return plural(ms, msAbs, h, ' hour', ' hours');
    }
    return plural(ms, msAbs, m, ' minute', ' minutes');
  }
  if (msAbs < w) {
    return plural(ms, msAbs, d, ' day', ' days');
  }
  if (msAbs < mo) {
    return plural(ms, msAbs, w, ' week', ' weeks');
  }
  if (msAbs < y) {
    return plural(ms, msAbs, mo, ' month', ' months');
  }
  return plural(ms, msAbs, y, ' year', ' years');
}

/**
 * Format the given integer as a string.
 *
 * @param ms - milliseconds
 * @param options - Options for the conversion
 * @returns The formatted string
 */
export function format(ms: number, options?: Options): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) {
    throw new Error('Value provided to ms.format() must be of type number.');
  }

  return options?.long ? fmtLong(ms) : fmtShort(ms);
}

/**
 * Pluralization helper.
 */
function plural(
  ms: number,
  msAbs: number,
  n: number,
  singular: string,
  pluralName: string,
): StringValue {
  return `${Math.round(ms / n)}${msAbs >= n * 1.5 ? pluralName : singular}` as StringValue;
}
