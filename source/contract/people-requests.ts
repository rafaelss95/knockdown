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
  fieldsReader,
  listField,
  optionalNumberField,
  requestReader,
  textField,
} from '#source/contract/request-fields';
import { SaleType } from '#source/domain/diligence';
import { NumberKind, TextKind } from '#source/domain/field-limits';
import { GroupRole, GroupSettingsProblem } from '#source/domain/group';
import { PropertyKind } from '#source/domain/lot';

export const parseAccountDeletionRequest: RequestReader<AccountDeletionRequest> = fieldsReader(
  object({ keptName: textField(TextKind.LINE) }),
);

export const parseDisplayNameRequest: RequestReader<DisplayNameRequest> = fieldsReader(
  object({ displayName: textField(TextKind.NAME, 'display-name') }),
);

export const parseListingReadingRequest: RequestReader<ListingReadingRequest> = fieldsReader(
  object({ link: textField(TextKind.LINK), text: textField(TextKind.PAGE) }),
);

export const parseListSearchRequest: RequestReader<ListSearchRequest> = requestReader(
  object({ name: textField(TextKind.NAME), query: textField(TextKind.LINK) }),
  (fields) => ({
    name: fields.name,
    query: listQuery(listFilterFrom(new URLSearchParams(fields.query))).toString(),
  }),
);

export const parseMemberRequest: RequestReader<MemberRequest> = fieldsReader(memberForm);
export const parseNewGroupRequest: RequestReader<NewGroupRequest> = fieldsReader(groupNameForm);
export const parseRoleRequest: RequestReader<RoleRequest> = fieldsReader(
  object({ role: enumField(GroupRole, GroupSettingsProblem.ROLE) }),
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
