import type { ReactNode } from 'react';
import type { GroupsView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { useCurrentGroupId } from '#source/client/current-group';
import { Badge } from '#source/client/design-system/badge';
import { UsersIcon } from '#source/client/design-system/icon';
import { LinkCard, LinkCardList } from '#source/client/design-system/link-card';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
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
              <Badge tone={Tone.SUCCESS}>{copy.group.currentTag}</Badge>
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
    <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
      {copy.group.empty}
    </Paragraph>
  );
}

type GroupListProps = { groups: GroupsView['groups'] };
