import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import { moveCard } from '#source/client/api/lots.ts';
import { boardColumnLabel, copy } from '#source/client/copy.ts';
import { ButtonSize } from '#source/client/design-system/button.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { FormError, formText } from '#source/client/forms.ts';
import { boardColumns } from '#source/domain/board.ts';

const columnOptions = boardColumns().map((column) => ({
  label: boardColumnLabel(column),
  value: column,
}));

export function MovePanel(props: MovePanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const current = props.view.opportunity.boardColumn;
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () => {
      const to = enumValue(boardColumns(), formText(form, 'to'));
      if (to == null) {
        throw new FormError(['column']);
      }
      return moveCard(props.view.opportunity.id, { reason: formText(form, 'reason'), to });
    });
  return (
    <section aria-labelledby="move-title" className="panel">
      <h2 id="move-title">{copy.move}</h2>
      <p className="panel-note">{boardColumnLabel(current)}</p>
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
        <SelectField defaultValue={current} label={copy.board} name="to" options={columnOptions} />
        <TextField label={copy.reason} name="reason" />
      </FormDialog>
    </section>
  );
}

type MovePanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
