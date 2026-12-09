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
for (const name of ["list-import", "ruler"]) {
  writeFileSync(
    join(output, "client", `${name}.js`),
    transpileClient(readFileSync(join(root, "source", "client", `${name}.ts`), "utf8")),
  );
}
