import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router';
import { groupLotsPath } from '#source/client/paths';
import { emptyListFilter, listQuery, LotStanding } from '#source/contract/list-query';

export function ArchivedRedirect(): ReactNode {
  const { groupId = '' } = useParams();
  const filter = { ...emptyListFilter(), standings: [LotStanding.ARCHIVED] };
  return <Navigate replace to={groupLotsPath(groupId, listQuery(filter, 1))} />;
}
