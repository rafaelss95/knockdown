import type { ReactNode } from 'react';
import type { ButtonTone } from '#source/client/design-system/button.tsx';
import type { IconKind } from '#source/client/design-system/icon.tsx';
import type { AssumptionsRequest, SettingsView } from '#source/contract/api.ts';
import { saveAssumptions, settlePipeline } from '#source/client/api/groups.ts';
import { copy, defaultPlaceholder } from '#source/client/copy.ts';
import { ButtonSize } from '#source/client/design-system/button.tsx';
import { DecimalField } from '#source/client/design-system/fields/decimal-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { basisPointsToField } from '#source/client/format.ts';
import { optionalBasisPoints } from '#source/client/forms.ts';
import { defaultAssumptions } from '#source/contract/shared.ts';

const TARGET_FIELD = 'targetReturnInBasisPoints';

export function TargetForm(props: TargetFormProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const submit = async (form: FormData): Promise<boolean> => {
    const request: AssumptionsRequest = {
      ...props.assumptions,
      targetReturnInBasisPoints: optionalBasisPoints(form, TARGET_FIELD),
    };
    const isSaved = await action.run(async () => saveAssumptions(props.groupId, request));
    if (isSaved) {
      await settlePipeline(props.groupId);
    }
    return isSaved;
  };
  const suggested = defaultAssumptions().targetReturnInBasisPoints;
  return (
    <FormDialog
      description={copy.pausedRule}
      doneText={copy.targetSaved}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      submitLabel={copy.save}
      title={copy.groupTarget}
      triggerIcon={props.triggerIcon}
      triggerLabel={props.triggerLabel ?? copy.groupTarget}
      triggerSize={ButtonSize.SMALL}
      triggerTone={props.triggerTone}
    >
      <DecimalField
        defaultValue={basisPointsToField(props.assumptions.targetReturnInBasisPoints)}
        label={copy.targetReturn}
        name={TARGET_FIELD}
        placeholder={
          suggested == null ? undefined : defaultPlaceholder(basisPointsToField(suggested))
        }
      />
    </FormDialog>
  );
}

type TargetFormProps = {
  assumptions: AssumptionsRequest;
  groupId: string;
  onView: (view: SettingsView) => void;
  triggerIcon?: IconKind | undefined;
  triggerLabel?: string | undefined;
  triggerTone?: ButtonTone | undefined;
};
