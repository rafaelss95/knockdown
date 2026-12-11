import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms';
import type { LotPageView } from '#source/contract/api';
import { editLot, loadLot } from '#source/client/api/lots';
import { problemsOf } from '#source/client/api/transport';
import { copy, editingSinceText, editLotTitle, lotNumberText } from '#source/client/copy';
import { Button, ButtonLink, ButtonTone } from '#source/client/design-system/button';
import { PageForm } from '#source/client/design-system/page-form';
import { PageHeader } from '#source/client/design-system/page-header';
import { ProblemList } from '#source/client/design-system/problem-list';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { Loaded } from '#source/client/features/common/loaded';
import { NewLotFields, newLotFrom } from '#source/client/features/common/new-lot-form';
import { formatShortMoment } from '#source/client/format';
import { submittedForm } from '#source/client/forms';
import { useLoadedView } from '#source/client/loaded-view';
import { usePageTitle } from '#source/client/page-title';
import { lotPath } from '#source/client/paths';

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
            <Button isBusy={isSaving} isSubmit>
              {copy.saveChanges}
            </Button>
          </>
        }
        onSubmit={submit}
      >
        <NewLotFields groupId={opportunity.groupId} saved={opportunity.lot} />
        <ProblemList problems={problems} />
        <Paragraph size={TextSize.SMALL} tone={TextTone.FAINT}>
          {editingSinceText(formatShortMoment(opportunity.updatedAt))}
        </Paragraph>
      </PageForm>
    </>
  );
}

type EditLotContentProps = {
  view: LotPageView;
};
