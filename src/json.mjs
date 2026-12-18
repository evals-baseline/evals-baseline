import { Decimal, InputError, MAX_NUMBER_BYTES } from './decimal.mjs';

export const RUN_LIMIT = 8_388_608;
export const CONTROL_LIMIT = 1_048_576;
const utf8Decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const numberCharacter = /[0-9.eE+-]/;

function parseDocument(text) {
  const spaces = /[ \t\r\n]+/y;
  let cursor = 0;
  let values = 0;

  function whitespace() {
    spaces.lastIndex = cursor;
    if (spaces.test(text)) cursor = spaces.lastIndex;
  }

  function take(char) {
    if (text[cursor] !== char) return false;
    cursor++;
    return true;
  }

  function string() {
    const start = cursor;
    if (!take('"')) throw new InputError('invalid');
    let escaped = false;
    while (cursor < text.length) {
      const code = text.charCodeAt(cursor++);
      if (code === 34) {
        return escaped ? JSON.parse(text.slice(start, cursor)) : text.slice(start + 1, cursor - 1);
      }
      if (code < 32) throw new InputError('invalid');
      if (code === 92) {
        escaped = true;
        cursor++;
      }
    }
    throw new InputError('invalid');
  }

  function number() {
    const start = cursor;
    while (cursor < text.length && numberCharacter.test(text[cursor])) {
      if (cursor - start === MAX_NUMBER_BYTES) throw new InputError('limit');
      cursor++;
    }
    return new Decimal(text.slice(start, cursor));
  }

  function object(depth) {
    const result = Object.create(null);
    whitespace();
    if (take('}')) return result;
    do {
      whitespace();
      const key = string();
      if (Object.hasOwn(result, key)) throw new InputError('invalid');
      whitespace();
      if (!take(':')) throw new InputError('invalid');
      result[key] = value(depth);
      whitespace();
    } while (take(','));
    if (!take('}')) throw new InputError('invalid');
    return result;
  }

  function array(depth) {
    const result = [];
    whitespace();
    if (take(']')) return result;
    do {
      result.push(value(depth));
      whitespace();
    } while (take(','));
    if (!take(']')) throw new InputError('invalid');
    return result;
  }

  function value(depth) {
    if (++values > 100_000) throw new InputError('limit');
    whitespace();
    const char = text[cursor];
    if (char === '{' || char === '[') {
      if (depth === 32) throw new InputError('limit');
      cursor++;
      return char === '{' ? object(depth + 1) : array(depth + 1);
    }
    if (char === '"') return string();
    if (char === '-' || (char >= '0' && char <= '9')) return number();
    if (text.startsWith('true', cursor)) {
      cursor += 4;
      return true;
    }
    if (text.startsWith('false', cursor)) {
      cursor += 5;
      return false;
    }
    if (text.startsWith('null', cursor)) {
      cursor += 4;
      return null;
    }
    throw new InputError('invalid');
  }

  const root = value(0);
  whitespace();
  if (cursor !== text.length) throw new InputError('invalid');
  return root;
}

export function decode(bytes, maxBytes = RUN_LIMIT) {
  if (!(bytes instanceof Uint8Array)) throw new InputError('invalid');
  if (bytes.byteLength > maxBytes || bytes.byteLength > RUN_LIMIT) throw new InputError('limit');
  try {
    return parseDocument(utf8Decoder.decode(bytes));
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('invalid');
  }
}
