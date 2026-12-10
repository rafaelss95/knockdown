import type { JSX } from '@solidjs/web';
import { useNavigate, useParams } from '@solidjs/router';
import { createSignal, For } from 'solid-js';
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

export function NewLotScreen(): JSX.Element {
  const params = useParams();
  const navigate = useNavigate();
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const [isSaving, setSaving] = createSignal(false);
  usePageTitle(() => copy.addOpportunity);
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    setSaving(true);
    try {
      const created = await createLot(params['groupId'] ?? '', newLotFrom(form));
      navigate(lotPath(created.opportunity.id));
    } catch (error) {
      setProblems(problemsOf(error));
      setSaving(false);
    }
  };
  return (
    <>
      <h1>{copy.addOpportunity}</h1>
      <form class="panel form" onSubmit={submit}>
        <label for="lot-address">{copy.address}</label>
        <input id="lot-address" name="address" required type="text" />
        <label for="lot-district">{copy.district}</label>
        <input id="lot-district" name="district" type="text" />
        <label for="lot-city">{copy.city}</label>
        <input id="lot-city" name="city" type="text" />
        <label for="lot-state">{copy.state}</label>
        <input id="lot-state" maxlength="2" name="state" required type="text" />
        <label for="lot-kind">{copy.kind}</label>
        <select id="lot-kind" name="kind">
          <For each={Object.values(PropertyKind)}>
            {(kind) => <option value={kind}>{propertyKindLabel(kind)}</option>}
          </For>
        </select>
        <label for="lot-sale-type">{copy.saleType}</label>
        <select id="lot-sale-type" name="saleType">
          <For each={Object.values(SaleType)}>
            {(saleType) => <option value={saleType}>{saleTypeLabel(saleType)}</option>}
          </For>
        </select>
        <label for="lot-price">{copy.price}</label>
        <input id="lot-price" inputmode="decimal" name="price" type="text" />
        <label for="lot-appraisal">{copy.appraisal}</label>
        <input id="lot-appraisal" inputmode="decimal" name="appraisal" type="text" />
        <label for="lot-link">{copy.link}</label>
        <input id="lot-link" name="link" type="url" />
        <label for="lot-description">{copy.description}</label>
        <textarea id="lot-description" name="description" />
        <ProblemList problems={problems()} />
        <button class="button" disabled={isSaving()} type="submit">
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
