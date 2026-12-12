import { extname, sep } from 'node:path';

const CLIENT_FOLDER = `${sep}source${sep}client${sep}`;
const COMPONENT_EXTENSION = '.tsx';
const buttonStartPattern = /<Button\b/gu;
const depthChanges = new Map([
  ['{', 1],
  ['}', -1],
]);
const submitPattern = /\bisSubmit\b/u;
const disabledPattern = /\bdisabledReason\b/u;
const submitSwitchPattern = /\bisSubmitDisabled\b/u;

export function submitButtonProblems(filePath: string, text: string): readonly string[] {
  if (extname(filePath) !== COMPONENT_EXTENSION || !filePath.includes(CLIENT_FOLDER)) {
    return [];
  }
  const problems: string[] = [];
  if (submitSwitchPattern.test(text)) {
    problems.push(
      `${filePath} offers a way to disable a save button: keep it pressable and show the problems`,
    );
  }
  for (const match of text.matchAll(buttonStartPattern)) {
    const tag = openingTag(text, match.index);
    if (submitPattern.test(tag) && disabledPattern.test(tag)) {
      problems.push(
        `${filePath} disables a submit button: keep it pressable, show the problems, and use isBusy while saving`,
      );
    }
  }
  return problems;
}

function openingTag(text: string, start: number): string {
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    const character = text.charAt(index);
    depth += depthChanges.get(character) ?? 0;
    if (character === '>' && depth === 0) {
      return text.slice(start, index + 1);
    }
  }
  return text.slice(start);
}
