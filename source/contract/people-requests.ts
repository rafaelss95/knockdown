import { object } from 'valibot';
import type {
  AccountDeletionRequest,
  DisplayNameRequest,
  ListingReadingRequest,
  ListSearchRequest,
  MemberRequest,
  NewGroupRequest,
  RoleRequest,
  SearchRequest,
} from '#source/contract/api';
import type { RequestReader } from '#source/contract/request-fields';
import { groupNameForm, memberForm } from '#source/contract/forms';
import { listFilterFrom, listQuery } from '#source/contract/list-query';
import {
  BODY_PROBLEM,
  enumField,
  listField,
  optionalNumberField,
  requestReader,
  textField,
} from '#source/contract/request-fields';
import { SaleType } from '#source/domain/diligence';
import { NumberKind, TextKind } from '#source/domain/field-limits';
import { GroupRole, GroupSettingsProblem } from '#source/domain/group';
import { PropertyKind } from '#source/domain/lot';

const FIRST_PAGE_NUMBER = 1;
export const parseAccountDeletionRequest: RequestReader<AccountDeletionRequest> = requestReader(
  object({ keptName: textField(TextKind.LINE) }),
  (fields) => fields,
);

export const parseDisplayNameRequest: RequestReader<DisplayNameRequest> = requestReader(
  object({ displayName: textField(TextKind.NAME, 'display-name') }),
  (fields) => fields,
);

export const parseListingReadingRequest: RequestReader<ListingReadingRequest> = requestReader(
  object({ link: textField(TextKind.LINK), text: textField(TextKind.PAGE) }),
  (fields) => fields,
);

export const parseListSearchRequest: RequestReader<ListSearchRequest> = requestReader(
  object({ name: textField(TextKind.NAME), query: textField(TextKind.LINK) }),
  (fields) => ({
    name: fields.name,
    query: listQuery(
      listFilterFrom(new URLSearchParams(fields.query)),
      FIRST_PAGE_NUMBER,
    ).toString(),
  }),
);

export const parseMemberRequest: RequestReader<MemberRequest> = requestReader(
  memberForm,
  (fields) => fields,
);

export const parseNewGroupRequest: RequestReader<NewGroupRequest> = requestReader(
  groupNameForm,
  (fields) => fields,
);

export const parseRoleRequest: RequestReader<RoleRequest> = requestReader(
  object({ role: enumField(GroupRole, GroupSettingsProblem.ROLE) }),
  (fields) => fields,
);

export const parseSearchRequest: RequestReader<SearchRequest> = requestReader(
  object({
    cities: listField(textField(TextKind.LINE)),
    kinds: listField(enumField(PropertyKind, BODY_PROBLEM)),
    maximumPriceInCents: optionalNumberField(NumberKind.AMOUNT),
    minimumDiscountInBasisPoints: optionalNumberField(NumberKind.PERCENTAGE),
    saleTypes: listField(enumField(SaleType, BODY_PROBLEM)),
    states: listField(textField(TextKind.STATE)),
  }),
  (fields) => ({
    ...fields,
    cities: fields.cities.filter((city) => city.length > 0),
    states: fields.states.flatMap((state) => (state.length === 0 ? [] : [state.toUpperCase()])),
  }),
);
