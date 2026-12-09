import "#source/client/main.css";
import { render } from "@solidjs/web";
import { Application } from "#source/client/application.tsx";
import { showTheme, storedTheme } from "#source/client/theme.ts";

showTheme(storedTheme());
render(() => <Application />, document.body);
