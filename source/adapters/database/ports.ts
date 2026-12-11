import type { Database } from '#source/adapters/database/database.ts';
import type {
  Clock,
  IdentifierSource,
  ListingPages,
  ListProbe,
  Notifier,
  PlaceLookup,
  Ports,
} from '#source/application/ports.ts';
import { unreachableListProbe } from '#source/adapters/caixa/caixa-download.ts';
import { activityRepository } from '#source/adapters/database/activity-repository.ts';
import { bidRepository } from '#source/adapters/database/bid-repository.ts';
import { checklistRepository } from '#source/adapters/database/checklist-repository.ts';
import { comparableRepository } from '#source/adapters/database/comparable-repository.ts';
import { dealRepository } from '#source/adapters/database/deal-repository.ts';
import { debtRepository } from '#source/adapters/database/debt-repository.ts';
import { groupRepository } from '#source/adapters/database/group-repository.ts';
import { importFileRepository } from '#source/adapters/database/import-file-repository.ts';
import { importRepository } from '#source/adapters/database/import-repository.ts';
import { invitationRepository } from '#source/adapters/database/invitation-repository.ts';
import { listSearchRepository } from '#source/adapters/database/list-search-repository.ts';
import { lotFieldRepository } from '#source/adapters/database/lot-field-repository.ts';
import { opportunityRepository } from '#source/adapters/database/opportunity-repository.ts';
import { peopleRepository } from '#source/adapters/database/people-repository.ts';
import { reviewRepository } from '#source/adapters/database/review-repository.ts';
import { saleTermsRepository } from '#source/adapters/database/sale-terms-repository.ts';
import { scenarioRepository } from '#source/adapters/database/scenario-repository.ts';
import { voteRepository } from '#source/adapters/database/vote-repository.ts';
import { silentNotifier } from '#source/adapters/email/notifier.ts';
import { unreachableListingPages } from '#source/adapters/listing/listing-page.ts';
import { unreachablePlaces } from '#source/adapters/places/place-lookup.ts';

export function databasePorts(
  database: Database,
  clock: Clock,
  identifiers: IdentifierSource,
  notifier: Notifier = silentNotifier(),
  listProbe: ListProbe = unreachableListProbe(),
  listingPages: ListingPages = unreachableListingPages(),
  places: PlaceLookup = unreachablePlaces(),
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
    places,
    reviews: reviewRepository(database),
    saleTerms: saleTermsRepository(database),
    scenarios: scenarioRepository(database),
    votes: voteRepository(database),
  };
}
