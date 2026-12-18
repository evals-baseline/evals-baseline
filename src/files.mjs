import { closeSync, constants, fstatSync, linkSync, lstatSync, mkdtempSync, openSync, readSync, rmSync, writeFileSync } from 'node:fs';
import { InputError } from './decimal.mjs';
import { CONTROL_LIMIT, RUN_LIMIT } from './json.mjs';

function localOperand(path) {
  if (typeof path !== 'string' || !path.trim() || /^[\\/]{2}/.test(path)) return false;
  if (process.platform === 'win32' && /^[a-z]:[\\/](?![\\/])/i.test(path)) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(path);
}

function regularSnapshot(fd, limit) {
  const stat = fstatSync(fd);
  if (!stat.isFile()) throw new InputError('invalid');
  if (stat.size > limit) throw new InputError('limit');
  let buffer = Buffer.allocUnsafe(stat.size + 1);
  let length = 0;
  for (;;) {
    const count = readSync(fd, buffer, length, buffer.length - length, null);
    if (count === 0) return buffer.subarray(0, length);
    length += count;
    if (length > limit) throw new InputError('limit');
    if (length === buffer.length) {
      const expanded = Buffer.allocUnsafe(limit + 1);
      buffer.copy(expanded);
      buffer = expanded;
    }
  }
}

export function readBytes(path, maxBytes = RUN_LIMIT) {
  if (!localOperand(path) || !Number.isSafeInteger(maxBytes) || maxBytes < 0) throw new InputError('invalid');
  try {
    if (!lstatSync(path).isFile()) throw new InputError('invalid');
    const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
    try {
      return regularSnapshot(fd, Math.min(maxBytes, RUN_LIMIT));
    } finally {
      closeSync(fd);
    }
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError(error.code === 'ENOENT' ? 'missing' : 'invalid');
  }
}

function publishProposal(text) {
  const staging = mkdtempSync('.evals-proposal-');
  try {
    const path = `${staging}/proposal`;
    writeFileSync(path, text, { flag: 'wx', mode: 0o600 });
    linkSync(path, 'policy.proposed.json');
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

export function writeProposal(text) {
  if (typeof text !== 'string') throw new InputError('invalid');
  if (text.length > CONTROL_LIMIT || Buffer.byteLength(text) > CONTROL_LIMIT) throw new InputError('limit');
  try {
    publishProposal(text);
  } catch {
    throw new InputError('invalid');
  }
}
