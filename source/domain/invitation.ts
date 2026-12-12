export enum InvitationDeliveryStatus {
  DELIVERED = 'delivered',
  FAILED = 'failed',
  UNSENT = 'unsent',
}

export enum InvitationProblem {
  ALREADY_INVITED = 'already-invited',
  ALREADY_MEMBER = 'already-member',
  ANSWERED = 'answered',
}

export enum InvitationResponseStatus {
  ACCEPTED = 'accepted',
  CANCELED = 'canceled',
  DECLINED = 'declined',
  PENDING = 'pending',
}

export function isPending(responseStatus: InvitationResponseStatus): boolean {
  switch (responseStatus) {
    case InvitationResponseStatus.ACCEPTED:
    case InvitationResponseStatus.CANCELED:
    case InvitationResponseStatus.DECLINED:
      return false;
    case InvitationResponseStatus.PENDING:
      return true;
  }
}
