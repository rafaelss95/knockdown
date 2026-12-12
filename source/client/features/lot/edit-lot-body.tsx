import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { NewLotFields } from '#source/client/features/common/new-lot-fields';

export function EditLotBody(props: EditLotBodyProps): ReactNode {
  return (
    <NewLotFields
      groupId={props.view.opportunity.groupId}
      lock={props.view.lock}
      saved={props.view.opportunity.lot}
    />
  );
}

type EditLotBodyProps = { readonly view: LotPageView };
