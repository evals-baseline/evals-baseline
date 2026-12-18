import { ACTION_PAGE, COMMIT_PLACEHOLDER, README } from './doc-constants.mjs';
import { fencesOf, shellLines } from './transcript-steps.mjs';

const references = /(?<![\w.-])evals-baseline\/evals-baseline@|https:\/\/raw\.githubusercontent\.com\/evals-baseline\/evals-baseline\//g;

export function validPin(value) {
  return value === COMMIT_PLACEHOLDER || /^[0-9a-f]{40}$/.test(value);
}

function referencePin(text, match, action) {
  const tail = text.slice(match.index + match[0].length);
  if (!action) return /^([^/\n]+)\//.exec(tail)?.[1];
  if (tail.startsWith(COMMIT_PLACEHOLDER)) {
    const suffix = tail.slice(COMMIT_PLACEHOLDER.length);
    return /^[\s`'"),]|^$/.test(suffix) ? COMMIT_PLACEHOLDER : null;
  }
  return tail.split(/[\s`'"),]/, 1)[0];
}

export function pinConsistencyProblems(documents) {
  const errors = [];
  const pins = new Set();
  for (const [name, text] of Object.entries(documents)) {
    for (const match of text.matchAll(references)) {
      const action = match[0].endsWith('@');
      const pin = referencePin(text, match, action);
      if (validPin(pin)) pins.add(pin);
      else errors.push(`${name}: invalid ${action ? 'Action' : 'copy'} pin`);
    }
  }
  if (pins.size > 1) errors.push('the Action, single file and manifest must use the same commit');
  return errors;
}

function registryProblems(documents, { name, version }, required) {
  const expected = `${name}@${version}`;
  const problems = [];
  for (const [path, text] of Object.entries(documents)) {
    let found = false;
    let wrong = false;
    const commands = text.includes('\\\n') ? shellLines(text.split('\n')).join('\n') : text;
    for (const [, argumentsText] of commands.matchAll(/\bnpm[ \t]+(?:i|install|add)[ \t]+([^`\n;&|]+)/g)) {
      const operands = argumentsText.trim().split(/\s+/).filter(arg => !arg.startsWith('-'));
      const operand = operands[0]?.replace(/^(['"])(.+)\1$/, '$2');
      if (operands.length === 1 && /^\.\.?\/.+\.tgz$/.test(operand)) continue;
      if (operands.length === 1 && operand === expected) found = true;
      else wrong = true;
    }
    if (wrong || (required && path === README && !found)) problems.push(`${path}: registry installs must select ${expected}`);
  }
  return problems;
}

function releaseParagraphs(text, version) {
  const prose = text.split('\n');
  for (const { at, lines } of fencesOf(text)) prose.fill('', at - 2, at + lines.length);
  return prose.join('\n')
    .replace(/`([^`\n]+)`/g, (_, span) => span === version ? span : ' ')
    .replace(/^[ \t]*(?:[-+*]|\d+[.)])[ \t]+/gm, '\n\n')
    .split(/\n\s*\n/)
    .map(paragraph => paragraph.trim().replace(/\s+/g, ' '));
}

function releaseNotice(paragraph, version, template) {
  if (template) return paragraph.includes(`This is the **unreleased ${version}** checkout, not a registry release or a published Action pin.`);
  return /\b(?:npm|registry) (?:publication|release|availability)|\b(?:published|available|released) (?:on|from|to) npm\b/i.test(paragraph) &&
    paragraph.match(/\b\d+\.\d+\.\d+[\w+-]*(?:\.[\w+-]+)*/g)?.includes(version);
}

function contradictsState(paragraph, template) {
  if (template) {
    return paragraph.split(/(?<=[.!?]) /).some(sentence =>
      !/^(?:if|once|after|when)\b/i.test(sentence) &&
      /\b(?:is|now) (?:a published (?:Action )?pin|(?:published|available|released) (?:on|from|to) npm)\b/i.test(sentence));
  }
  return /\bunreleased\b|is a template|replace \*\*every\*\*/i.test(paragraph) ||
    /\b(?:pin|commit) (?:proves|guarantees) (?:npm|registry) publication/i.test(paragraph);
}

function pinInstructions(page, pin) {
  const reference = `\`evals-baseline/evals-baseline@${pin}\``;
  const paragraph = page.split(/\n\s*\n/).find(text => text.includes(reference)).replace(/\s+/g, ' ');
  if (pin === COMMIT_PLACEHOLDER) {
    return paragraph.includes(`This checkout describes **unreleased v2**. ${reference} is a template, not a published pin. ` +
      `Before use, replace **every** \`${pin}\` with the same reviewed v2 commit's full 40-character lowercase hexadecimal SHA`);
  }
  return !/\bnot (?:yet )?pinned\b/i.test(paragraph) &&
    /\b(?:pins|pinned|uses the same full 40-character lowercase hexadecimal SHA)\b/i.test(paragraph);
}

export function releaseProblems(documents, manifest) {
  const errors = pinConsistencyProblems(documents);
  const page = documents[ACTION_PAGE];
  const pin = page && /`evals-baseline\/evals-baseline@([^`\n]+)`/.exec(page)?.[1];
  const template = pin === COMMIT_PLACEHOLDER;
  const valid = validPin(pin);
  if (page && !valid) errors.push(`${ACTION_PAGE}: pinning`);
  if (valid) {
    for (const [path, text] of Object.entries(documents)) {
      const paragraphs = releaseParagraphs(text, manifest.version);
      if ((!template && text.includes(COMMIT_PLACEHOLDER)) ||
          paragraphs.some(paragraph => contradictsState(paragraph, template)) ||
          (path === README && !paragraphs.some(paragraph => releaseNotice(paragraph, manifest.version, template))) ||
          (path === ACTION_PAGE && !pinInstructions(text, pin))) {
        errors.push(`${path}: ${path === ACTION_PAGE ? 'pinning' : 'release'}`);
      }
    }
  }
  return [...errors, ...registryProblems(documents, manifest, valid && !template)];
}
