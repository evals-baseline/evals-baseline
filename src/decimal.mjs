export class InputError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

export const MAX_NUMBER_BYTES = 64;
const MAX_NUMBER_EXPONENT = 64;
export const DECIMAL_PLACES = MAX_NUMBER_BYTES + MAX_NUMBER_EXPONENT;
const decimalUnit = 10n ** BigInt(DECIMAL_PLACES);
const decimalPattern = /^(-?)(0|[1-9][0-9]*)(?:\.([0-9]+))?(?:[eE]([+-]?[0-9]+))?$/;

function normalizedDecimal(raw, maxExponent) {
  const match = decimalPattern.exec(raw);
  if (!match) throw new InputError('invalid');
  const [, sign, whole, fraction = '', exponent = '0'] = match;
  const writtenPower = Number(exponent);
  if (Math.abs(writtenPower) > maxExponent) throw new InputError('limit');
  const digits = whole + fraction;
  let end = digits.length;
  while (end && digits[end - 1] === '0') end--;
  if (!end) return { coefficient: 0n, power: 0 };
  const coefficient = BigInt(sign + digits.slice(0, end));
  return { coefficient, power: writtenPower + whole.length - end };
}

export class Decimal {
  constructor(raw) {
    if (typeof raw !== 'string') throw new InputError('invalid');
    if (raw.length > MAX_NUMBER_BYTES) throw new InputError('limit');
    const { coefficient, power } = normalizedDecimal(raw, MAX_NUMBER_EXPONENT);
    this.raw = raw;
    this.coefficient = coefficient;
    this.power = power;
    Object.freeze(this);
  }

  toString() {
    return this.raw;
  }

  toJSON() {
    return JSON.rawJSON(this.raw);
  }
}

export function decimal(value) {
  return value instanceof Decimal || Number.isFinite(value);
}

function decimalParts(value) {
  if (value instanceof Decimal) return value;
  if (!Number.isFinite(value)) throw new InputError('invalid');
  return normalizedDecimal(String(value), 324);
}

function decimalScale(coefficient, power) {
  return power === 0 ? coefficient : coefficient * 10n ** BigInt(power);
}

export function decimalUnits(value) {
  if (!decimal(value)) return null;
  if (Number.isSafeInteger(value)) return BigInt(value) * decimalUnit;
  const { coefficient, power } = decimalParts(value);
  if (power === 0) return coefficient * decimalUnit;
  const shift = power + DECIMAL_PLACES;
  return shift < 0 ? coefficient / 10n ** BigInt(-shift) : decimalScale(coefficient, shift);
}

export function integerValue(value) {
  if (!decimal(value)) return undefined;
  const { coefficient, power } = decimalParts(value);
  return power < 0 ? undefined : decimalScale(coefficient, power);
}

export function compareDecimal(a, b) {
  const left = decimalParts(a);
  const right = decimalParts(b);
  const common = Math.min(left.power, right.power);
  const x = decimalScale(left.coefficient, left.power - common);
  const y = decimalScale(right.coefficient, right.power - common);
  return x < y ? -1 : x > y ? 1 : 0;
}

export function millionths(value) {
  const { coefficient, power } = decimalParts(value);
  const shift = power + 6;
  if (shift >= 0) return decimalScale(coefficient, shift);
  const divisor = 10n ** BigInt(-shift);
  const units = coefficient / divisor;
  const twiceRemainder = (coefficient % divisor) * 2n;
  if (twiceRemainder >= divisor) return units + 1n;
  if (twiceRemainder < -divisor) return units - 1n;
  return units;
}

function appendStructuralKey(value, parts) {
  if (decimal(value)) {
    const { coefficient, power } = decimalParts(value);
    parts.push(`${coefficient}e${power}`);
  } else if (Array.isArray(value)) {
    parts.push('[');
    for (let i = 0; i < value.length; i++) {
      if (i) parts.push(',');
      appendStructuralKey(value[i], parts);
    }
    parts.push(']');
  } else if (value && typeof value === 'object') {
    parts.push('{');
    let first = true;
    for (const key of Object.keys(value).sort()) {
      if (!first) parts.push(',');
      first = false;
      parts.push(JSON.stringify(key), ':');
      appendStructuralKey(value[key], parts);
    }
    parts.push('}');
  } else if (value === null || typeof value === 'boolean' || typeof value === 'string') {
    parts.push(JSON.stringify(value));
  } else {
    throw new InputError('invalid');
  }
}

export function keyOf(value) {
  const parts = [];
  appendStructuralKey(value, parts);
  return parts.join('');
}
