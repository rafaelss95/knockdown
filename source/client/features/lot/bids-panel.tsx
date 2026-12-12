import type { ReactNode } from 'react';
import { useState } from 'react';
import type { RequestedBid } from '#source/client/features/common/bid-form';
import type { LotPageView } from '#source/contract/api';
import type { BidView, LotAnalysis } from '#source/contract/shared';
import type { BidTerms } from '#source/domain/bid';
import { changeBidProgressStatus, loadLotAtBid, placeBid, undoBid } from '#source/client/api/lots';
import { bidProgressStatusLabel, copy, paymentMethodLabel, stageLabel } from '#source/client/copy';
import { AlertDialog } from '#source/client/design-system/alert-dialog';
import { Badge, BadgeTone } from '#source/client/design-system/badge';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { Dialog, DialogActions, DialogForm } from '#source/client/design-system/dialog';
import { FigureList } from '#source/client/design-system/figure-list';
import { FieldRow, Fieldset } from '#source/client/design-system/form-section';
import { PlusIcon, TrashIcon } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List, ListItem, ListLook } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { bidFrom } from '#source/client/features/common/bid-form';
import { useViewAction } from '#source/client/features/common/view-action';
import { centsToField, formatMoney } from '#source/client/format';
import { submittedForm } from '#source/client/forms';
import { BidProgressStatus, PaymentMethod } from '#source/domain/bid';

const DEFAULT_STAGE_COUNT = 2;
const progressStatusOptions = [BidProgressStatus.PLANNED, BidProgressStatus.PLACED].map(
  (progressStatus) => ({
    label: bidProgressStatusLabel(progressStatus),
    value: progressStatus,
  }),
);
const paymentOptions = [
  { label: copy.common.blankChoice, value: '' },
  ...Object.values(PaymentMethod).map((method) => ({
    label: paymentMethodLabel(method),
    value: method,
  })),
];

function needsConfirmation(progressStatus: BidProgressStatus): boolean {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
    case BidProgressStatus.OUTBID:
    case BidProgressStatus.PLANNED:
    case BidProgressStatus.WITHDRAWN:
    case BidProgressStatus.WON:
      return false;
    case BidProgressStatus.PLACED:
      return true;
  }
}

export function BidsPanel(props: BidsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const listAction = useViewAction<LotPageView>((view) => props.onView(view));
  const [pending, setPending] = useState<PendingBid | null>(null);
  const opportunityId: string = props.view.opportunity.id;
  const submit = async (form: FormData): Promise<boolean> => {
    let isPlaced = false;
    const isDone = await action.attempt(async () => {
      const bid = bidFrom(form);
      if (needsConfirmation(bid.progressStatus)) {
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
        progressStatus: BidProgressStatus.PLACED,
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
          route="new-bid"
          title={copy.bid.record}
          triggerIcon={PlusIcon}
          triggerLabel={copy.bid.record}
          triggerSize={ButtonSize.SMALL}
          triggerTone={ButtonTone.PRIMARY}
        >
          {(close) =>
            pending == null ? (
              <DialogForm
                actions={
                  <>
                    <Button onClick={close} tone={ButtonTone.SECONDARY}>
                      {copy.action.cancel}
                    </Button>
                    <Button isBusy={action.isSaving()} isSubmit>
                      {copy.action.save}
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
      title={copy.bid.lotTitle}
    >
      <ProblemList problems={listAction.problems()} />
      {props.view.bids.length === 0 ? null : (
        <List gap={Space.NONE} look={ListLook.DIVIDED}>
          {props.view.bids.map((bid) => (
            <BidItem
              bid={bid}
              isBusy={listAction.isSaving()}
              key={bid.id}
              onProgressStatusChange={(progressStatus) =>
                listAction.run(async () =>
                  changeBidProgressStatus(opportunityId, bid.id, {
                    progressStatus,
                  }),
                )
              }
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
    { label: copy.common.blankChoice, value: '' },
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
        label={copy.bid.amount}
        name="amount"
      />
      <FieldRow>
        <SelectField
          defaultValue={BidProgressStatus.PLANNED}
          label={copy.bid.progressStatus}
          name="progressStatus"
          options={progressStatusOptions}
        />
        <SelectField
          defaultValue={upcomingStageNumber == null ? '' : String(upcomingStageNumber)}
          label={copy.auction.stage}
          name="stage"
          options={stageOptions}
        />
      </FieldRow>
      <FieldRow>
        <MoneyField label={copy.bid.deposit} name="deposit" />
        <SelectField
          defaultValue=""
          label={copy.bid.paymentMethod}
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
    <Fieldset legend={copy.bid.confirm}>
      <FigureList
        figures={[
          { label: copy.bid.amount, value: formatMoney(props.bid.amountInCents) },
          {
            label: copy.verdict.profit,
            value: formatMoney(props.bid.analysis.evaluation.result?.profitInCents ?? null),
          },
          {
            label: copy.verdict.pocketBidLimit,
            value: formatMoney(props.bid.analysis.groupPlan?.pocketBidLimitInCents ?? null),
          },
          { label: copy.verdict.ceiling, value: formatMoney(props.bid.analysis.ceilingInCents) },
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
          {copy.bid.cancel}
        </Button>
        <Button
          isBusy={props.isSaving}
          isDisabled={props.isSaving}
          onClick={() => props.onConfirm()}
        >
          {copy.bid.confirm}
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
              {formatMoney(props.bid.amountInCents)} ·{' '}
              {bidProgressStatusLabel(props.bid.progressStatus)}
            </Text>
            {props.bid.isAboveCeiling ? (
              <Badge tone={BadgeTone.WARNING}>{copy.bid.aboveCeiling}</Badge>
            ) : null}
          </Stack>
          <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
            {copy.verdict.ceiling} {formatMoney(props.bid.ceilingInCents)}
            {terms.length === 0 ? '' : ` · ${terms}`}
          </Paragraph>
        </Stack>
        <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
          {props.bid.nextProgressStatuses.map((progressStatus) => (
            <Button
              key={progressStatus}
              onClick={() => props.onProgressStatusChange(progressStatus)}
              size={ButtonSize.SMALL}
              tone={ButtonTone.SECONDARY}
            >
              {bidProgressStatusLabel(progressStatus)}
            </Button>
          ))}
          <AlertDialog
            isBusy={props.isBusy}
            onConfirm={props.onUndo}
            text={copy.bid.removeText}
            title={copy.bid.remove}
            trigger={{ icon: TrashIcon, label: copy.action.remove }}
          />
        </Stack>
      </Stack>
    </ListItem>
  );
}

function bidTermsText(terms: BidTerms): string {
  return [
    terms.stageNumber == null ? '' : stageLabel(terms.stageNumber),
    terms.depositInCents == null ? '' : `${copy.bid.deposit} ${formatMoney(terms.depositInCents)}`,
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
  bid: BidView;
  isBusy: boolean;
  onProgressStatusChange: (progressStatus: BidProgressStatus) => Promise<boolean>;
  onUndo: () => Promise<boolean>;
};

type BidsPanelProps = {
  isRecording: boolean;
  onRecordingChange: (isRecording: boolean) => void;
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type PendingBid = RequestedBid & SimulatedBid;

type SimulatedBid = {
  analysis: LotAnalysis;
};
