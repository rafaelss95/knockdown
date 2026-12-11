import type { Database } from '#source/adapters/database/database';
import type {
  Clock,
  IdentifierSource,
  ListingPages,
  ListProbe,
  Notifier,
  PhotoSource,
  PlaceLookup,
  Ports,
} from '#source/application/ports';
import { unreachableListProbe } from '#source/adapters/caixa/caixa-download';
import { unreachablePhotos } from '#source/adapters/caixa/caixa-photo';
import { activityRepository } from '#source/adapters/database/activity-repository';
import { bidRepository } from '#source/adapters/database/bid-repository';
import { checklistRepository } from '#source/adapters/database/checklist-repository';
import { comparableRepository } from '#source/adapters/database/comparable-repository';
import { dealRepository } from '#source/adapters/database/deal-repository';
import { debtRepository } from '#source/adapters/database/debt-repository';
import { groupRepository } from '#source/adapters/database/group-repository';
import { importFileRepository } from '#source/adapters/database/import-file-repository';
import { importRepository } from '#source/adapters/database/import-repository';
import { invitationRepository } from '#source/adapters/database/invitation-repository';
import { listSearchRepository } from '#source/adapters/database/list-search-repository';
import { lotFieldRepository } from '#source/adapters/database/lot-field-repository';
import { opportunityRepository } from '#source/adapters/database/opportunity-repository';
import { peopleRepository } from '#source/adapters/database/people-repository';
import { reviewRepository } from '#source/adapters/database/review-repository';
import { saleTermsRepository } from '#source/adapters/database/sale-terms-repository';
import { scenarioRepository } from '#source/adapters/database/scenario-repository';
import { voteRepository } from '#source/adapters/database/vote-repository';
import { silentNotifier } from '#source/adapters/email/notifier';
import { unreachableListingPages } from '#source/adapters/listing/listing-page';
import { unreachablePlaces } from '#source/adapters/places/place-lookup';

export function databasePorts(
  database: Database,
  clock: Clock,
  identifiers: IdentifierSource,
  notifier: Notifier = silentNotifier(),
  listProbe: ListProbe = unreachableListProbe(),
  listingPages: ListingPages = unreachableListingPages(),
  places: PlaceLookup = unreachablePlaces(),
  photos: PhotoSource = unreachablePhotos(),
): Ports {
  return {
    activities: activityRepository(database),
    bids: bidRepository(database),
    checklists: checklistRepository(database),
    clock,
    comparables: comparableRepository(database),
    deals: dealRepository(database),
    debts: debtRepository(database),
    groups: groupRepository(database),
    identifiers,
    importFiles: importFileRepository(database),
    imports: importRepository(database),
    invitations: invitationRepository(database),
    listProbe,
    listSearches: listSearchRepository(database),
    listingPages,
    lotFields: lotFieldRepository(database),
    notifier,
    opportunities: opportunityRepository(database),
    people: peopleRepository(database),
    photos,
    places,
    reviews: reviewRepository(database),
    saleTerms: saleTermsRepository(database),
    scenarios: scenarioRepository(database),
    votes: voteRepository(database),
  };
}
