import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { NewLotRequest } from '#source/contract/api.ts';
import { createLot } from '#source/client/api/groups.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { copy, propertyKindLabel, saleTypeLabel } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { FormError, formText, optionalCents, submittedForm } from '#source/client/forms.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Button } from '#source/client/parts/button.tsx';
import { SelectField, TextAreaField, TextField, TextKind } from '#source/client/parts/fields.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { lotPath } from '#source/client/paths.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { PropertyKind } from '#source/domain/lot.ts';

const STATE_CODE_LENGTH = 2;
const kindOptions = Object.values(PropertyKind).map((kind) => ({
  label: propertyKindLabel(kind),
  value: kind,
}));
const saleTypeOptions = Object.values(SaleType).map((saleType) => ({
  label: saleTypeLabel(saleType),
  value: saleType,
}));

export function NewLotScreen(): ReactNode {
  const params = useParams();
  const navigate = useNavigate();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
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
      <PageHeader title={copy.addOpportunity} />
      <form className="panel form-page" onSubmit={submit}>
        <TextField isRequired label={copy.address} name="address" />
        <div className="field-row">
          <TextField label={copy.district} name="district" />
          <TextField label={copy.city} name="city" />
          <TextField isRequired label={copy.state} name="state" />
        </div>
        <div className="field-row">
          <SelectField
            defaultValue={PropertyKind.APARTMENT}
            label={copy.kind}
            name="kind"
            options={kindOptions}
          />
          <SelectField
            defaultValue={saleTypeOptions[0]?.value}
            label={copy.saleType}
            name="saleType"
            options={saleTypeOptions}
          />
        </div>
        <div className="field-row">
          <TextField kind={TextKind.DECIMAL} label={copy.price} name="price" />
          <TextField kind={TextKind.DECIMAL} label={copy.appraisal} name="appraisal" />
        </div>
        <TextField kind={TextKind.URL} label={copy.link} name="link" />
        <TextAreaField label={copy.description} name="description" />
        <ProblemList problems={problems} />
        <div className="dialog-actions">
          <Button isBusy={isSaving} isDisabled={isSaving} isSubmit>
            {copy.save}
          </Button>
        </div>
      </form>
    </>
  );
}

function newLotFrom(form: FormData): NewLotRequest {
  const state = formText(form, 'state').toUpperCase();
  if (state.length !== STATE_CODE_LENGTH) {
    throw new FormError(['state']);
  }
  return {
    address: formText(form, 'address'),
    appraisalValueInCents: optionalCents(form, 'appraisal'),
    city: formText(form, 'city'),
    description: formText(form, 'description'),
    district: formText(form, 'district'),
    kind: enumValue(Object.values(PropertyKind), formText(form, 'kind')),
    link: formText(form, 'link'),
    priceInCents: optionalCents(form, 'price'),
    saleType: enumValue(Object.values(SaleType), formText(form, 'saleType')),
    state,
  };
}
