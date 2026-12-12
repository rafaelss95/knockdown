import type { ReactNode } from 'react';
import type { GroupsView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { useCurrentGroupId } from '#source/client/current-group';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import { UsersIcon } from '#source/client/design-system/icon';
import { LinkCard, LinkCardList } from '#source/client/design-system/link-card';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { groupLotsPath } from '#source/client/paths';

export function GroupList(props: GroupListProps): ReactNode {
  const currentId = useCurrentGroupId();
  return props.groups.length > 0 ? (
    <LinkCardList>
      {props.groups.map((group) => (
        <LinkCard
          actionText={copy.group.open}
          badge={
            group.id === currentId ? (
              <Badge tone={BadgeTone.SUCCESS}>{copy.group.currentTag}</Badge>
            ) : null
          }
          href={groupLotsPath(group.id)}
          icon={UsersIcon}
          isCurrent={group.id === currentId}
          key={group.id}
          label={group.name}
        />
      ))}
    </LinkCardList>
  ) : (
    <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
      {copy.group.empty}
    </Paragraph>
  );
}

type GroupListProps = { readonly groups: GroupsView['groups'] };
