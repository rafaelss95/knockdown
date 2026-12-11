import type { ReactNode } from 'react';
import { useLocation, useParams } from 'react-router';
import type { SettingsView } from '#source/contract/api';
import { loadSettings } from '#source/client/api/groups';
import { adminLinkText, copy, groupSummaryText } from '#source/client/copy';
import { Callout, CalloutTone } from '#source/client/design-system/callout';
import { IconKind } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { SplitLayout } from '#source/client/design-system/split-layout';
import { Loaded } from '#source/client/features/common/loaded';
import { AdminAction, askedAdminAction } from '#source/client/features/members/admin-action';
import { AssumptionsPanel } from '#source/client/features/members/assumptions-panel';
import { DecisionsPanel } from '#source/client/features/members/decisions-panel';
import {
  EditGroupForm,
  InvitationsPanel,
  InviteForm,
  MembersPanel,
} from '#source/client/features/members/members-panel';
import { PilotPanel } from '#source/client/features/members/pilot-panel';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { groupsPath } from '#source/client/paths';
import { GroupRole } from '#source/domain/group';

export function MembersScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const location = useLocation();
  const asked = askedAdminAction(location.search);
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
                  <EditGroupForm
                    groupId={groupId}
                    isAsked={asked === AdminAction.EDIT}
                    onView={handleView}
                    view={view}
                  />
                ) : null}
                {view.isAdmin ? (
                  <InviteForm
                    groupId={groupId}
                    isAsked={asked === AdminAction.INVITE}
                    onView={handleView}
                    view={view}
                  />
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
          {asked != null && !view.isAdmin ? (
            <Callout icon={IconKind.ALERT} title={copy.adminLinkTitle} tone={CalloutTone.WARNING}>
              {adminLinkText(adminNameOf(view))}
            </Callout>
          ) : null}
          <SplitLayout
            main={
              <>
                <MembersPanel groupId={groupId} onView={handleView} view={view} />
                <InvitationsPanel groupId={groupId} onView={handleView} view={view} />
                <DecisionsPanel view={view} />
                <PilotPanel view={view} />
              </>
            }
            side={
              <AssumptionsPanel
                groupId={groupId}
                isAsked={asked === AdminAction.ASSUMPTIONS}
                onView={handleView}
                view={view}
              />
            }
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
