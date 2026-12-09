import type { JSX } from "@solidjs/web";
import { useNavigate } from "@solidjs/router";
import { groupsPath } from "#source/client/paths.ts";

export function HomeScreen(): JSX.Element {
  const navigate = useNavigate();
  navigate(groupsPath(), { replace: true });
  return null;
}
