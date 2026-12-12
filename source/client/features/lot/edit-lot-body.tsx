import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { NewLotFields } from '#source/client/features/common/new-lot-fields';

export function EditLotBody(props: EditLotBodyProps): ReactNode {
  return <NewLotFields groupId={props.opportunity.groupId} saved={props.opportunity.lot} />;
}

type EditLotBodyProps = {
  opportunity: LotPageView['opportunity'];
};
