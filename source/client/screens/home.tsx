import type { JSX } from "@solidjs/web";
import { useNavigate } from "@solidjs/router";
import { createEffect, createMemo } from "solid-js";
import { loadGroups } from "#source/client/api/groups.ts";
import { groupLotsPath, groupsPath } from "#source/client/paths.ts";

export function HomeScreen(): JSX.Element {
  const navigate = useNavigate();
  const view = createMemo(async () => loadGroups());
  createEffect(
    () => view().groups[0]?.id ?? null,
    (groupId) => {
      navigate(groupId == null ? groupsPath() : groupLotsPath(groupId), { replace: true });
    },
  );
  return null;
}
