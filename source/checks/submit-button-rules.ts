import { CLIENT_FOLDER, isTsxFile } from '#source/checks/file-kinds';

const BUTTON_START_PATTERN = /<Button\b/gu;
const depthChanges = new Map([
  ['{', 1],
  ['}', -1],
]);
const SUBMIT_PATTERN = /\bisSubmit\b/u;
const DISABLED_PATTERN = /\bdisabledReason\b/u;
const SUBMIT_SWITCH_PATTERN = /\bisSubmitDisabled\b/u;

export function submitButtonProblems(filePath: string, text: string): ReadonlyArray<string> {
  if (!isTsxFile(filePath) || !filePath.includes(CLIENT_FOLDER)) {
    return [];
  }
  const problems: string[] = [];
  if (SUBMIT_SWITCH_PATTERN.test(text)) {
    problems.push(
      `${filePath} offers a way to disable a save button: keep it pressable and show the problems`,
    );
  }
  for (const match of text.matchAll(BUTTON_START_PATTERN)) {
    const tag = openingTag(text, match.index);
    if (SUBMIT_PATTERN.test(tag) && DISABLED_PATTERN.test(tag)) {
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
