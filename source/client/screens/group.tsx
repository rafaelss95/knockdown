import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { SettingsView } from "#source/contract/api.ts";
import { addMember, loadSettings } from "#source/client/api/groups.ts";
import { problemsOf } from "#source/client/api/transport.ts";
import { Badge, BadgeTone } from "#source/client/components/badge.tsx";
import { Button, ButtonTone } from "#source/client/components/button.tsx";
import { Dialog } from "#source/client/components/dialog.tsx";
import { Field } from "#source/client/components/field.tsx";
import { showToast, ToastTone } from "#source/client/components/toast.tsx";
import { copy, decisionRuleLabel, decisionSubjectLabel } from "#source/client/copy.ts";
import { currentGroupId, storedGroupId } from "#source/client/current-group.ts";
import { formatMoney, formatPercent } from "#source/client/format.ts";
import { formText, submittedForm } from "#source/client/forms.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { SelectGroupPanel } from "#source/client/parts/select-group.tsx";

const HOURS_PER_DAY = 24;
const EXAMPLE_MEMBERS = [
  [
    "Rafael S.",
    "Admin",
    "titular do lance",
    "R$ 40.000,00",
    "33,33%",
    "R$ 26.185,60",
    "R$ 37.376,97",
    "-",
  ],
  [
    "Ana P.",
    "sócia",
    "sócia",
    "R$ 30.000,00",
    "33,33%",
    "R$ 26.185,59",
    "R$ 37.376,96",
    "R$ 7.376,96",
  ],
  ["Cláudio D.", "sócio", "sócio", "R$ 50.000,00", "33,33%", "R$ 26.185,59", "R$ 37.376,96", "-"],
] as const;
const EXAMPLE_DECISIONS = [
  [
    "Entrar no leilão do lote 0231",
    "3 de 3 sim",
    "aprovado em 12/03",
    "regra: todos",
    "Rafael S. sim · Ana P. sim · Cláudio D. sim",
  ],
  [
    "Teto de lance de R$ 56.425,89",
    "3 de 3 sim",
    "aprovado em 12/03 · número congelado",
    "regra: todos",
    "Rafael S. sim · Ana P. sim · Cláudio D. sim",
  ],
  [
    "Reforma até R$ 15.000,00",
    "2 de 3 · 66,66% das cotas",
    "aberto: falta Cláudio D.",
    "regra: maioria das cotas",
    "Rafael S. sim · Ana P. sim · Cláudio D. ainda não votou",
  ],
  [
    "Estrutura de compra: todos na matrícula",
    "3 de 3 sim",
    "pendente de revisão de advogado",
    "regra: todos",
    "Rafael S. sim · Ana P. sim · Cláudio D. sim",
  ],
  [
    "Saída antes da venda: fora desta versão",
    "3 de 3 sim",
    "pendente, a combinar com o advogado",
    "regra: escrita e acordada com o advogado",
    "regra a escrever",
  ],
] as const;

export function GroupScreen(): JSX.Element {
  usePageTitle(() => copy.groupSettings);
  const groupId = createMemo(() => currentGroupId() ?? storedGroupId());
  const [version, setVersion] = createSignal(0);
  const view = createMemo(async () => {
    version();
    return loadSettings(groupId() ?? "");
  });
  return (
    <Show when={groupId() != null} fallback={<SelectGroupPanel />}>
      <GroupBody onMembersChanged={() => setVersion((current) => current + 1)} view={view()} />
    </Show>
  );
}

