export enum ActivityKind {
  BID_EDITED = 'bid-edited',
  BID_RECORDED = 'bid-recorded',
  BID_UNDONE = 'bid-undone',
  CARD_MOVED = 'card-moved',
  CHECKLIST_ANSWERED = 'checklist-answered',
  COMPARABLE_ADDED = 'comparable-added',
  COMPARABLE_REMOVED = 'comparable-removed',
  COST_LINE_REMOVED = 'cost-line-removed',
  COST_LINE_SAVED = 'cost-line-saved',
  DAILY_RUN = 'daily-run',
  DEAL_CHANGED = 'deal-changed',
  DEBT_RECORDED = 'debt-recorded',
  DEBT_REMOVED = 'debt-removed',
  DOCUMENTS_CHANGED = 'documents-changed',
  LIST_CHECKED = 'list-checked',
  LIST_IMPORTED = 'list-imported',
  LOT_ARCHIVED = 'lot-archived',
  LOT_CHANGED = 'lot-changed',
  LOT_CREATED = 'lot-created',
  LOT_RESTORED = 'lot-restored',
  RECORD_READ = 'record-read',
  REVIEW_RECORDED = 'review-recorded',
  SALE_TERMS_CHANGED = 'sale-terms-changed',
  SALE_TERMS_CHECKED = 'sale-terms-checked',
  SCENARIO_CHANGED = 'scenario-changed',
  SETTINGS_CHANGED = 'settings-changed',
  VOTE_CAST = 'vote-cast',
}

export enum DealChange {
  JOINED = 'joined',
  LEFT = 'left',
  MEMBER_UPDATED = 'member-updated',
  SHARE_MODE = 'share-mode',
  TERMS = 'terms',
}

export enum LinkKind {
  NOTICE = 'notice',
  PROPERTY_RECORD = 'property-record',
  SOURCE = 'source',
}

export enum SettingsPart {
  ACCOUNT_DELETION = 'account-deletion',
  ASSUMPTIONS = 'assumptions',
  INVITATION = 'invitation',
  MEMBER = 'member',
  NAME = 'name',
  REMOVAL = 'removal',
  ROLE = 'role',
  RULE = 'rule',
  SEARCH = 'search',
}
