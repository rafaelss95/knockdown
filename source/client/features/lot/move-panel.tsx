import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { LotPageView } from '#source/contract/api';
import { moveCard } from '#source/client/api/lots';
import { classificationTitle, copy, pipelineColumnLabel } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { ArrowRightIcon } from '#source/client/design-system/icon';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { FormError, formText } from '#source/client/forms';
import { pipelineColumns } from '#source/domain/pipeline';

const MoveFields = lazy(async () =>
  import('#source/client/features/lot/move-fields').then((module) => ({
    default: module.MoveFields,
  })),
);

export function MovePanel(props: MovePanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const current = props.view.opportunity.pipelineColumn;
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () => {
      const to = enumValue(pipelineColumns, formText(form, 'to'));
      if (to == null) {
        throw new FormError(['column']);
      }
      return moveCard(props.view.opportunity.id, { reason: formText(form, 'reason'), to });
    });
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.pipeline.stage}>
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {pipelineColumnLabel(current)}
      </Paragraph>
      <FormDialog
        doneText={copy.pipeline.lotMoved}
        isSaving={action.isSaving()}
        onSubmit={submit}
        problems={action.problems()}
        route="move"
        title={classificationTitle(1)}
        triggerIcon={ArrowRightIcon}
        triggerLabel={copy.pipeline.classify}
        triggerSize={ButtonSize.SMALL}
      >
        <MoveFields current={current} />
      </FormDialog>
    </Panel>
  );
}

type MovePanelProps = { readonly onView: (view: LotPageView) => void; readonly view: LotPageView };
