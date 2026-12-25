import type { ReactNode } from 'react';
import { PercentField } from '#source/client/design-system/percent-field';
import { basisPointsToField } from '#source/client/format';
import { screenCopy } from '#source/client/texts/screen-copy';
import { defaultPlaceholder } from '#source/client/texts/sentences';
import { defaultAssumptions } from '#source/contract/shared';

const TARGET_FIELD = 'targetReturnInBasisPoints';

export function TargetFields(props: TargetFieldsProps): ReactNode {
  return (
    <PercentField
      defaultValue={basisPointsToField(props.targetReturnInBasisPoints)}
      label={screenCopy.verdict.targetReturn}
      name={TARGET_FIELD}
      placeholder={defaultPlaceholder(
        basisPointsToField(defaultAssumptions().targetReturnInBasisPoints),
      )}
    />
  );
}

type TargetFieldsProps = { targetReturnInBasisPoints: number | null };
