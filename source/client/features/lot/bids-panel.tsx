import type { ReactNode } from 'react';
import { useState } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { Bid, LotAnalysis } from '#source/contract/shared.ts';
import type { BidTerms } from '#source/domain/bid.ts';
import { changeBidStatus, loadLotAtBid, placeBid, undoBid } from '#source/client/api/lots.ts';
import { bidStatusLabel, copy, paymentMethodLabel, stageLabel } from '#source/client/copy.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { ConfirmDialog } from '#source/client/design-system/confirm-dialog.tsx';
import { Dialog, DialogActions, DialogForm } from '#source/client/design-system/dialog.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { FieldRow, Fieldset } from '#source/client/design-system/form-section.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { List, ListItem, ListLook } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { centsToField, formatMoney, parseCents, parseWholeNumber } from '#source/client/format.ts';
import { FormError, formText, submittedForm } from '#source/client/forms.ts';
import {
  BidProblem,
  BidStatus,
  isAboveCeiling,
  nextStatuses,
  PaymentMethod,
} from '#source/domain/bid.ts';

const DEFAULT_STAGE_COUNT = 2;
const statusOptions = [BidStatus.PLANNED, BidStatus.PLACED].map((status) => ({
  label: bidStatusLabel(status),
  value: status,
}));
const paymentOptions = [
  { label: copy.blankChoice, value: '' },
  ...Object.values(PaymentMethod).map((method) => ({
    label: paymentMethodLabel(method),
    value: method,
  })),
];

export function BidsPanel(props: BidsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const listAction = useViewAction<LotPageView>((view) => props.onView(view));
  const [pending, setPending] = useState<PendingBid | null>(null);
  const opportunityId: string = props.view.opportunity.id;
  const submit = async (form: FormData): Promise<boolean> => {
    let isPlaced = false;
    const isDone = await action.attempt(async () => {
      const bid = bidFrom(form);
      if (bid.status === BidStatus.PLACED) {
        const view = await loadLotAtBid(opportunityId, bid.amountInCents);
        setPending({ ...bid, analysis: view.analysis });
        return;
      }
      props.onView(await placeBid(opportunityId, { ...bid, isConfirmed: false }));
      isPlaced = true;
    });
    return isDone && isPlaced;
  };
  const confirm = async (bid: PendingBid): Promise<boolean> => {
    const isSaved = await action.run(async () =>
      placeBid(opportunityId, {
        amountInCents: bid.amountInCents,
        isConfirmed: true,
        status: BidStatus.PLACED,
        terms: bid.terms,
      }),
    );
    if (isSaved) {
      setPending(null);
    }
    return isSaved;
  };
  return (
    <Panel
      action={
        <Dialog
          isOpen={props.isRecording}
          onClose={() => setPending(null)}
          onOpenChange={props.onRecordingChange}
          title={copy.recordBid}
          triggerIcon={IconKind.PLUS}
          triggerLabel={copy.recordBid}
          triggerSize={ButtonSize.SMALL}
          triggerTone={ButtonTone.PRIMARY}
        >
          {(close) =>
            pending == null ? (
              <DialogForm
                actions={
                  <>
                    <Button onClick={close} tone={ButtonTone.SECONDARY}>
                      {copy.cancel}
                    </Button>
                    <Button isBusy={action.isSaving()} isDisabled={action.isSaving()} isSubmit>
                      {copy.save}
                    </Button>
                  </>
                }
                onSubmit={(event) => {
                  void submit(submittedForm(event)).then((isSaved) => {
                    if (isSaved) {
                      close();
                    }
                  });
                }}
              >
                <BidFields view={props.view} />
                <ProblemList problems={action.problems()} />
              </DialogForm>
            ) : (
              <BidConfirmation
                bid={pending}
                isSaving={action.isSaving()}
                onCancel={() => setPending(null)}
                onConfirm={async () => {
                  if (await confirm(pending)) {
                    close();
                  }
                }}
                problems={action.problems()}
              />
            )
          }
        </Dialog>
      }
      look={PanelStyle.PLAIN}
      title={copy.lotBids}
    >
      <ProblemList problems={listAction.problems()} />
      {props.view.bids.length === 0 ? null : (
        <List gap={Space.NONE} look={ListLook.DIVIDED}>
          {props.view.bids.map((bid) => (
            <BidItem
              key={bid.id}
              bid={bid}
              onStatus={(status) =>
                listAction.run(async () => changeBidStatus(opportunityId, bid.id, { status }))
              }
              isBusy={listAction.isSaving()}
              onUndo={async () => listAction.run(async () => undoBid(opportunityId, bid.id))}
            />
          ))}
        </List>
      )}
    </Panel>
  );
}

function BidFields(props: BidFieldsProps): ReactNode {
  const stageCount = Math.max(props.view.saleTerms.stages.length, DEFAULT_STAGE_COUNT);
  const stageOptions = [
    { label: copy.blankChoice, value: '' },
    ...Array.from({ length: stageCount }, (_, index) => ({
      label: stageLabel(index + 1),
      value: String(index + 1),
    })),
  ];
  const upcomingStageNumber = props.view.analysis.upcomingStage?.stageNumber ?? null;
  return (
    <>
      <MoneyField
        defaultValue={centsToField(props.view.analysis.bidInCents)}
        isRequired
        label={copy.bidAmount}
        name="amount"
      />
      <FieldRow>
        <SelectField
          defaultValue={BidStatus.PLANNED}
          label={copy.bidStatus}
          name="status"
          options={statusOptions}
        />
        <SelectField
          defaultValue={upcomingStageNumber == null ? '' : String(upcomingStageNumber)}
          label={copy.auctionStage}
          name="stage"
          options={stageOptions}
        />
      </FieldRow>
      <FieldRow>
        <MoneyField label={copy.deposit} name="deposit" />
        <SelectField
          defaultValue=""
          label={copy.paymentMethod}
          name="paymentMethod"
          options={paymentOptions}
        />
      </FieldRow>
    </>
  );
}

