import type { SafeHtml } from "#source/adapters/http/html.ts";
import type { SimulatedGroup } from "#source/application/group-simulation.ts";
import type { Opportunity } from "#source/application/ports.ts";
import {
  bindingLabel,
  copy,
  groupProblemLabel,
  shareModeLabel,
} from "#source/adapters/http/copy.ts";
import { formatMoney, formatPercent } from "#source/adapters/http/format.ts";
import { markup } from "#source/adapters/http/html.ts";
import { ShareMode } from "#source/domain/group.ts";

export function groupSimulationBody(
  opportunity: Opportunity,
  form: SimulationForm,
  simulated: SimulatedGroup | null,
): SafeHtml {
  const base = `/opportunities/${opportunity.id}`;
  return markup`<h1>${copy.simulateGroup}</h1>
    <p class="muted">${opportunity.lot.address} · ${copy.simulationNote}</p>
    <div class="split split-wide-end">
      <form action="${base}/group-simulation" class="panel form" method="get">
        <label for="simulation-share-mode">${copy.shareMode}</label>
        <select id="simulation-share-mode" name="shareMode">
          ${Object.values(ShareMode).map(
            (mode) =>
              markup`<option${form.shareMode === mode ? " selected" : ""} value="${mode}">${shareModeLabel(mode)}</option>`,
          )}
        </select>
        ${form.rows.map(
          (row, index) =>
            markup`<label for="contribution-${index}">${copy.member} ${index + 1} · ${copy.maximumContribution}</label>
              <input id="contribution-${index}" inputmode="decimal" name="contribution" type="text" value="${row.contribution}" />
              <label for="share-${index}">${copy.member} ${index + 1} · ${copy.typedShare}</label>
              <input id="share-${index}" inputmode="decimal" name="share" type="text" value="${row.share}" />`,
        )}
        <button class="button" type="submit">${copy.runSimulation}</button>
        <a class="button button-quiet" href="${base}">${copy.lotPage}</a>
      </form>
      ${simulated == null ? "" : resultsPanel(simulated)}
    </div>`;
}

function resultsPanel(simulated: SimulatedGroup): SafeHtml {
  const { plan, problems } = simulated;
  return markup`<section aria-labelledby="simulation-title" class="panel">
    <h2 id="simulation-title">${copy.simulationResult}</h2>
    ${problems.length === 0 ? "" : markup`<ul class="stack">${problems.map((problem) => markup`<li class="warning">${groupProblemLabel(problem)}</li>`)}</ul>`}
    ${
      plan == null
        ? markup`<p class="muted">${copy.calculationPending}</p>`
        : markup`<dl class="figures">
            <div class="figure-item"><dt>${copy.bidAmount}</dt><dd>${formatMoney(simulated.bidInCents)}</dd></div>
            <div class="figure-item"><dt>${copy.pocketCeiling}</dt><dd>${formatMoney(plan.pocketCeilingInCents)}</dd></div>
            <div class="figure-item"><dt>${copy.pocketBidLimit}</dt><dd>${formatMoney(plan.pocketBidLimitInCents)}</dd></div>
            <div class="figure-item"><dt>${copy.ceiling}</dt><dd>${formatMoney(plan.groupBidCeilingInCents)}</dd></div>
          </dl>
          <p class="muted">${bindingLabel(plan.bindingLimit)}</p>
          <table class="sheet">
            <thead>
              <tr>
                <th scope="col">${copy.member}</th>
                <th class="number" scope="col">${copy.shareMode}</th>
                <th class="number" scope="col">${copy.bidAmount}</th>
                <th class="number" scope="col">${copy.cashBeforeSale}</th>
                <th class="number" scope="col">${copy.profitShare}</th>
                <th class="number" scope="col">${copy.shortfall}</th>
              </tr>
            </thead>
            <tbody>
              ${plan.members.map(
                (member, index) =>
                  markup`<tr>
                    <th scope="row">${copy.member} ${index + 1}</th>
                    <td class="number" data-label="${copy.shareMode}">${formatPercent(plan.sharesInBasisPoints[index] ?? null)}</td>
                    <td class="number" data-label="${copy.bidAmount}">${formatMoney(member.bidShareInCents)}</td>
                    <td class="number" data-label="${copy.cashBeforeSale}">${formatMoney(member.cashBeforeSaleInCents)}</td>
                    <td class="number" data-label="${copy.profitShare}">${formatMoney(member.profitShareInCents)}</td>
                    <td class="number" data-label="${copy.shortfall}">${formatMoney(member.shortfallInCents)}</td>
                  </tr>`,
              )}
            </tbody>
          </table>`
    }
  </section>`;
}

type SimulationForm = {
  rows: readonly SimulationRow[];
  shareMode: ShareMode;
};

export type SimulationRow = {
  contribution: string;
  share: string;
};
