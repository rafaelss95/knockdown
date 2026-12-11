import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms';
import { createLot } from '#source/client/api/groups';
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { PageForm } from '#source/client/design-system/page-form';
import { PageHeader } from '#source/client/design-system/page-header';
import { ProblemList } from '#source/client/design-system/problem-list';
import { useNotify } from '#source/client/design-system/toast';
import { NewLotFields } from '#source/client/features/common/new-lot-fields';
import { linkEntryProblems, newLotFrom } from '#source/client/features/common/new-lot-request';
import { submittedForm } from '#source/client/forms';
import { usePageTitle } from '#source/client/page-title';
import { lotPath } from '#source/client/paths';

export function NewLotScreen(): ReactNode {
  const params = useParams();
  const navigate = useNavigate();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const notify = useNotify();
  const [isSaving, setIsSaving] = useState(false);
  const [isLinkEntry, setIsLinkEntry] = useState(true);
  usePageTitle(copy.addOpportunity);
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    if (isLinkEntry) {
      setProblems(linkEntryProblems(form));
      return;
    }
    setIsSaving(true);
    try {
      const created = await createLot(params['groupId'] ?? '', newLotFrom(form));
      notify(copy.opportunityAdded);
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
          <Button isBusy={isSaving} isSubmit>
            {copy.save}
          </Button>
        }
        onSubmit={submit}
      >
        <NewLotFields groupId={params['groupId'] ?? ''} onLinkEntryChange={setIsLinkEntry} />
        <ProblemList problems={problems} />
      </PageForm>
    </>
  );
}
