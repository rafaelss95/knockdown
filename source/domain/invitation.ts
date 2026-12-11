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
