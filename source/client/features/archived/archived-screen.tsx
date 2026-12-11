import type { ReactNode } from 'react';
import { useState } from 'react';
import { useParams } from 'react-router';
import type { ArchivedLotsView } from '#source/contract/api';
import type { ArchivedLot } from '#source/contract/shared';
import { loadArchivedLots, restoreLot } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { archivedLineText, copy, lotNumberText } from '#source/client/copy';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { EmptyState, EmptyTone } from '#source/client/design-system/empty-state';
import { ListIcon } from '#source/client/design-system/icon';
import {
  Alignment,
  Direction,
  Justification,
  SmallScreenLayout,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { PageHeader } from '#source/client/design-system/page-header';
import { ProblemList } from '#source/client/design-system/problem-list';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { TextLink } from '#source/client/design-system/text-link';
import { Text, TextSize, TextTone } from '#source/client/design-system/typography';
import { Loaded } from '#source/client/features/common/loaded';
import { formatLocalDay } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { lotHeadline } from '#source/client/lot-facts-text';
import { usePageTitle } from '#source/client/page-title';
import { lotPath } from '#source/client/paths';

const SKELETON_ROW_COUNT = 3;
const SKELETON_COLUMN_COUNT = 2;

export function ArchivedScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(async () => loadArchivedLots(groupId), groupId);
  usePageTitle(copy.archivedLots);
  return (
    <Loaded
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          variant={SkeletonVariant.TABLE}
        />
      }
      loaded={loaded}
    >
      {(view) => <ArchivedContent view={view} />}
    </Loaded>
  );
}

function ArchivedContent(props: ArchivedContentProps): ReactNode {
  const [lots, setLots] = useState(props.view.lots);
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const restore = async (opportunityId: string): Promise<void> => {
    setBusyId(opportunityId);
    try {
      const view = await restoreLot(opportunityId);
      setLots(view.lots);
      setProblems([]);
    } catch (error) {
      setProblems(problemsOf(error));
    } finally {
      setBusyId(null);
    }
  };
  return (
    <>
      <PageHeader subtitle={copy.archivedLotsNote} title={copy.archivedLots} />
      <ProblemList problems={problems} />
      {lots.length === 0 ? (
        <EmptyState
          icon={ListIcon}
          text={copy.emptyArchivedLots}
          title={copy.archivedLots}
          tone={EmptyTone.QUIET}
        />
      ) : (
        <List look={ListLook.BOXED}>
          {lots.map((archived) => (
            <ListItem key={archived.id}>
              <ArchivedRow
                archived={archived}
                isBusy={busyId === archived.id}
                onRestore={() => void restore(archived.id)}
              />
            </ListItem>
          ))}
        </List>
      )}
    </>
  );
}

function ArchivedRow(props: ArchivedRowProps): ReactNode {
  const { archived } = props;
  const parts = [lotNumberText(archived.lot.sourceIdentifier), lotHeadline(archived.lot)];
  if (archived.lot.neighborhood.length > 0) {
    parts.push(archived.lot.neighborhood);
  }
  return (
    <Stack
      align={Alignment.CENTER}
      direction={Direction.ROW}
      gap={Space.MEDIUM}
      justify={Justification.BETWEEN}
      smallScreenLayout={SmallScreenLayout.COLUMN}
    >
      <Stack gap={Space.XXSMALL}>
        <TextLink href={lotPath(archived.id)} size={TextSize.MEDIUM}>
          {parts.join(' · ')}
        </TextLink>
        <Text size={TextSize.SMALL} tone={TextTone.FAINT}>
          {archivedLineText(formatLocalDay(archived.archivedAt), archived.archivedByName)}
        </Text>
      </Stack>
      <Button
        isBusy={props.isBusy}
        onClick={() => props.onRestore()}
        size={ButtonSize.SMALL}
        tone={ButtonTone.SECONDARY}
      >
        {copy.restore}
      </Button>
    </Stack>
  );
}

type ArchivedContentProps = {
  view: ArchivedLotsView;
};

type ArchivedRowProps = {
  archived: ArchivedLot;
  isBusy: boolean;
  onRestore: () => void;
};
