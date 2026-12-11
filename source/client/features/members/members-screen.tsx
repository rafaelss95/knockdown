import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { loadSettings } from '#source/client/api/groups.ts';
import { copy, memberCountText } from '#source/client/copy.ts';
import { Breadcrumb } from '#source/client/design-system/breadcrumb.tsx';
import { PageHeader } from '#source/client/design-system/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton.tsx';
import { SplitLayout } from '#source/client/design-system/split-layout.tsx';
import { Loaded } from '#source/client/features/common/loaded.tsx';
import { AssumptionsPanel } from '#source/client/features/members/assumptions-panel.tsx';
import { InviteForm, MembersPanel } from '#source/client/features/members/members-panel.tsx';
import { PilotPanel } from '#source/client/features/members/pilot-panel.tsx';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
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
