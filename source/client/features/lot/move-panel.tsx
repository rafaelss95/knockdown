import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { LotPageView } from '#source/contract/api';
import { moveCard } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { ArrowRightIcon } from '#source/client/design-system/icon';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { FormError, formText } from '#source/client/forms';
import { funnelColumnLabel } from '#source/client/texts/group-labels';
import { moveLotsTitle } from '#source/client/texts/selection-texts';
import { WindowName } from '#source/contract/app-addresses';
import { funnelColumns } from '#source/domain/funnel';

const MoveFields = lazy(async () => {
  const { MoveFields: shown } = await import('#source/client/features/lot/move-fields');
  return { default: shown };
});

export function MovePanel(props: MovePanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const current = props.view.opportunity.funnelColumn;
  const submit = (form: FormData): Promise<boolean> =>
    action.run(() => {
      const to = enumValue(funnelColumns, formText(form, 'to'));
      if (to == null) {
        return Promise.reject(new FormError(['column']));
      }
      return moveCard(props.view.opportunity.id, { reason: formText(form, 'reason'), to });
    });
  return (
    <Panel look={PanelLook.PLAIN} title={copy.funnel.stage}>
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {funnelColumnLabel(current)}
      </Paragraph>
      <FormDialog
        doneText={copy.funnel.lotMoved}
        isSaving={action.isSaving()}
        onSubmit={submit}
        problems={action.problems()}
        route={WindowName.MOVE}
        title={moveLotsTitle(1)}
        triggerIcon={ArrowRightIcon}
        triggerLabel={moveLotsTitle(1)}
        triggerSize={ButtonSize.SMALL}
      >
        <MoveFields current={current} />
      </FormDialog>
    </Panel>
  );
}

type MovePanelProps = { onView: (view: LotPageView) => void; view: LotPageView };
