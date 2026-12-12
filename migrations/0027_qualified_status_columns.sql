ALTER TABLE bids RENAME COLUMN status TO progress_status;
ALTER TABLE checklist_answers RENAME COLUMN status TO answer_status;
ALTER TABLE debts RENAME COLUMN status TO payment_status;
ALTER TABLE invitations RENAME COLUMN status TO response_status;

UPDATE activities
SET detail = json_set(json_remove(detail, '$.status'), '$.progressStatus', json_extract(detail, '$.status'))
WHERE kind IN ('bid-edited', 'bid-recorded', 'bid-undone') AND json_type(detail, '$.status') IS NOT NULL;

UPDATE activities
SET detail = json_set(json_remove(detail, '$.status'), '$.answerStatus', json_extract(detail, '$.status'))
WHERE kind = 'checklist-answered' AND json_type(detail, '$.status') IS NOT NULL;

UPDATE activities
SET detail = json_set(json_remove(detail, '$.status'), '$.paymentStatus', json_extract(detail, '$.status'))
WHERE kind IN ('debt-recorded', 'debt-removed') AND json_type(detail, '$.status') IS NOT NULL;

UPDATE activities
SET detail = json_set(json_remove(detail, '$.status'), '$.httpStatus', json_extract(detail, '$.status'))
WHERE kind = 'list-checked' AND json_type(detail, '$.status') IS NOT NULL;
