import type { InferOutput } from 'valibot';
import { enum_, object } from 'valibot';
import type { Ports } from '#source/application/ports';
import type { Person } from '#source/application/stored-records';
import { requireGroup } from '#source/application/access';
import { ValidationError } from '#source/application/validation-error';
import { listSchema } from '#source/domain/list-schema';
import {
  ListingReadingResultStatus,
  listingSuggestions,
  listingSuggestionSchema,
} from '#source/domain/listing-reading';

const privateHost =
  /^(?:localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|\[?::1\]?$|0\.)/u;

export async function readListing(
  ports: Ports,
  actor: Person,
  groupId: string,
  request: ListingRequest,
): Promise<ListingReading> {
  await requireGroup(ports, actor.id, groupId);
  let text = request.text.trim();
  if (text.length === 0) {
    const link = publicLink(request.link);
    if (link == null) {
      throw new ValidationError(['link']);
    }
    const page = await ports.listingPages.text(link);
    if (page == null) {
      return { resultStatus: ListingReadingResultStatus.FAILED, suggestions: [] };
    }
    text = page;
  }
  const suggestions = listingSuggestions(text);
  return {
    resultStatus:
      suggestions.length === 0 ? ListingReadingResultStatus.EMPTY : ListingReadingResultStatus.READ,
    suggestions,
  };
}

function publicLink(text: string): string | null {
  try {
    const url = new URL(text.trim());
    const isWeb = url.protocol === 'https:' || url.protocol === 'http:';
    return isWeb && !privateHost.test(url.hostname) ? url.toString() : null;
  } catch {
    return null;
  }
}

export const listingReadingSchema = object({
  resultStatus: enum_(ListingReadingResultStatus),
  suggestions: listSchema(listingSuggestionSchema),
});

export type ListingRequest = { link: string; text: string };

export type ListingReading = InferOutput<typeof listingReadingSchema>;
