import { existsSync } from 'node:fs';
import { join, posix } from 'node:path';
import { README } from './doc-constants.mjs';
import { ROOT } from './support.mjs';

const REPOSITORY_URL = 'https://github.com/evals-baseline/evals-baseline/blob/HEAD/';
const FENCED_BLOCK = /^(`{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const CODE_SPAN = /`[^`\n]+`/g;
const HEADING = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/gm;
const LINK_TEXT = String.raw`\[(?:[^\]\\]|\\[\s\S])*\]`;
const INLINE_LINK = new RegExp(String.raw`!?${LINK_TEXT}\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)`, 'g');
const REFERENCE_USE = new RegExp(String.raw`!?${LINK_TEXT}\[([^\]]+)\]`, 'g');
const REFERENCE_DEFINITION = /^ {0,3}\[([^\]]+)\]:[ \t]*<?(\S+?)>?[ \t]*$/gm;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

const withoutFences = (text) => text.replace(FENCED_BLOCK, '');
const prose = (text) => withoutFences(text).replace(CODE_SPAN, 'x');
const keyOf = (label) => label.trim().replace(/\s+/g, ' ').toLowerCase();
const onDisk = (path) => existsSync(join(ROOT, path));

export const slugOf = (heading) =>
  heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replaceAll(' ', '-');

export function anchorsOf(text) {
  const seen = new Map();
  const anchors = [...withoutFences(text).matchAll(HEADING)].map(([, heading]) => {
    const slug = slugOf(heading);
    const earlier = seen.get(slug) ?? 0;
    seen.set(slug, earlier + 1);
    return earlier === 0 ? slug : `${slug}-${earlier}`;
  });
  return new Set(anchors);
}

function linksOf(text) {
  const body = prose(text);
  const definitions = new Map([...body.matchAll(REFERENCE_DEFINITION)].map(([, label, destination]) => [keyOf(label), destination]));
  const used = [...body.matchAll(REFERENCE_USE)].map(([, label]) => keyOf(label));
  return {
    destinations: [...[...body.matchAll(INLINE_LINK)].map(([, destination]) => destination), ...used.filter((key) => definitions.has(key)).map((key) => definitions.get(key))],
    undefinedKeys: [...new Set(used.filter((key) => !definitions.has(key)))],
  };
}

function targetOf(document, destination) {
  const inside = destination.startsWith(REPOSITORY_URL);
  if (!inside && HAS_SCHEME.test(destination)) return null;
  const local = inside ? destination.slice(REPOSITORY_URL.length) : destination;
  const [file, ...fragment] = local.split('#');
  const anchor = fragment.length > 0 ? fragment.join('#') : null;
  if (file === '') return { path: document, anchor };
  return { path: inside ? posix.normalize(file) : posix.normalize(posix.join(posix.dirname(document), file)), anchor };
}

function problemsOfLink(documents, exists, document, destination) {
  const target = targetOf(document, destination);
  if (target === null) return [];
  const { path, anchor } = target;
  const link = `${document} links to ${destination}`;
  if (path.startsWith('..') || path.startsWith('/')) return [`${link}, and it leaves the repository`];
  if (path === 'HANDOFF.md' || path === 'docs/assertion-level-comparison.md' || path.startsWith('.agents/')) {
    return [`${link}, and ${path} is not a public file`];
  }
  const isPage = path in documents;
  if (!isPage && !exists(path)) return [`${link}, and ${path} does not exist`];
  if (anchor === null) return [];
  if (!isPage) return [`${link}, and ${path} is not a markdown page, so it has no anchors`];
  return anchorsOf(documents[path]).has(anchor) ? [] : [`${link}, and ${path} has no heading with the anchor #${anchor}`];
}

export function linkProblems(documents, exists = onDisk) {
  return Object.entries(documents).flatMap(([document, text]) => {
    const { destinations, undefinedKeys } = linksOf(text);
    return [
      ...undefinedKeys.map((key) => `${document} uses the link reference [${key}] and defines none`),
      ...destinations.flatMap((destination) => problemsOfLink(documents, exists, document, destination)),
    ];
  });
}

export function publicReadmeProblems(documents) {
  return linksOf(documents[README]).destinations
    .filter(destination => !destination.startsWith('#') && !HAS_SCHEME.test(destination))
    .map(destination => `${README} needs a public repository link for ${destination}`);
}

export function orphanProblems(documents) {
  const reached = new Set(
    linksOf(documents[README]).destinations.map((destination) => targetOf(README, destination)).filter((target) => target !== null).map(({ path }) => path),
  );
  return Object.keys(documents)
    .filter((path) => path !== README && !reached.has(path))
    .map((path) => `${path} is not linked from ${README}`);
}
