import { expect, test } from "vitest";
import {
  attachmentPatterns,
  debtLikelihoodLabel,
  likelihoodReasonText,
  noticeKindLabel,
  recordAlertText,
  recordFlagPatterns,
  riskLevelLabel,
  riskLevelReason,
  saleObjectLabel,
} from "#source/client/copy.ts";
import { readRecordText } from "#source/client/record-text.ts";
import { DebtLikelihood, LikelihoodReason } from "#source/domain/debt.ts";
import { NoticeKind, RecordAlert, RiskLevel, SaleObject } from "#source/domain/record-reading.ts";

test("names every record and debt label", () => {
  for (const saleObject of Object.values(SaleObject)) {
    expect(saleObjectLabel(saleObject).length).toBeGreaterThan(0);
  }
  for (const kind of Object.values(NoticeKind)) {
    expect(noticeKindLabel(kind).length).toBeGreaterThan(0);
  }
  for (const alert of Object.values(RecordAlert)) {
    expect(recordAlertText(alert).length).toBeGreaterThan(0);
  }
  for (const level of Object.values(RiskLevel)) {
    expect(riskLevelLabel(level).length).toBeGreaterThan(0);
    expect(riskLevelReason(level).length).toBeGreaterThan(0);
  }
  for (const likelihood of Object.values(DebtLikelihood)) {
    expect(debtLikelihoodLabel(likelihood).length).toBeGreaterThan(0);
  }
  for (const reason of Object.values(LikelihoodReason)) {
    expect(likelihoodReasonText(reason).length).toBeGreaterThan(0);
  }
  expect(recordFlagPatterns().length).toBeGreaterThan(0);
  expect(attachmentPatterns().mentioned.source.length).toBeGreaterThan(0);
  const reading = readRecordText("Hipoteca e penhora. Cancelamento da penhora.");
  expect(reading.flags.length).toBeGreaterThan(0);
});
