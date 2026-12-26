import { useRef, useState } from 'react';
import type { ListingReadingRequest, ListingReadingView } from '#source/contract/api';
import type { ListingSuggestion } from '#source/domain/listing-reading';
import { readListing } from '#source/client/api/groups';
import { ListingReadingResultStatus } from '#source/domain/listing-reading';

const READ_DELAY_IN_MILLISECONDS = 700;
const WEB_LINK = /^https?:\/\/\S+\.\S+/u;
const emptyResult: ReadingResult = { isFromText: false, resultStatus: null, suggestions: [] };
const failedReading: ListingReadingView = {
  resultStatus: ListingReadingResultStatus.FAILED,
  suggestions: [],
};

export enum ReadingState {
  IDLE = 'idle',
  READING = 'reading',
}

export function useListingReading(
  groupId: string,
  onRead: (suggestions: ReadonlyArray<ListingSuggestion>, isFromText: boolean) => void,
): ListingReading {
  const [state, setState] = useState(ReadingState.IDLE);
  const [result, setResult] = useState(emptyResult);
  const [text, setText] = useState('');
  const asked = useRef(0);
  const later = useDelayedCall(READ_DELAY_IN_MILLISECONDS);
  const read = async (link: string, pasted: string): Promise<void> => {
    asked.current += 1;
    const turn = asked.current;
    setState(ReadingState.READING);
    const isFromText = pasted.length > 0;
    const reading = await settledReading(groupId, { link, text: pasted });
    if (turn === asked.current) {
      setResult({ ...reading, isFromText });
      onRead(reading.suggestions, isFromText);
      setState(ReadingState.IDLE);
    }
  };
  return {
    isFromText: () => result.isFromText,
    readLink: (link): void => {
      const trimmed = link.trim();
      later(() => {
        if (WEB_LINK.test(trimmed)) {
          read(trimmed, '').catch(reportError);
        }
      });
    },
    readText: (): void => {
      if (text.trim().length > 0) {
        read('', text.trim()).catch(reportError);
      }
    },
    resultStatus: () => result.resultStatus,
    setText,
    state: () => state,
    suggestions: () => result.suggestions,
    text: () => text,
  };
}

async function settledReading(
  groupId: string,
  request: ListingReadingRequest,
): Promise<ListingReadingView> {
  try {
    return await readListing(groupId, request);
  } catch {
    return failedReading;
  }
}

function useDelayedCall(delayInMilliseconds: number): (call: () => void) => void {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  return (call) => {
    if (timer.current != null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(call, delayInMilliseconds);
  };
}

export type ListingReading = {
  isFromText: () => boolean;
  readLink: (link: string) => void;
  readText: () => void;
  resultStatus: () => ListingReadingResultStatus | null;
  setText: (text: string) => void;
  state: () => ReadingState;
  suggestions: () => ReadonlyArray<ListingSuggestion>;
  text: () => string;
};

type ReadingResult = {
  isFromText: boolean;
  resultStatus: ListingReadingResultStatus | null;
  suggestions: ReadonlyArray<ListingSuggestion>;
};
