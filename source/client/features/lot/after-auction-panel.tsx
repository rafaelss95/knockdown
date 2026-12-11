import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import {
  afterAuctionStepLabel,
  afterAuctionStepText,
  copy,
  resaleDocumentLabel,
} from '#source/client/copy.ts';
import { formatCalendarDate } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { resaleChecklist } from '#source/domain/after-auction.ts';

export function AfterAuctionPanel(props: AfterAuctionPanelProps): ReactNode {
  return props.view.afterAuction ? (
    <section aria-labelledby="after-auction-title" className="panel">
      <h2 id="after-auction-title">{copy.afterAuction}</h2>
      <ol className="stack">
        {props.view.afterAuction.map((entry) => (
          <li key={contentKey(entry)}>
            <p className="step-title">
              {afterAuctionStepLabel(entry.step)}
              {entry.dueOn ? (
                <>
                  {' '}
                  <span className="badge">
                    {copy.dueOn} {formatCalendarDate(entry.dueOn)}
                  </span>
                </>
              ) : null}
            </p>
            <p className="muted">{afterAuctionStepText(entry.step)}</p>
          </li>
        ))}
      </ol>
      <h3>{copy.resaleChecklist}</h3>
      <ul className="stack">
        {resaleChecklist().map((document) => (
          <li key={document}>{resaleDocumentLabel(document)}</li>
        ))}
      </ul>
      <p className="muted">{copy.afterAuctionNote}</p>
    </section>
  ) : null;
}

type AfterAuctionPanelProps = {
  view: LotPageView;
};
