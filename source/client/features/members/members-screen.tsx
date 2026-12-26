import type { ReactNode } from 'react';
import { useLocation, useParams } from 'react-router';
import type { SettingsPartProps } from '#source/client/features/members/members-panel';
import type { SettingsView } from '#source/contract/api';
import { loadSettings } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { Callout } from '#source/client/design-system/callout';
import { AlertIcon } from '#source/client/design-system/icon';
import { PageHeader } from '#source/client/design-system/page-header';
import { SplitLayout } from '#source/client/design-system/split-layout';
import { Tone } from '#source/client/design-system/tone';
import { LoadedScreen } from '#source/client/features/common/loaded';
import { askedAdminAction } from '#source/client/features/members/admin-action';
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
import { adminLinkText, groupSummaryText } from '#source/client/texts/group-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { GroupRole } from '#source/domain/group';

export function MembersScreen(): ReactNode {
  const params = useParams();
  const groupId = params.groupId ?? '';
  const loaded = useLoadedView(() => loadSettings(groupId), groupId);
  const handleView = loaded.show;
  usePageTitle(screenCopy.member.listTitle);
  return (
    <LoadedScreen loaded={loaded}>
      {(view) => <MembersContent groupId={groupId} onView={handleView} view={view} />}
    </LoadedScreen>
  );
}

function adminNameOf(view: SettingsView): string {
  const admins = view.details.members.filter((member) => member.role === GroupRole.ADMIN);
  return admins.map((admin) => admin.displayName).join(', ');
}

function MembersContent(props: SettingsPartProps): ReactNode {
  const { groupId, onView, view } = props;
  const location = useLocation();
  const asked = askedAdminAction(location.search);
  return (
    <>
      <PageHeader
        actions={
          <>
            {view.isAdmin ? <EditGroupForm groupId={groupId} onView={onView} view={view} /> : null}
            {view.isAdmin ? <InviteForm groupId={groupId} onView={onView} view={view} /> : null}
          </>
        }
        breadcrumb={{
          current: view.details.group.name,
          steps: [{ href: groupsPath(), label: copy.group.title }],
        }}
        subtitle={groupSummaryText(view.details.members.length, adminNameOf(view))}
        title={view.details.group.name}
      />
      {asked != null && !view.isAdmin ? (
        <Callout icon={AlertIcon} title={screenCopy.member.adminLinkTitle} tone={Tone.WARNING}>
          {adminLinkText(adminNameOf(view))}
        </Callout>
      ) : null}
      <SplitLayout
        main={
          <>
            <MembersPanel groupId={groupId} onView={onView} view={view} />
            <InvitationsPanel groupId={groupId} onView={onView} view={view} />
            <DecisionsPanel view={view} />
            <PilotPanel view={view} />
          </>
        }
        side={<AssumptionsPanel groupId={groupId} onView={onView} view={view} />}
        sideLabel={screenCopy.assumption.title}
      />
    </>
  );
}
