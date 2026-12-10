import type { JSX } from '@solidjs/web';
import { createCurrentGroup, CurrentGroupContext } from '#source/client/current-group.ts';
import { Router } from '#source/client/router.tsx';
import { Shell } from '#source/client/shell.tsx';

export function Application(): JSX.Element {
  return (
    <CurrentGroupContext value={createCurrentGroup()}>
      <Router>{(props) => <Shell>{props.children}</Shell>}</Router>
    </CurrentGroupContext>
  );
}