function GroupBody(props: GroupBodyProps): JSX.Element {
  const group = () => props.view.details.group;
  const members = () => props.view.details.members;
  const renovation = () => formatMoney(group().assumptions.renovationPerSquareMeterInCents ?? null);
  const [inviteOpen, setInviteOpen] = createSignal(false);
  const [editGap, setEditGap] = createSignal(false);
  return (
    <article class="page group-page">
      <header class="group-header">
        <div>
          <h1 class="page-title">
            {copy.groupTitlePrefix} {group().name}
          </h1>
          <p class="muted example">{copy.groupLead}</p>
        </div>
        <div class="group-actions">
          <Button onClick={() => setEditGap(true)} tone={ButtonTone.SECONDARY}>
            {copy.groupEdit}
          </Button>
          <Button onClick={() => setInviteOpen(true)}>{copy.groupInvite}</Button>
        </div>
      </header>
      <Show when={editGap()}>
        <p class="notice">{copy.groupEditGap}</p>
      </Show>
      <section class="group-ceilings example">
        <article class="card group-bid">
          <h2 class="group-kicker">{copy.groupCeiling}</h2>
          <p class="number">{copy.groupCeilingValue}</p>
          <p class="muted">{copy.groupCeilingHelp}</p>
        </article>
        <article class="card group-pocket">
          <h2 class="group-kicker">{copy.groupPocket}</h2>
          <p class="number">{copy.groupPocketValue}</p>
          <p class="muted group-narrow">{copy.groupPocketHelp}</p>
          <p class="muted group-wide">{copy.groupPocketHelpWide}</p>
        </article>
        <article class="card group-limit">
          <h2 class="group-kicker">{copy.groupLimitTitle}</h2>
          <p>{copy.groupLimitName}</p>
          <p class="muted">{copy.groupLimitHelp}</p>
        </article>
      </section>
      <section>
        <h2>{copy.members}</h2>
        <Show when={members().length > 0} fallback={<p class="empty">{copy.groupEmpty}</p>}>
          <ul class="group-people">
            <For each={members()}>
              {(member) => (
                <li class="card">
                  <span class="groups-name">{member.displayName}</span>
                  <span class="muted">{member.email}</span>
                </li>
              )}
            </For>
          </ul>
        </Show>
        <div class="example">
          <ul class="group-example-cards">
            <For each={EXAMPLE_MEMBERS}>
              {(member) => (
                <li class="card">
                  <div class="groups-card-top">
                    <span class="groups-name">{member[0]}</span>
                    <Badge tone={BadgeTone.ROLE}>{member[1]}</Badge>
                  </div>
                  <p class="muted">{member[2]}</p>
                  <p>
                    {copy.maximumContribution} {member[3]}
                  </p>
                  <p>
                    {copy.share} {member[4]}
                  </p>
                  <p>
                    {copy.bidShare} {member[5]}
                  </p>
                  <p>
                    {copy.cashBeforeSale} {member[6]}
                  </p>
                  <p>
                    {copy.shortfall} {member[7]}
                  </p>
                </li>
              )}
            </For>
          </ul>
          <div class="group-table card">
            <div class="group-row group-head">
              <span>{copy.member}</span>
              <span>{copy.role}</span>
              <span>{copy.maximumContribution}</span>
              <span>{copy.share}</span>
              <span>{copy.bidShare}</span>
              <span>{copy.cashBeforeSale}</span>
              <span>{copy.shortfall}</span>
            </div>
            <For each={EXAMPLE_MEMBERS}>
              {(member) => (
                <div class="group-row">
                  <span>
                    {member[0]} <span class="muted">{member[2]}</span>
                  </span>
                  <span>{member[1]}</span>
                  <span>{member[3]}</span>
                  <span>{member[4]}</span>
                  <span>{member[5]}</span>
                  <span>{member[6]}</span>
                  <span>{member[7]}</span>
                </div>
              )}
            </For>
          </div>
          <p class="muted">{copy.groupMembersNote}</p>
          <p class="muted">{copy.groupMembersRule}</p>
          <p class="muted group-wide">{copy.groupMembersSee}</p>
        </div>
      </section>
      <section class="card example">
        <h2 class="group-kicker">{copy.groupInvitePending}</h2>
        <p>{copy.groupInviteSample}</p>
        <p class="muted">{copy.groupInviteSampleHelp}</p>
      </section>
      <section class="card">
        <h2 class="group-kicker">{copy.pilotMetrics}</h2>
        <p>
          {copy.weeklyTriage}{" "}
          <span class="number">{props.view.metrics.weeklyTriageCounts.at(-1)?.count ?? 0}</span>
        </p>
        <p>
          {copy.medianDecision}{" "}
          <span class="number">{hoursLabel(props.view.metrics.medianDecisionHours)}</span>
        </p>
        <p>
          {copy.confirmedInputs}{" "}
          <span class="number">
            {formatPercent(props.view.metrics.confirmedInputShareInBasisPoints)}
          </span>
        </p>
        <p>
          {copy.bidsAboveCeiling}{" "}
          <span class="number">{props.view.metrics.bidsAboveCeilingCount}</span>
        </p>
        <p class="muted example">{copy.groupMetricsExample}</p>
      </section>
      <section class="example">
        <h2>{copy.groupDecisions}</h2>
        <p class="muted group-wide">{copy.groupDecisionsNote}</p>
        <ul class="group-people">
          <For each={EXAMPLE_DECISIONS}>
            {(item) => (
              <li class="card">
                <p class="groups-name">{item[0]}</p>
                <p>{item[1]}</p>
                <p class="muted">{item[2]}</p>
                <p class="muted">{item[3]}</p>
                <p>{item[4]}</p>
              </li>
            )}
          </For>
        </ul>
      </section>
      <section class="card">
        <h2>{copy.decisionRules}</h2>
        <ul class="group-people">
          <For each={props.view.details.rules}>
            {(rule) => (
              <li>
                <span>{decisionSubjectLabel(rule.subject)}</span>
                <span class="muted"> {decisionRuleLabel(rule.rule)}</span>
              </li>
            )}
          </For>
        </ul>
      </section>
      <section class="card">
        <h2>{copy.assumptions}</h2>
        <p class="muted">{copy.assumptionsHelp}</p>
        <p>
          {copy.targetReturn} {formatPercent(group().assumptions.targetReturnInBasisPoints)}
        </p>
        <p>
          {copy.appraisalShare} {formatPercent(group().assumptions.appraisalShareInBasisPoints)}
        </p>
        <p>
          {copy.monthsToSale} {group().assumptions.monthsToSale ?? 0}
        </p>
        <p>
          {copy.assumedRenovationPerSquareMeter}{" "}
          <Show
            when={renovation().length > 0}
            fallback={<span class="example">{copy.groupRenovationExample}</span>}
          >
            {renovation()}
          </Show>
        </p>
        <p class="muted example">{copy.groupShareNote}</p>
      </section>
      <section class="card example">
        <h2 class="group-kicker">{copy.groupReviewsTitle}</h2>
        <p>{copy.groupReviewLawyer}</p>
        <p>{copy.groupReviewAccountant}</p>
      </section>
      <InviteMemberDialog
        groupId={group().id}
        onClose={() => setInviteOpen(false)}
        onSaved={() => {
          setInviteOpen(false);
          props.onMembersChanged();
        }}
        open={inviteOpen()}
      />
    </article>
  );
}

