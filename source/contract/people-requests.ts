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

const searchedCity = textField(TextKind.LINE);
export const parseAccountDeletionRequest: RequestReader<AccountDeletionRequest> = fieldsReader(
  object({ keptName: searchedCity }),
);
export const parseDisplayNameRequest: RequestReader<DisplayNameRequest> = fieldsReader(
  object({ displayName: textField(TextKind.NAME, 'display-name') }),
);
export const parseListingReadingRequest: RequestReader<ListingReadingRequest> = fieldsReader(
  object({ link: textField(TextKind.LINK), text: textField(TextKind.PAGE) }),
);
export const parseListSearchRequest: RequestReader<ListSearchRequest> = requestReader(
  object({ name: textField(TextKind.NAME), query: textField(TextKind.LINK) }),
  (fields) => {
    const filter = listFilterFrom(new URLSearchParams(fields.query));
    return { name: fields.name, query: String(listQuery(filter)) };
  },
);
export const parseMemberRequest: RequestReader<MemberRequest> = fieldsReader(memberForm);
export const parseNewGroupRequest: RequestReader<NewGroupRequest> = fieldsReader(groupNameForm);
export const parseRoleRequest: RequestReader<RoleRequest> = fieldsReader(
  object({ role: enumField(GroupRole, GroupSettingsProblem.ROLE) }),
);
const searchedKind = enumField(PropertyKind, BODY_PROBLEM);
const searchedSaleType = enumField(SaleType, BODY_PROBLEM);
const searchedState = textField(TextKind.STATE);
export const parseSearchRequest: RequestReader<SearchRequest> = requestReader(
  object({
    cities: listField(searchedCity),
    kinds: listField(searchedKind),
    maximumPriceInCents: optionalNumberField(NumberKind.AMOUNT),
    minimumDiscountInBasisPoints: optionalNumberField(NumberKind.PERCENTAGE),
    saleTypes: listField(searchedSaleType),
    states: listField(searchedState),
  }),
  (fields) => ({
    ...fields,
    cities: fields.cities.filter((city) => city.length > 0),
    states: fields.states.flatMap((state) => (state.length === 0 ? [] : [state.toUpperCase()])),
  }),
);
