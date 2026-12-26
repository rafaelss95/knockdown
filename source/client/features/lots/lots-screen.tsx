import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useLocation, useParams } from 'react-router';
import type { GroupLotsView } from '#source/contract/api';
import { loadGroupLots } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { ButtonLink, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { EmptyState } from '#source/client/design-system/empty-state';
import { FileUpIcon, PenIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import {
  ListView,
  useListView,
  useSmallScreen,
} from '#source/client/design-system/view-preference';
import { ViewToggle } from '#source/client/design-system/view-toggle';
import { openDialogRoutes, pageSearch, useAcceptedParameters } from '#source/client/dialog-routing';
import { ListScreen } from '#source/client/features/common/list-screen';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { NewLotForm } from '#source/client/features/common/new-lot-form';
import { useShapeRecording } from '#source/client/features/common/shape-recording';
import { TargetForm } from '#source/client/features/common/target-form';
import { LotsBoard } from '#source/client/features/lots/lots-board';
import { formatPercent } from '#source/client/format';
import { useLoadedView } from '#source/client/loaded-view';
import { useNavigate } from '#source/client/navigate';
import { usePageTitle } from '#source/client/page-title';
import { importPath } from '#source/client/paths';
import { groupTargetChipText } from '#source/client/texts/group-texts';
import { lotsSummaryText } from '#source/client/texts/sentences';
import { DIALOG_PARAMETER } from '#source/contract/app-addresses';
import { ListQueryName, listQuery } from '#source/contract/list-query';

const listQueryNames = Object.values(ListQueryName);

export function GroupLotsScreen(): ReactNode {
  const params = useParams();
  const location = useLocation();
  const groupId = params.groupId ?? '';
  const shownParameters = new URLSearchParams(pageSearch(location.search));
  const loaded = useLoadedView(
    () => loadGroupLots(groupId, shownParameters),
    `${groupId}${pageSearch(location.search)}`,
  );
  const handleChanged = loaded.reload;
  const handleRefresh = loaded.refresh;
  const navigate = useNavigate();
  usePageTitle(copy.lot.title);
  useAcceptedParameters(listQueryNames);
  const canonicalView = loaded.view;
  useEffect(() => {
    if (canonicalView == null) {
      return;
    }
    const canonical = listQuery(canonicalView.list.filter, canonicalView.list.page.pageNumber);
    if (isSameQuery(canonical, new URLSearchParams(pageSearch(location.search)))) {
      return;
    }
    for (const route of openDialogRoutes(location.search)) {
      canonical.append(DIALOG_PARAMETER, route);
    }
    const search = canonical.toString();
    navigate(
      { pathname: location.pathname, search: search.length === 0 ? '' : `?${search}` },
      { replace: true },
    );
  }, [canonicalView, location.pathname, location.search, navigate]);
  const stale = loaded.lastView?.group.id === groupId ? loaded.lastView : null;
  const shown = loaded.view ?? stale;
  useShapeRecording(loaded.error == null ? shown : null);
  if (shown != null && loaded.error == null) {
    return (
      <LotsContent
        groupId={groupId}
        isRefreshing={loaded.view == null || loaded.isRefreshing}
        onChanged={handleChanged}
        onRefresh={handleRefresh}
        view={shown}
      />
    );
  }
  return <LoadedScreen loaded={loaded}>{() => null}</LoadedScreen>;
}

function isSameQuery(one: URLSearchParams, other: URLSearchParams): boolean {
  return sortedQuery(one) === sortedQuery(other);
}

function sortedQuery(query: URLSearchParams): string {
  return [...query.entries()]
    .map(([name, value]) => `${name}=${value}`)
    .toSorted()
    .join('&');
}

function LotsContent(props: LotsContentProps): ReactNode {
  const { chooseView, listView } = useListView(ListScreen.LOTS);
  const isSmallScreen = useSmallScreen();
  const { archivedCount, digest, group, isAdmin, list } = props.view;
  const { totalCount } = list;
  const hasLots = totalCount > 0 || archivedCount > 0;
  return (
    <>
      <PageHeader
        actions={
          <>
            {isSmallScreen ? null : <ViewToggle onChoose={chooseView} view={listView} />}
            {totalCount === 0 ? null : (
              <NewLotForm groupId={props.groupId} triggerSize={ButtonSize.SMALL} />
            )}
            {isAdmin ? (
              <TargetButton
                assumptions={group.assumptions}
                groupId={props.groupId}
                onChanged={props.onChanged}
              />
            ) : null}
          </>
        }
        subtitle={lotsSummaryText(
          totalCount,
          digest.worthwhileCount,
          digest.belowTargetCount,
          digest.auctions.length,
        )}
        title={copy.lot.title}
      />
      {hasLots ? (
        <LotsBoard
          groupId={props.groupId}
          isRefreshing={props.isRefreshing}
          onRefresh={props.onRefresh}
          shownView={isSmallScreen ? ListView.CARDS : listView}
          view={props.view}
        />
      ) : (
        <EmptyState icon={FileUpIcon} text={copy.lot.empty} title={group.name}>
          <ButtonLink href={importPath(props.groupId)}>{copy.import.title}</ButtonLink>
          <NewLotForm groupId={props.groupId} />
        </EmptyState>
      )}
    </>
  );
}

function TargetButton({ assumptions, groupId, onChanged }: TargetButtonProps): ReactNode {
  const { targetReturnInBasisPoints } = assumptions;
  const isPaused = targetReturnInBasisPoints == null;
  return (
    <TargetForm
      assumptions={assumptions}
      groupId={groupId}
      onView={() => {
        onChanged();
      }}
      triggerIcon={isPaused ? undefined : PenIcon}
      triggerLabel={
        isPaused ? undefined : groupTargetChipText(formatPercent(targetReturnInBasisPoints))
      }
      triggerLook={isPaused ? undefined : ButtonLook.SECONDARY}
    />
  );
}

type LotsContentProps = {
  groupId: string;
  isRefreshing: boolean;
  onChanged: () => void;
  onRefresh: () => void;
  view: GroupLotsView;
};

type TargetButtonProps = {
  assumptions: GroupLotsView['group']['assumptions'];
  groupId: string;
  onChanged: () => void;
};
