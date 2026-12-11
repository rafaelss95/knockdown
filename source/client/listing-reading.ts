import { useRef, useState } from 'react';
import type { ListingSuggestion } from '#source/domain/listing-reading.ts';
import { readListing } from '#source/client/api/groups.ts';
import { ListingReadingStatus } from '#source/domain/listing-reading.ts';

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
  const [status, setStatus] = useState<ListingReadingStatus | null>(null);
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
        setStatus(reading.status);
        setSuggestions(reading.suggestions);
        setIsFromText(pasted.length > 0);
        onRead(reading.suggestions, pasted.length > 0);
      }
    } catch {
      if (turn === asked.current) {
        setStatus(ListingReadingStatus.FAILED);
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
    setText,
    state: () => state,
    status: () => status,
    suggestions: () => suggestions,
    text: () => text,
  };
}

export type ListingReading = {
  isFromText: () => boolean;
  readLink: (link: string) => void;
  readText: () => void;
  setText: (text: string) => void;
  state: () => ReadingState;
  status: () => ListingReadingStatus | null;
  suggestions: () => readonly ListingSuggestion[];
  text: () => string;
};
