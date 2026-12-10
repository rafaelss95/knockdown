import type { JSX } from "@solidjs/web";
import { useNavigate } from "@solidjs/router";
import { createEffect, createMemo, Show } from "solid-js";
import { loadGroups } from "#source/client/api/groups.ts";
import { chooseCurrentGroup, currentGroupId, storedGroupId } from "#source/client/current-group.ts";
import { groupsPath, lotsPath, onboardingPath } from "#source/client/paths.ts";

export function HomeScreen(): JSX.Element {
  const view = createMemo(async () => loadGroups());
  const destination = createMemo(() => {
    const groups = view().groups;
    if (groups.length === 0) {
      return { groupId: null, path: onboardingPath() };
    }
    const id = currentGroupId() ?? storedGroupId();
    const chosen = groups.find((group) => group.id === id) ?? groups[0] ?? null;
    if (chosen == null) {
      return { groupId: null, path: groupsPath() };
    }
    return { groupId: chosen.id, path: lotsPath() };
  });
  return (
    <Show when={destination()}>
      {(value) => <Redirect groupId={value().groupId} path={value().path} />}
    </Show>
  );
}

function Redirect(props: RedirectProps): JSX.Element {
  const navigate = useNavigate();
  createEffect(
    () => ({ groupId: props.groupId, path: props.path }),
    (destination) => {
      if (destination.groupId != null) {
        chooseCurrentGroup(destination.groupId);
      }
      navigate(destination.path, { replace: true });
    },
  );
  return null;
}

type RedirectProps = {
  groupId: string | null;
  path: string;
};
