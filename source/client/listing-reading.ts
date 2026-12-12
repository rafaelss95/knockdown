import { useRef, useState } from 'react';
import type { ListingSuggestion } from '#source/domain/listing-reading';
import { readListing } from '#source/client/api/groups';
import { ListingReadingResultStatus } from '#source/domain/listing-reading';

const READ_DELAY_IN_MILLISECONDS = 700;
const webLink = /^https?:\/\/\S+\.\S+/u;

export enum ReadingState {
  IDLE = 'idle',
  READING = 'reading',
}

export function useListingReading(
  groupId: string,
  onRead: (suggestions: readonly ListingSuggestion[], isFromText: boolean) => void,
): ListingReading {
  const [state, setState] = useState(ReadingState.IDLE);
  const [resultStatus, setResultStatus] = useState<ListingReadingResultStatus | null>(null);
  const [suggestions, setSuggestions] = useState<readonly ListingSuggestion[]>([]);
  const [isFromText, setIsFromText] = useState(false);
  const [text, setText] = useState('');
  const asked = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const read = async (link: string, pasted: string): Promise<void> => {
    asked.current += 1;
    const turn = asked.current;
    setState(ReadingState.READING);
    try {
      const reading = await readListing(groupId, { link, text: pasted });
      if (turn === asked.current) {
        setResultStatus(reading.resultStatus);
        setSuggestions(reading.suggestions);
        setIsFromText(pasted.length > 0);
        onRead(reading.suggestions, pasted.length > 0);
      }
    } catch {
      if (turn === asked.current) {
        setResultStatus(ListingReadingResultStatus.FAILED);
        setSuggestions([]);
        onRead([], pasted.length > 0);
      }
    } finally {
      if (turn === asked.current) {
        setState(ReadingState.IDLE);
      }
    }
  };
  return {
    isFromText: () => isFromText,
    readLink: (link) => {
      if (timer.current != null) {
        clearTimeout(timer.current);
      }
      const trimmed = link.trim();
      if (!webLink.test(trimmed)) {
        return;
      }
      timer.current = setTimeout(() => {
        void read(trimmed, '');
      }, READ_DELAY_IN_MILLISECONDS);
    },
    readText: () => {
      if (text.trim().length > 0) {
        void read('', text.trim());
      }
    },
    resultStatus: () => resultStatus,
    setText,
    state: () => state,
    suggestions: () => suggestions,
    text: () => text,
  };
}

export type ListingReading = {
  readonly isFromText: () => boolean;
  readonly readLink: (link: string) => void;
  readonly readText: () => void;
  readonly resultStatus: () => ListingReadingResultStatus | null;
  readonly setText: (text: string) => void;
  readonly state: () => ReadingState;
  readonly suggestions: () => readonly ListingSuggestion[];
  readonly text: () => string;
};
