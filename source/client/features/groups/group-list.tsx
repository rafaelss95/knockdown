import type { ReactNode } from 'react';
import type { GroupsView } from '#source/contract/api.ts';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroupId } from '#source/client/current-group.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
import { Text, TextTone } from '#source/client/design-system/text.tsx';
import { groupLotsPath } from '#source/client/paths.ts';

export function GroupList(props: GroupListProps): ReactNode {
  const currentId = useCurrentGroupId();
  return props.groups.length > 0 ? (
    <ul className="group-list">
      {props.groups.map((group) => (
        <li key={group.id}>
          <a
            className="group-link"
            data-current={group.id === currentId ? 'true' : undefined}
            href={groupLotsPath(group.id)}
          >
            <Icon kind={IconKind.USERS} />
            <span className="group-name">{group.name}</span>
            {group.id === currentId ? (
              <Badge tone={BadgeTone.PROFIT}>{copy.currentGroupTag}</Badge>
            ) : null}
            <span className="group-open">
              {copy.openGroup}
              <Icon kind={IconKind.CHEVRON_RIGHT} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  ) : (
    <Text tone={TextTone.EMPTY}>{copy.emptyGroups}</Text>
  );
}

type GroupListProps = {
  groups: GroupsView['groups'];
};
