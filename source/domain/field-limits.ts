const MAXIMUM_AMOUNT_IN_CENTS = 100_000_000_000;
export const MAXIMUM_LIST_LENGTH = 50;

export enum TextKind {
  CODE = 'code',
  DATE = 'date',
  DESCRIPTION = 'description',
  EMAIL = 'email',
  LINE = 'line',
  LINK = 'link',
  NAME = 'name',
  PAGE = 'page',
  STATE = 'state',
  TIME = 'time',
}

export enum NumberKind {
  AMOUNT = 'amount',
  AREA = 'area',
  COUNT = 'count',
  PERCENTAGE = 'percentage',
  SIGNED_AMOUNT = 'signed-amount',
  YEAR = 'year',
}

export enum LimitProblem {
  AMOUNT = 'amount',
  AREA = 'area',
  CODE = 'code-length',
  COUNT = 'count',
  DATE = 'date',
  DESCRIPTION = 'description-length',
  EMAIL = 'email',
  LINE = 'line-length',
  LINK = 'link-length',
  LIST = 'list-length',
  NAME = 'name-length',
  PAGE = 'page-length',
  PERCENTAGE = 'percentage',
  STATE = 'state',
  TIME = 'time',
  YEAR = 'year',
}

export const textLimits: Readonly<Record<TextKind, TextLimit>> = {
  [TextKind.CODE]: { maximumLength: 60, problem: LimitProblem.CODE },
  [TextKind.DATE]: { maximumLength: 10, problem: LimitProblem.DATE },
  [TextKind.DESCRIPTION]: { maximumLength: 2000, problem: LimitProblem.DESCRIPTION },
  [TextKind.EMAIL]: { maximumLength: 254, problem: LimitProblem.EMAIL },
  [TextKind.LINE]: { maximumLength: 200, problem: LimitProblem.LINE },
  [TextKind.LINK]: { maximumLength: 2000, problem: LimitProblem.LINK },
  [TextKind.NAME]: { maximumLength: 60, problem: LimitProblem.NAME },
  [TextKind.PAGE]: { maximumLength: 400_000, problem: LimitProblem.PAGE },
  [TextKind.STATE]: { maximumLength: 2, problem: LimitProblem.STATE },
  [TextKind.TIME]: { maximumLength: 5, problem: LimitProblem.TIME },
};

export const numberLimits: Readonly<Record<NumberKind, NumberLimit>> = {
  [NumberKind.AMOUNT]: {
    maximum: MAXIMUM_AMOUNT_IN_CENTS,
    minimum: 0,
    problem: LimitProblem.AMOUNT,
  },
  [NumberKind.AREA]: { maximum: 10_000_000_000, minimum: 0, problem: LimitProblem.AREA },
  [NumberKind.COUNT]: { maximum: 99, minimum: 0, problem: LimitProblem.COUNT },
  [NumberKind.PERCENTAGE]: { maximum: 10_000, minimum: 0, problem: LimitProblem.PERCENTAGE },
  [NumberKind.SIGNED_AMOUNT]: {
    maximum: MAXIMUM_AMOUNT_IN_CENTS,
    minimum: -MAXIMUM_AMOUNT_IN_CENTS,
    problem: LimitProblem.AMOUNT,
  },
  [NumberKind.YEAR]: { maximum: 2100, minimum: 1900, problem: LimitProblem.YEAR },
};

export type NumberLimit = { maximum: number; minimum: number; problem: LimitProblem };

export type TextLimit = { maximumLength: number; problem: LimitProblem };
