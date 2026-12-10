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
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { lotPath } from '#source/client/paths.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { PropertyKind } from '#source/domain/lot.ts';

const STATE_CODE_LENGTH = 2;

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
      <h1>{copy.addOpportunity}</h1>
      <form className="panel form" onSubmit={submit}>
        <label htmlFor="lot-address">{copy.address}</label>
        <input id="lot-address" name="address" required type="text" />
        <label htmlFor="lot-district">{copy.district}</label>
        <input id="lot-district" name="district" type="text" />
        <label htmlFor="lot-city">{copy.city}</label>
        <input id="lot-city" name="city" type="text" />
        <label htmlFor="lot-state">{copy.state}</label>
        <input id="lot-state" maxLength={2} name="state" required type="text" />
        <label htmlFor="lot-kind">{copy.kind}</label>
        <select id="lot-kind" name="kind">
          {Object.values(PropertyKind).map((kind) => (
            <option key={kind} value={kind}>
              {propertyKindLabel(kind)}
            </option>
          ))}
        </select>
        <label htmlFor="lot-sale-type">{copy.saleType}</label>
        <select id="lot-sale-type" name="saleType">
          {Object.values(SaleType).map((saleType) => (
            <option key={saleType} value={saleType}>
              {saleTypeLabel(saleType)}
            </option>
          ))}
        </select>
        <label htmlFor="lot-price">{copy.price}</label>
        <input id="lot-price" inputMode="decimal" name="price" type="text" />
        <label htmlFor="lot-appraisal">{copy.appraisal}</label>
        <input id="lot-appraisal" inputMode="decimal" name="appraisal" type="text" />
        <label htmlFor="lot-link">{copy.link}</label>
        <input id="lot-link" name="link" type="url" />
        <label htmlFor="lot-description">{copy.description}</label>
        <textarea id="lot-description" name="description" />
        <ProblemList problems={problems} />
        <button className="button" disabled={isSaving} type="submit">
          {copy.save}
        </button>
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
