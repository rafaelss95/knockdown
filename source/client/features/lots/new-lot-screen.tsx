import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import { createLot } from '#source/client/api/groups.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy } from '#source/client/copy.ts';
import { Button } from '#source/client/design-system/button.tsx';
import { PageForm } from '#source/client/design-system/page-form.tsx';
import { PageHeader } from '#source/client/design-system/page-header.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { NewLotFields, newLotFrom } from '#source/client/features/common/new-lot-form.tsx';
import { submittedForm } from '#source/client/forms.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { lotPath } from '#source/client/paths.ts';

export function NewLotScreen(): ReactNode {
  const params = useParams();
  const navigate = useNavigate();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isReady, setIsReady] = useState(false);
  usePageTitle(copy.addOpportunity);
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    setIsSaving(true);
    try {
      const created = await createLot(params['groupId'] ?? '', newLotFrom(form));
      navigate(lotPath(created.opportunity.id));
    } catch (error) {
      setProblems(problemsOf(error));
      setIsSaving(false);
    }
  };
  return (
    <>
      <PageHeader subtitle={copy.addOpportunityHelp} title={copy.addOpportunity} />
      <PageForm
        actions={
          <Button isBusy={isSaving} isDisabled={isSaving || !isReady} isSubmit>
            {copy.save}
          </Button>
        }
        onSubmit={submit}
      >
        <NewLotFields groupId={params['groupId'] ?? ''} onReadyChange={setIsReady} />
        <ProblemList problems={problems} />
      </PageForm>
    </>
  );
}
