import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expandCustomMedia, transpileClient } from "#source/checks/build-assets.ts";

const root = process.cwd();
const output = join(root, "dist");
mkdirSync(join(output, "styles"), { recursive: true });
mkdirSync(join(output, "client"), { recursive: true });
writeFileSync(
  join(output, "styles", "main.css"),
  expandCustomMedia(readFileSync(join(root, "source", "client", "main.css"), "utf8")),
);
writeFileSync(
  join(output, "client", "ruler.js"),
  transpileClient(readFileSync(join(root, "source", "client", "ruler.ts"), "utf8")),
);
