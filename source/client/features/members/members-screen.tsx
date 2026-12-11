import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { SettingsView } from '#source/contract/api.ts';
import { loadSettings } from '#source/client/api/groups.ts';
import { copy, groupSummaryText } from '#source/client/copy.ts';
import { PageHeader } from '#source/client/design-system/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton.tsx';
import { SplitLayout } from '#source/client/design-system/split-layout.tsx';
import { Loaded } from '#source/client/features/common/loaded.tsx';
import { AssumptionsPanel } from '#source/client/features/members/assumptions-panel.tsx';
import {
  EditGroupForm,
  InvitationsPanel,
  InviteForm,
  MembersPanel,
} from '#source/client/features/members/members-panel.tsx';
import { PilotPanel } from '#source/client/features/members/pilot-panel.tsx';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { groupsPath } from '#source/client/paths.ts';
import { GroupRole } from '#source/domain/group.ts';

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
            actions={
              <>
                {view.isAdmin ? (
                  <EditGroupForm groupId={groupId} onView={handleView} view={view} />
                ) : null}
                {view.isAdmin ? (
                  <InviteForm groupId={groupId} onView={handleView} view={view} />
                ) : null}
              </>
            }
            breadcrumb={{
              current: view.details.group.name,
              steps: [{ href: groupsPath(), label: copy.myGroups }],
            }}
            subtitle={groupSummaryText(view.details.members.length, adminNameOf(view))}
            title={view.details.group.name}
          />
          <SplitLayout
            main={
              <>
                <MembersPanel groupId={groupId} onView={handleView} view={view} />
                <InvitationsPanel groupId={groupId} onView={handleView} view={view} />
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

function adminNameOf(view: SettingsView): string {
  const admins = view.details.members.filter((member) => member.role === GroupRole.ADMIN);
  return admins.map((admin) => admin.displayName).join(', ');
}
