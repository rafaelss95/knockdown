import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router';
import { dialogSearch } from '#source/client/dialog-routing';
import { EDIT_LOT_ROUTE } from '#source/client/features/lot/edit-lot-dialog';
import { lotPath } from '#source/client/paths';

export function EditLotRedirect(): ReactNode {
  const params = useParams();
  return (
    <Navigate
      replace
      to={`${lotPath(params['opportunityId'] ?? '')}${dialogSearch(EDIT_LOT_ROUTE)}`}
    />
  );
}
