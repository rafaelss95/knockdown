import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { LotPageView } from '#source/contract/api.ts';
import { editLot, loadLot } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy, editingSinceText, editLotTitle, lotNumberText } from '#source/client/copy.ts';
import { Button, ButtonLink, ButtonTone } from '#source/client/design-system/button.tsx';
import { PageForm } from '#source/client/design-system/page-form.tsx';
import { PageHeader } from '#source/client/design-system/page-header.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { Loaded } from '#source/client/features/common/loaded.tsx';
import { NewLotFields, newLotFrom } from '#source/client/features/common/new-lot-form.tsx';
import { formatShortMoment } from '#source/client/format.ts';
import { submittedForm } from '#source/client/forms.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { lotPath } from '#source/client/paths.ts';

const SKELETON_ROW_COUNT = 6;
const SKELETON_COLUMN_COUNT = 2;

export function EditLotScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params['opportunityId'] ?? '';
  const loaded = useLoadedView(async () => loadLot(opportunityId), opportunityId);
  usePageTitle(copy.editLot);
  return (
    <Loaded
      fallback={
        <ScreenSkeleton
          columnCount={SKELETON_COLUMN_COUNT}
          rowCount={SKELETON_ROW_COUNT}
          variant={SkeletonVariant.FORM}
        />
      }
      loaded={loaded}
    >
      {(view) => <EditLotContent view={view} />}
    </Loaded>
  );
}

function EditLotContent(props: EditLotContentProps): ReactNode {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const { opportunity } = props.view;
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    setIsSaving(true);
    try {
      await editLot(opportunity.id, newLotFrom(form));
      void navigate(lotPath(opportunity.id));
    } catch (error) {
      setProblems(problemsOf(error));
      setIsSaving(false);
    }
  };
  return (
    <>
      <PageHeader
        breadcrumb={{
          current: copy.editLot,
          steps: [
            {
              href: lotPath(opportunity.id),
              label: lotNumberText(opportunity.lot.sourceIdentifier),
            },
          ],
        }}
        subtitle={copy.editLotNote}
        title={editLotTitle(opportunity.lot.sourceIdentifier)}
      />
      <PageForm
        actions={
          <>
            <ButtonLink href={lotPath(opportunity.id)} tone={ButtonTone.SECONDARY}>
              {copy.cancel}
            </ButtonLink>
            <Button isBusy={isSaving} isDisabled={isSaving} isSubmit>
              {copy.saveChanges}
            </Button>
          </>
        }
        onSubmit={submit}
      >
        <NewLotFields
          groupId={opportunity.groupId}
          onReadyChange={keepReady}
          saved={opportunity.lot}
        />
        <ProblemList problems={problems} />
        <Paragraph size={TextSize.SMALL} tone={TextTone.FAINT}>
          {editingSinceText(formatShortMoment(opportunity.updatedAt))}
        </Paragraph>
      </PageForm>
    </>
  );
}

function keepReady(): null {
  return null;
}

type EditLotContentProps = {
  view: LotPageView;
};
