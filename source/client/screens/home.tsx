import type { JSX } from '@solidjs/web';
import { useNavigate } from '@solidjs/router';
import { createEffect, createMemo, Show } from 'solid-js';
import { loadGroups } from '#source/client/api/groups.ts';
import { groupLotsPath, groupsPath } from '#source/client/paths.ts';

export function HomeScreen(): JSX.Element {
  const view = createMemo(async () => loadGroups());
  const firstPath = createMemo(() => {
    const groupId = view().groups[0]?.id ?? null;
    return groupId == null ? groupsPath() : groupLotsPath(groupId);
  });
  return <Show when={firstPath()}>{(path) => <Redirect path={path()} />}</Show>;
}

function Redirect(props: RedirectProps): JSX.Element {
  const navigate = useNavigate();
  createEffect(
    () => props.path,
    (path) => {
      navigate(path, { replace: true });
    },
  );
  return null;
}

type RedirectProps = {
  path: string;
};
