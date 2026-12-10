import type { JSX } from "@solidjs/web";
import { Router } from "#source/client/router.tsx";
import { Shell } from "#source/client/shell.tsx";

export function Application(): JSX.Element {
  return <Router>{(props) => <Shell>{props.children}</Shell>}</Router>;
}
