import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router';
import { lotPath } from '#source/client/paths';
import { windowSearch } from '#source/client/window-routing';
import { WindowName } from '#source/contract/app-addresses';

export function EditLotRedirect(): ReactNode {
  const params = useParams();
  return (
    <Navigate
      replace
      to={`${lotPath(params.opportunityId ?? '')}${windowSearch(WindowName.EDIT_LOT)}`}
    />
  );
}