function BidConfirmation(props: BidConfirmationProps): ReactNode {
  const terms = bidTermsText(props.bid.terms);
  return (
    <Fieldset legend={copy.confirmBid}>
      <FigureList
        figures={[
          { label: copy.bidAmount, value: formatMoney(props.bid.amountInCents) },
          {
            label: copy.profit,
            value: formatMoney(props.bid.analysis.evaluation.result?.profitInCents ?? null),
          },
          {
            label: copy.pocketBidLimit,
            value: formatMoney(props.bid.analysis.groupPlan?.pocketBidLimitInCents ?? null),
          },
          { label: copy.ceiling, value: formatMoney(props.bid.analysis.ceilingInCents) },
        ]}
      />
      {terms.length > 0 ? (
        <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
          {terms}
        </Paragraph>
      ) : null}
      <ProblemList problems={props.problems} />
      <DialogActions>
        <Button onClick={() => props.onCancel()} tone={ButtonTone.SECONDARY}>
          {copy.cancelBid}
        </Button>
        <Button
          isBusy={props.isSaving}
          isDisabled={props.isSaving}
          onClick={() => props.onConfirm()}
        >
          {copy.confirmBid}
        </Button>
      </DialogActions>
    </Fieldset>
  );
}

function BidItem(props: BidItemProps): ReactNode {
  const terms = bidTermsText(props.bid);
  return (
    <ListItem>
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM}>
        <Stack gap={Space.XXSMALL} isGrowing>
          <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
            <Text size={TextSize.SMALL} weight={TextWeight.SEMIBOLD}>
              {formatMoney(props.bid.amountInCents)} · {bidStatusLabel(props.bid.status)}
            </Text>
            {isAboveCeiling(props.bid.amountInCents, props.bid.ceilingInCents) ? (
              <Badge tone={BadgeTone.WARNING}>{copy.bidAboveCeiling}</Badge>
            ) : null}
          </Stack>
          <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
            {copy.ceiling} {formatMoney(props.bid.ceilingInCents)}
            {terms.length === 0 ? '' : ` · ${terms}`}
          </Paragraph>
        </Stack>
        <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
          {nextStatuses(props.bid.status).map((status) => (
            <Button
              key={status}
              onClick={() => props.onStatus(status)}
              size={ButtonSize.SMALL}
              tone={ButtonTone.SECONDARY}
            >
              {bidStatusLabel(status)}
            </Button>
          ))}
          <ConfirmDialog
            isBusy={props.isBusy}
            onConfirm={props.onUndo}
            text={copy.removeBidText}
            title={copy.removeBid}
            triggerIcon={IconKind.TRASH}
            triggerLabel={copy.remove}
          />
        </Stack>
      </Stack>
    </ListItem>
  );
}

export function bidFrom(form: FormData): RequestedBid {
  const amountInCents = parseCents(formText(form, 'amount'));
  const status = enumValue(Object.values(BidStatus), formText(form, 'status'));
  if (amountInCents == null || status == null) {
    throw new FormError(['bid']);
  }
  const depositText = formText(form, 'deposit');
  const stageText = formText(form, 'stage');
  const depositInCents = depositText.length === 0 ? null : parseCents(depositText);
  const stageNumber = stageText.length === 0 ? null : parseWholeNumber(stageText);
  if (depositText.length > 0 && depositInCents == null) {
    throw new FormError([BidProblem.DEPOSIT]);
  }
  if (stageText.length > 0 && stageNumber == null) {
    throw new FormError([BidProblem.STAGE]);
  }
  return {
    amountInCents,
    status,
    terms: {
      depositInCents,
      paymentMethod: enumValue(Object.values(PaymentMethod), formText(form, 'paymentMethod')),
      stageNumber,
    },
  };
}

function bidTermsText(terms: BidTerms): string {
  return [
    terms.stageNumber == null ? '' : stageLabel(terms.stageNumber),
    terms.depositInCents == null ? '' : `${copy.deposit} ${formatMoney(terms.depositInCents)}`,
    terms.paymentMethod == null ? '' : paymentMethodLabel(terms.paymentMethod),
  ]
    .filter((part) => part.length > 0)
    .join(' · ');
}

type BidConfirmationProps = {
  bid: PendingBid;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  problems: readonly string[];
};

type BidFieldsProps = {
  view: LotPageView;
};

type BidItemProps = {
  bid: Bid;
  isBusy: boolean;
  onStatus: (status: BidStatus) => Promise<boolean>;
  onUndo: () => Promise<boolean>;
};

type BidsPanelProps = {
  isRecording: boolean;
  onRecordingChange: (isRecording: boolean) => void;
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type PendingBid = RequestedBid & SimulatedBid;

type RequestedBid = {
  amountInCents: number;
  status: BidStatus;
  terms: BidTerms;
};

type SimulatedBid = {
  analysis: LotAnalysis;
};
