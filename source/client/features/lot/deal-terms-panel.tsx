import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import { saveDealTerms } from '#source/client/api/lots.ts';
import { copy, purchaseStructureLabel } from '#source/client/copy.ts';
import { ButtonSize } from '#source/client/design-system/button.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextAreaField } from '#source/client/design-system/fields/text-area-field.tsx';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formText } from '#source/client/forms.ts';
import { PurchaseStructure } from '#source/domain/group.ts';
import { DealAssumption } from '#source/domain/review.ts';

const structureOptions = [
  { label: '-', value: '' },
  ...Object.values(PurchaseStructure).map((structure) => ({
    label: purchaseStructureLabel(structure),
    value: structure,
  })),
];

export function DealTermsPanel(props: DealTermsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const { opportunity } = props.view;
  const isReviewed: boolean = props.view.analysis.reviews.some((entry) =>
    entry.review.subjects.includes(DealAssumption.PURCHASE_STRUCTURE),
  );
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () =>
      saveDealTerms(opportunity.id, {
        exitRule: formText(form, 'exitRule'),
        purchaseStructure: enumValue(
          Object.values(PurchaseStructure),
          formText(form, 'purchaseStructure'),
        ),
      }),
    );
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.dealTerms}>
      <FigureList
        figures={[
          {
            label: copy.purchaseStructure,
            value:
              opportunity.purchaseStructure == null
                ? '-'
                : purchaseStructureLabel(opportunity.purchaseStructure),
          },
          {
            label: copy.exitRule,
            value: opportunity.exitRule.length === 0 ? '-' : opportunity.exitRule,
          },
        ]}
      />
      <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
        {isReviewed ? copy.reviewedByLawyer : copy.purchaseStructurePending}
      </Paragraph>
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={submit}
        problems={action.problems()}
        submitLabel={copy.save}
        title={copy.editDealTerms}
        triggerIcon={IconKind.PEN}
        triggerLabel={copy.editDealTerms}
        triggerSize={ButtonSize.SMALL}
      >
        <SelectField
          defaultValue={opportunity.purchaseStructure ?? ''}
          label={copy.purchaseStructure}
          name="purchaseStructure"
          options={structureOptions}
        />
        <TextAreaField defaultValue={opportunity.exitRule} label={copy.exitRule} name="exitRule" />
      </FormDialog>
    </Panel>
  );
}

type DealTermsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
