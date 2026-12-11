import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { editingSinceText } from '#source/client/copy';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { NewLotFields } from '#source/client/features/common/new-lot-fields';
import { formatShortMoment } from '#source/client/format';

export function EditLotBody(props: EditLotBodyProps): ReactNode {
  return (
    <>
      <NewLotFields groupId={props.opportunity.groupId} saved={props.opportunity.lot} />
      <Paragraph size={TextSize.SMALL} tone={TextTone.FAINT}>
        {editingSinceText(formatShortMoment(props.opportunity.updatedAt))}
      </Paragraph>
    </>
  );
}

type EditLotBodyProps = {
  opportunity: LotPageView['opportunity'];
};
