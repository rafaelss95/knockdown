import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import { moveCard } from '#source/client/api/lots.ts';
import { pipelineColumnLabel, copy } from '#source/client/copy.ts';
import { ButtonSize } from '#source/client/design-system/button.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { FormError, formText } from '#source/client/forms.ts';
import { pipelineColumns } from '#source/domain/pipeline.ts';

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
        isSaving={action.isSaving()}
        onSubmit={submit}
        problems={action.problems()}
        submitLabel={copy.move}
        title={copy.move}
        triggerIcon={IconKind.ARROW_RIGHT}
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
