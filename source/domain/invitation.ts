export enum DeliveryStatus {
  DELIVERED = 'delivered',
  FAILED = 'failed',
  UNSENT = 'unsent',
}

export enum InvitationProblem {
  ALREADY_INVITED = 'already-invited',
  ALREADY_MEMBER = 'already-member',
  ANSWERED = 'answered',
}

export enum InvitationStatus {
  ACCEPTED = 'accepted',
  CANCELED = 'canceled',
  DECLINED = 'declined',
  PENDING = 'pending',
}

export function isPending(status: InvitationStatus): boolean {
  switch (status) {
    case InvitationStatus.ACCEPTED:
    case InvitationStatus.CANCELED:
    case InvitationStatus.DECLINED:
      return false;
    case InvitationStatus.PENDING:
      return true;
  }
}
