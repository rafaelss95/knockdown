import type { ReactNode } from 'react';
import { copy } from '#source/client/copy';
import { PercentField } from '#source/client/design-system/percent-field';
import { basisPointsToField } from '#source/client/format';
import { defaultPlaceholder } from '#source/client/texts/sentences';

const TARGET_FIELD = 'targetReturnInBasisPoints';

export function TargetFields(props: TargetFieldsProps): ReactNode {
  return (
    <PercentField
      defaultValue={basisPointsToField(props.targetReturnInBasisPoints)}
      label={copy.verdict.targetReturn}
      name={TARGET_FIELD}
      placeholder={
        props.suggested == null
          ? undefined
          : defaultPlaceholder(basisPointsToField(props.suggested))
      }
    />
  );
}

type TargetFieldsProps = { suggested: number | null; targetReturnInBasisPoints: number | null };
