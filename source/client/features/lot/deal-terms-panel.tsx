import type { ReactNode } from 'react';
import { lazy } from 'react';
import type { LotPageView } from '#source/contract/api';
import { saveDealTerms } from '#source/client/api/lots';
import { ButtonSize } from '#source/client/design-system/button';
import { FigureList } from '#source/client/design-system/figure-list';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { PenIcon } from '#source/client/design-system/icon';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { formText } from '#source/client/forms';
import { purchaseStructureLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { DialogName } from '#source/contract/app-addresses';
import { PurchaseStructure } from '#source/domain/group';
import { DealAssumption } from '#source/domain/review';

const DealTermsFields = lazy(async () => {
  const { DealTermsFields: shown } = await import('#source/client/features/lot/deal-terms-fields');
  return { default: shown };
});

export function DealTermsPanel(props: DealTermsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const { opportunity } = props.view;
  const isReviewed: boolean = props.view.analysis.reviews.some((entry) =>
    entry.review.subjects.includes(DealAssumption.PURCHASE_STRUCTURE),
  );
  const submit = (form: FormData): Promise<boolean> =>
    action.run(() =>
      saveDealTerms(opportunity.id, {
        exitRule: formText(form, 'exitRule'),
        purchaseStructure: enumValue(
          Object.values(PurchaseStructure),
          formText(form, 'purchaseStructure'),
        ),
      }),
    );
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.deal.terms}>
      <DealTermsFigures opportunity={opportunity} />
      <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
        {isReviewed ? screenCopy.review.reviewedByLawyer : screenCopy.deal.purchaseStructurePending}
      </Paragraph>
      <FormDialog
        doneText={screenCopy.deal.termsSaved}
        isSaving={action.isSaving()}
        onSubmit={submit}
        problems={action.problems()}
        route={DialogName.DEAL_TERMS}
        title={screenCopy.deal.editTerms}
        triggerIcon={PenIcon}
        triggerLabel={screenCopy.deal.editTerms}
        triggerSize={ButtonSize.SMALL}
      >
        <DealTermsFields
          exitRule={opportunity.exitRule}
          purchaseStructure={opportunity.purchaseStructure}
        />
      </FormDialog>
    </Panel>
  );
}

function DealTermsFigures({ opportunity }: DealTermsFiguresProps): ReactNode {
  return (
    <FigureList
      figures={[
        {
          label: screenCopy.deal.purchaseStructure,
          value:
            opportunity.purchaseStructure == null
              ? '-'
              : purchaseStructureLabel(opportunity.purchaseStructure),
        },
        {
          label: screenCopy.deal.exitRule,
          value: opportunity.exitRule.length === 0 ? '-' : opportunity.exitRule,
        },
      ]}
    />
  );
}

type DealTermsFiguresProps = { opportunity: LotPageView['opportunity'] };

type DealTermsPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };
