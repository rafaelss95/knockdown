import type { ReactNode } from 'react';
import type { ButtonTone } from '#source/client/design-system/button';
import type { IconComponent } from '#source/client/design-system/icon';
import type { AssumptionsRequest, SettingsView } from '#source/contract/api';
import { saveAssumptions, settlePipeline } from '#source/client/api/groups';
import { copy, defaultPlaceholder } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PercentField } from '#source/client/design-system/percent-field';
import { useViewAction } from '#source/client/features/common/view-action';
import { basisPointsToField } from '#source/client/format';
import { optionalBasisPoints } from '#source/client/forms';
import { defaultAssumptions } from '#source/contract/shared';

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
      route="group-target"
      submitLabel={copy.save}
      title={copy.groupTarget}
      triggerIcon={props.triggerIcon}
      triggerLabel={props.triggerLabel ?? copy.groupTarget}
      triggerSize={ButtonSize.SMALL}
      triggerTone={props.triggerTone}
    >
      <PercentField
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
  triggerIcon?: IconComponent | undefined;
  triggerLabel?: string | undefined;
  triggerTone?: ButtonTone | undefined;
};
