# Domain model

`pnpm run diagram` writes this file from the migrations, and `pnpm run check:diagram` fails when it is out of date. Do not edit it by hand.

Each box is a table of D1 and each line a foreign key, read from the parent to the child. The audit columns (`created_at`, `created_by`, `updated_at`, `updated_by`, `is_deleted`) are left out. A column that stores JSON names the domain type it holds.

```mermaid
erDiagram
  opportunities |o--o{ activities : "opportunity_id"
  purchase_groups ||--o{ activities : "group_id"
  opportunities ||--o{ bids : "opportunity_id"
  opportunities ||--o{ checklist_answers : "opportunity_id"
  opportunities ||--o{ comparables : "opportunity_id"
  opportunities ||--o{ cost_lines : "opportunity_id"
  people ||--o{ deal_members : "person_id"
  opportunities ||--o{ deal_members : "opportunity_id"
  opportunities ||--o{ debts : "opportunity_id"
  purchase_groups ||--o{ decision_rules : "group_id"
  purchase_groups ||--o{ import_files : "group_id"
  purchase_groups ||--o{ invitations : "group_id"
  people ||--o{ list_searches : "person_id"
  purchase_groups ||--o{ list_searches : "group_id"
  opportunities ||--o{ lot_field_records : "opportunity_id"
  opportunities ||--o{ lot_versions : "opportunity_id"
  people ||--o{ memberships : "person_id"
  purchase_groups ||--o{ memberships : "group_id"
  activities ||--o{ notification_states : "activity_id"
  people ||--o{ notification_states : "person_id"
  people |o--o{ opportunities : "archived_by"
  purchase_groups ||--o{ opportunities : "group_id"
  opportunities ||--o{ professional_reviews : "opportunity_id"
  opportunities ||--o| sale_terms : "opportunity_id"
  opportunities ||--o{ sale_terms_versions : "opportunity_id"
  opportunities ||--o| scenarios : "opportunity_id"
  people ||--o{ votes : "person_id"
  opportunities ||--o{ votes : "opportunity_id"
  access_emails {
    TEXT email PK
  }
  activities {
    INTEGER id PK
    TEXT group_id FK
    TEXT opportunity_id FK "optional"
    TEXT kind
    TEXT detail "JSON ActivityDetail"
    INTEGER is_automatic
  }
  bids {
    TEXT id PK
    TEXT opportunity_id FK
    INTEGER amount_cents
    TEXT progress_status
    INTEGER ceiling_cents "optional"
    INTEGER profit_cents "optional"
    INTEGER stage_number "optional"
    INTEGER deposit_cents "optional"
    TEXT payment_method "optional"
  }
  checklist_answers {
    TEXT opportunity_id PK, FK
    TEXT item PK
    TEXT answer_status
    TEXT note
    TEXT source
  }
  comparables {
    TEXT id PK
    TEXT opportunity_id FK
    TEXT link
    INTEGER price_cents
    INTEGER area_square_decimeters
    TEXT observed_on
    TEXT reach
  }
  cost_lines {
    TEXT id PK
    TEXT opportunity_id FK
    INTEGER position
    TEXT cost_group
    TEXT kind
    TEXT label
    INTEGER amount_cents "optional"
    INTEGER rate_basis_points "optional"
    TEXT timing
    TEXT evidence_class
    TEXT evidence_source
    INTEGER is_itemized
  }
  deal_members {
    TEXT opportunity_id PK, FK
    TEXT person_id PK, FK
    TEXT role
    INTEGER maximum_contribution_cents "optional"
    INTEGER typed_share_basis_points "optional"
    INTEGER join_order
  }
  debts {
    TEXT id PK
    TEXT opportunity_id FK
    TEXT kind
    TEXT description
    INTEGER debt_year "optional"
    INTEGER principal_cents
    INTEGER fine_cents
    INTEGER interest_cents
    TEXT reference_date
    TEXT payment_status
    TEXT payer
    TEXT source
  }
  decision_rules {
    TEXT group_id PK, FK
    TEXT subject PK
    TEXT rule
  }
  import_files {
    TEXT id PK
    TEXT group_id FK
    TEXT file_name
    TEXT content
  }
  invitations {
    TEXT id PK
    TEXT group_id FK
    TEXT email
    TEXT response_status
    TEXT answered_at "optional"
    TEXT delivery
  }
  list_searches {
    TEXT id PK
    TEXT group_id FK
    TEXT person_id FK
    TEXT name
    TEXT query
  }
  lot_field_records {
    INTEGER id PK
    TEXT opportunity_id FK
    TEXT field
    TEXT value "JSON LotFieldValue"
    TEXT evidence_class
    TEXT source
  }
  lot_versions {
    INTEGER id PK
    TEXT opportunity_id FK
    TEXT lot "JSON Lot"
    TEXT changed_fields "JSON LotField list"
    TEXT origin
  }
  memberships {
    TEXT group_id PK, FK
    TEXT person_id PK, FK
    INTEGER join_order
    TEXT role
  }
  notification_states {
    TEXT person_id PK, FK
    INTEGER activity_id PK, FK
    INTEGER is_read
  }
  opportunities {
    TEXT id PK
    TEXT group_id FK
    TEXT source
    TEXT source_identifier
    TEXT lot "JSON Lot"
    TEXT funnel_column
    TEXT share_mode
    TEXT notice_link
    TEXT property_record_link
    INTEGER is_in_latest_list
    TEXT purchase_structure "optional"
    TEXT exit_rule
    INTEGER is_held
    TEXT record_reading "JSON RecordReading"
    TEXT archived_at "optional"
    TEXT archived_by FK "optional"
  }
  people {
    TEXT id PK
    TEXT email
    TEXT display_name
    TEXT notifications_read_at "optional"
    TEXT account_deleted_at "optional"
  }
  professional_reviews {
    TEXT id PK
    TEXT opportunity_id FK
    TEXT profession
    TEXT professional_name
    TEXT registration_number
    TEXT reviewed_on
    TEXT scope
    TEXT subjects "JSON ReviewSubject list"
  }
  purchase_groups {
    TEXT id PK
    TEXT name
    TEXT saved_search "JSON SavedSearch"
    TEXT assumptions "JSON GroupAssumptions"
  }
  sale_terms {
    TEXT opportunity_id PK, FK
    TEXT auctioneer
    TEXT stages "JSON AuctionStage list"
    TEXT commission_rule
    TEXT payment_rules
    TEXT financing_acceptance
    TEXT fgts_acceptance
    TEXT occupancy
    TEXT declared_debts
    TEXT source
  }
  sale_terms_versions {
    INTEGER id PK
    TEXT opportunity_id FK
    TEXT auctioneer
    TEXT stages "JSON AuctionStage list"
    TEXT commission_rule
    TEXT payment_rules
    TEXT financing_acceptance
    TEXT fgts_acceptance
    TEXT occupancy
    TEXT declared_debts
    TEXT source
  }
  scenarios {
    TEXT opportunity_id PK, FK
    INTEGER sale_price_cents "optional"
    TEXT sale_price_evidence_class
    TEXT sale_price_source
    INTEGER months_to_sale "optional"
    INTEGER planned_bid_cents "optional"
    INTEGER target_profit_cents
  }
  votes {
    INTEGER id PK
    TEXT opportunity_id FK
    TEXT subject
    TEXT person_id FK
    TEXT choice
    TEXT rule
    INTEGER amount_cents "optional"
  }
```
