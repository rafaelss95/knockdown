import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router';
import { dialogSearch } from '#source/client/dialog-routing';
import { lotPath } from '#source/client/paths';
import { DialogName } from '#source/contract/app-addresses';

export function EditLotRedirect(): ReactNode {
  const params = useParams();
  return (
    <Navigate
      replace
      to={`${lotPath(params.opportunityId ?? '')}${dialogSearch(DialogName.EDIT_LOT)}`}
    />
  );
}
