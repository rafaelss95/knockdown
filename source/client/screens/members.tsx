import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { loadSettings } from '#source/client/api/groups.ts';
import { copy, memberCountText } from '#source/client/copy.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { AssumptionsPanel } from '#source/client/parts/assumptions-panel.tsx';
import { Breadcrumb } from '#source/client/parts/breadcrumb.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { InviteForm, MembersPanel } from '#source/client/parts/members-panel.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { PilotPanel } from '#source/client/parts/pilot-panel.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { SplitLayout } from '#source/client/parts/split-layout.tsx';
import { groupsPath } from '#source/client/paths.ts';

export function MembersScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(async () => loadSettings(groupId), groupId);
  const handleView = loaded.show;
  usePageTitle(copy.members);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={2} rowCount={6} variant={SkeletonVariant.FORM} />}
      loaded={loaded}
    >
      {(view) => (
        <>
          <PageHeader
            actions={<InviteForm groupId={groupId} onView={handleView} view={view} />}
            breadcrumb={
              <Breadcrumb
                current={view.details.group.name}
                parentLabel={copy.myGroups}
                parentPath={groupsPath()}
              />
            }
            subtitle={memberCountText(view.details.members.length)}
            title={view.details.group.name}
          />
          <SplitLayout
            main={
              <>
                <MembersPanel members={view.details.members} />
                <PilotPanel view={view} />
              </>
            }
            side={<AssumptionsPanel groupId={groupId} onView={handleView} view={view} />}
            sideLabel={copy.assumptions}
          />
        </>
      )}
    </Loaded>
  );
}
