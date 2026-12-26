import { useState } from 'react';

export function useDiscardQuestion(): DiscardQuestion {
  const [isEdited, setIsEdited] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  return {
    handleAsk: (): void => {
      setIsAsking(true);
    },
    handleClosed: (): void => {
      setIsEdited(false);
    },
    handleEdit: (): void => {
      setIsEdited(true);
    },
    handleHide: (): void => {
      setIsAsking(false);
    },
    isAsking,
    isEdited,
  };
}

export type DiscardQuestion = {
  handleAsk: () => void;
  handleClosed: () => void;
  handleEdit: () => void;
  handleHide: () => void;
  isAsking: boolean;
  isEdited: boolean;
};