function InviteMemberDialog(props: InviteMemberDialogProps): JSX.Element {
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const submit = async (event: SubmitEvent): Promise<void> => {
    const email = formText(submittedForm(event), "email");
    try {
      await addMember(props.groupId, { email });
      showToast(ToastTone.SUCCESS, copy.memberAdded);
      props.onSaved();
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  return (
    <Dialog
      closeLabel={copy.close}
      onClose={props.onClose}
      open={props.open}
      title={copy.groupInvite}
    >
      <form class="stack" onSubmit={submit}>
        <Field label={copy.email}>
          <input autocomplete="email" inputmode="email" name="email" required type="email" />
        </Field>
        <ProblemList problems={problems()} />
        <div class="dialog-actions">
          <Button onClick={props.onClose} tone={ButtonTone.SECONDARY}>
            {copy.cancel}
          </Button>
          <Button isSubmit>{copy.sendInvite}</Button>
        </div>
      </form>
    </Dialog>
  );
}

function hoursLabel(hours: number | null): string {
  if (hours == null) {
    return copy.blankChoice;
  }
  const days = Math.floor(hours / HOURS_PER_DAY);
  const rest = hours % HOURS_PER_DAY;
  if (days === 0) {
    return `${hours} h`;
  }
  return `${days} d ${rest} h`;
}

type GroupBodyProps = {
  onMembersChanged: () => void;
  view: SettingsView;
};

type InviteMemberDialogProps = {
  groupId: string;
  onClose: () => void;
  onSaved: () => void;
  open: boolean;
};
