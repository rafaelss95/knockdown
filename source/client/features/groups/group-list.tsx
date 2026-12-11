import type { ReactNode } from 'react';
import type { GroupsView } from '#source/contract/api.ts';
import { copy } from '#source/client/copy.ts';
import { useCurrentGroupId } from '#source/client/current-group.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { LinkCard, LinkCardList } from '#source/client/design-system/link-card.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { groupLotsPath } from '#source/client/paths.ts';

export function GroupList(props: GroupListProps): ReactNode {
  const currentId = useCurrentGroupId();
  return props.groups.length > 0 ? (
    <LinkCardList>
      {props.groups.map((group) => (
        <LinkCard
          actionText={copy.openGroup}
          badge={
            group.id === currentId ? (
              <Badge tone={BadgeTone.SUCCESS}>{copy.currentGroupTag}</Badge>
            ) : null
          }
          href={groupLotsPath(group.id)}
          icon={IconKind.USERS}
          isCurrent={group.id === currentId}
          key={group.id}
          label={group.name}
        />
      ))}
    </LinkCardList>
  ) : (
    <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
      {copy.emptyGroups}
    </Paragraph>
  );
}

type GroupListProps = {
  groups: GroupsView['groups'];
};
