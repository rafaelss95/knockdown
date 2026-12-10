import { createSignal } from "solid-js";

const STORAGE_KEY = "current-group";
const [groupId, setGroupId] = createSignal<string | null>(null);

export function currentGroupId(): string | null {
  return groupId();
}

export function chooseCurrentGroup(id: string | null): void {
  setGroupId(id);
  writeStoredGroupId(id);
}

export function storedGroupId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredGroupId(id: string | null): boolean {
  try {
    if (id == null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, id);
    }
    return true;
  } catch {
    return false;
  }
}
