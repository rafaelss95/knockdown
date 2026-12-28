import { accessEmailListSchema } from '#source/application/access-emails';
import { simulatedGroupSchema } from '#source/application/group-simulation';
import { importHistorySchema } from '#source/application/import-history';
import { acceptedInvitationSchema } from '#source/application/invitations';
import { listingReadingSchema } from '#source/application/listing-readings';
import { selectionResultSchema } from '#source/application/lot-archive';
import { notificationListSchema } from '#source/application/notifications';
import { lotViewSchema } from '#source/application/scenario-editing';
import {
  accountDeletionViewSchema,
  bidsViewSchema,
  citiesViewSchema,
  createdGroupSchema,
  createdLotSchema,
  dossierViewSchema,
  funnelViewSchema,
  groupLotsViewSchema,
  groupsViewSchema,
  importPartViewSchema,
  importResultViewSchema,
  invitationsViewSchema,
  keptImportFileViewSchema,
  listSearchesViewSchema,
  neighborhoodsViewSchema,
  personViewSchema,
  postalAddressViewSchema,
  settingsViewSchema,
  settleViewSchema,
  simulationViewSchema,
} from '#source/contract/api';

export const answerSchemas = {
  acceptedInvitationSchema,
  accessEmailListSchema,
  accountDeletionViewSchema,
  bidsViewSchema,
  citiesViewSchema,
  createdGroupSchema,
  createdLotSchema,
  dossierViewSchema,
  funnelViewSchema,
  groupLotsViewSchema,
  groupsViewSchema,
  importHistorySchema,
  importPartViewSchema,
  importResultViewSchema,
  invitationsViewSchema,
  keptImportFileViewSchema,
  listSearchesViewSchema,
  listingReadingSchema,
  lotViewSchema,
  neighborhoodsViewSchema,
  notificationListSchema,
  personViewSchema,
  postalAddressViewSchema,
  selectionResultSchema,
  settingsViewSchema,
  settleViewSchema,
  simulatedGroupSchema,
  simulationViewSchema,
};

export type AnswerSchemas = typeof answerSchemas;
