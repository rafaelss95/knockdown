import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { ButtonLook } from '#source/client/design-system/button';
import type { IconComponent } from '#source/client/design-system/icon';
import type { AssumptionsRequest, SettingsView } from '#source/contract/api';
import { saveAssumptions, settleFunnel } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { ButtonSize } from '#source/client/design-system/button';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { useViewAction } from '#source/client/features/common/view-action';
import { optionalBasisPoints } from '#source/client/forms';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DialogName } from '#source/contract/app-addresses';

const TargetFields = lazy(async () => {
  const { TargetFields: shown } = await import('#source/client/features/common/target-fields');
  return { default: shown };
});
const TARGET_FIELD = 'targetReturnInBasisPoints';

export function TargetForm(props: TargetFormProps): ReactNode {
  const action = useViewAction<SettingsView>(props.onView);
  const submit = async (form: FormData): Promise<boolean> => {
    const request: AssumptionsRequest = {
      ...props.assumptions,
      targetReturnInBasisPoints: optionalBasisPoints(form, TARGET_FIELD),
    };
    const isSaved = await action.run(() => saveAssumptions(props.groupId, request));
    if (isSaved) {
      await settleFunnel(props.groupId);
    }
    return isSaved;
  };
  return (
    <FormDialog
      description={copy.funnel.pausedRule}
      doneText={screenCopy.verdict.targetSaved}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      route={DialogName.GROUP_TARGET}
      title={copy.group.target}
      triggerIcon={props.triggerIcon}
      triggerLabel={props.triggerLabel ?? copy.group.target}
      triggerLook={props.triggerLook}
      triggerSize={ButtonSize.SMALL}
    >
      <TargetFields targetReturnInBasisPoints={props.assumptions.targetReturnInBasisPoints} />
    </FormDialog>
  );
}

type TargetFormProps = {
  assumptions: AssumptionsRequest;
  groupId: string;
  onView: (view: SettingsView) => void;
  triggerIcon?: IconComponent | undefined;
  triggerLabel?: string | undefined;
  triggerLook?: ButtonLook | undefined;
};
