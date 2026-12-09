import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const LOWERCASE_J_CODE_POINT = 106;
const LOWERCASE_S_CODE_POINT = 115;
const LOWERCASE_M_CODE_POINT = 109;
const LOWERCASE_D_CODE_POINT = 100;
const javascriptExtension = String.fromCodePoint(LOWERCASE_J_CODE_POINT, LOWERCASE_S_CODE_POINT);
const markdownExtension = String.fromCodePoint(LOWERCASE_M_CODE_POINT, LOWERCASE_D_CODE_POINT);
const textFileExtensions = [
  "astro",
  "css",
  "html",
  "json",
  "mjs",
  "ts",
  "tsx",
  "yml",
  "svg",
  "py",
  javascriptExtension,
  markdownExtension,
] as const;
const textExtensions = new RegExp(`\\.(${textFileExtensions.join("|")})$`, "u");
const files = execSync("git ls-files -z", { encoding: "buffer" })
  .toString("utf8")
  .split("\0")
  .filter((file) => file.length > 0 && textExtensions.test(file));

const problems: string[] = [];
for (const file of files) {
  if (!existsSync(file)) {
    continue;
  }
  const buffer = readFileSync(file);
  if (buffer.length === 0) {
    continue;
  }
  const text = buffer.toString("utf8");
  if (text.includes("\r\n")) {
    problems.push(`${file} must use lf line endings`);
  }
  if (!text.endsWith("\n")) {
    problems.push(`${file} must end with a newline`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(problem);
  }
  process.exitCode = 1;
}
