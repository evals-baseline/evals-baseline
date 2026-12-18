import { createHash } from 'node:crypto';
import {
  ACTION_ENTRIES,
  ACTION_FILE,
  COMMITTED_DIRECTORY,
  CONCATENATED_MODULES,
  COPY_ENTRIES,
  COPY_FILE,
  ENTRY_PATHS,
  MANIFEST_FILE,
  SOURCE_SET,
  sourcePath,
} from './layout.mjs';
import { BuildRefusal, stripPart } from './strip.mjs';

const PACKAGE_VERSION = /^2\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const SPECIFICATION_VERSION = '2.0';

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

export function parseVersionLine(versionLine) {
  if (typeof versionLine !== 'string' || !PACKAGE_VERSION.test(versionLine)) {
    throw new BuildRefusal('--version must print one 2.x package version');
  }
  return { package: versionLine, specification: SPECIFICATION_VERSION };
}

const header = (versionLine) => `// ${versionLine}\n// Generated file. Do not edit. Rebuild with: node build/build.mjs\n`;

const withOneTrailingNewline = (text) => `${text.replace(/^\n+/, '').replace(/\n+$/, '')}\n`;

function assemble({ versionLine, parts }) {
  const earlier = new Set();
  const bodies = parts.map(({ path, text }) => {
    const body = withOneTrailingNewline(stripPart({ path, text, earlier }));
    earlier.add(path);
    return body;
  });
  return `${header(versionLine)}\n${bodies.join('\n')}`;
}

function requireText(table, key, path) {
  if (typeof table[key] !== 'string') throw new BuildRefusal(`${path} is missing`);
  return table[key];
}

function manifestFor({ version, sources, action, copy }) {
  const listing = SOURCE_SET.map((name) => `${sha256(sources[name])}  ${sourcePath(name)}\n`).join('');
  const manifest = {
    package: version.package,
    specification: version.specification,
    sourceSet: { sha256: sha256(listing), files: SOURCE_SET.map(sourcePath) },
    generated: {
      [`${COMMITTED_DIRECTORY}/${ACTION_FILE}`]: sha256(action),
      [`${COMMITTED_DIRECTORY}/${COPY_FILE}`]: sha256(copy),
    },
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

export function generate({ sources, entries, versionLine }) {
  const version = parseVersionLine(versionLine);
  const sourceTexts = Object.fromEntries(SOURCE_SET.map((name) => [name, requireText(sources, name, sourcePath(name))]));
  const entryTexts = Object.fromEntries(ENTRY_PATHS.map((path) => [path, requireText(entries, path, path)]));
  const modules = CONCATENATED_MODULES.map((name) => ({ path: sourcePath(name), text: sourceTexts[name] }));
  const entryParts = (paths) => paths.map((path) => ({ path, text: entryTexts[path] }));

  const banner = `evals-baseline ${version.package} (specification ${version.specification})`;
  const action = assemble({ versionLine: banner, parts: [...modules, ...entryParts(ACTION_ENTRIES)] });
  const copy = assemble({ versionLine: banner, parts: [...modules, ...entryParts(COPY_ENTRIES)] });
  const manifest = manifestFor({ version, sources: sourceTexts, action, copy });

  return { [ACTION_FILE]: action, [COPY_FILE]: copy, [MANIFEST_FILE]: manifest };
}
