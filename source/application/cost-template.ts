import { CostGroup, CostLineKind, CostTiming } from "#source/domain/cost-line.ts";

const debtLineLabel = "Dívidas que o comprador paga";
const debtLineSource = "Dívidas registradas";
const templateLines: readonly TemplateLine[] = [
  {
    group: CostGroup.ACQUISITION,
    kind: CostLineKind.PERCENTAGE_OF_BID,
    label: "Comissão do leiloeiro",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.ACQUISITION,
    kind: CostLineKind.PERCENTAGE_OF_BID,
    label: "ITBI",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.ACQUISITION,
    kind: CostLineKind.FIXED,
    label: "Escritura e registro",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.RENOVATION,
    kind: CostLineKind.FIXED,
    label: "Reforma",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.CARRYING,
    kind: CostLineKind.MONTHLY,
    label: "Condomínio",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.CARRYING,
    kind: CostLineKind.MONTHLY,
    label: "IPTU",
    timing: CostTiming.BEFORE_SALE,
  },
  {
    group: CostGroup.EXIT,
    kind: CostLineKind.PERCENTAGE_OF_SALE,
    label: "Corretagem",
    timing: CostTiming.AT_SALE,
  },
  {
    group: CostGroup.TAX,
    kind: CostLineKind.INCOME_TAX,
    label: "Imposto de renda sobre o ganho",
    timing: CostTiming.AT_SALE,
  },
];

export function costTemplate(): readonly TemplateLine[] {
  return templateLines;
}

export function debtLineText(): DebtLineText {
  return { label: debtLineLabel, source: debtLineSource };
}

type DebtLineText = {
  label: string;
  source: string;
};

type TemplateLine = {
  group: CostGroup;
  kind: CostLineKind;
  label: string;
  timing: CostTiming;
};
