import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { moveCard } from '#source/client/api/lots';
import { pipelineColumnLabel, copy } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { ArrowRightIcon } from '#source/client/design-system/icon';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextField } from '#source/client/design-system/text-field';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { FormError, formText } from '#source/client/forms';
import { pipelineColumns } from '#source/domain/pipeline';

const columnOptions = pipelineColumns().map((column) => ({
  label: pipelineColumnLabel(column),
  value: column,
}));

export function MovePanel(props: MovePanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const current = props.view.opportunity.pipelineColumn;
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () => {
      const to = enumValue(pipelineColumns(), formText(form, 'to'));
      if (to == null) {
        throw new FormError(['column']);
      }
      return moveCard(props.view.opportunity.id, { reason: formText(form, 'reason'), to });
    });
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.move}>
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {pipelineColumnLabel(current)}
      </Paragraph>
      <FormDialog
        doneText={copy.lotMoved}
        isSaving={action.isSaving()}
        onSubmit={submit}
        problems={action.problems()}
        route="move"
        submitLabel={copy.move}
        title={copy.move}
        triggerIcon={ArrowRightIcon}
        triggerLabel={copy.move}
        triggerSize={ButtonSize.SMALL}
      >
        <SelectField
          defaultValue={current}
          label={copy.pipeline}
          name="to"
          options={columnOptions}
        />
        <TextField label={copy.reason} name="reason" />
      </FormDialog>
    </Panel>
  );
}

type MovePanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
