import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { Badge } from '#source/client/design-system/badge';
import { Space } from '#source/client/design-system/layout';
import { List, ListItem } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import {
  Paragraph,
  Subheading,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';
import { formatCalendarDate } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import { afterAuctionStepLabel, resaleDocumentLabel } from '#source/client/texts/lot-labels';
import { afterAuctionStepText } from '#source/client/texts/sentences';
import { resaleChecklist } from '#source/domain/after-auction';

export function AfterAuctionPanel(props: AfterAuctionPanelProps): ReactNode {
  return props.view.afterAuction ? (
    <Panel look={PanelLook.PLAIN} title={copy.checklist.afterAuction}>
      <List gap={Space.LARGE}>
        {props.view.afterAuction.map((entry) => (
          <ListItem key={contentKey(entry)}>
            <Paragraph size={TextSize.BODY} weight={TextWeight.SEMIBOLD}>
              {afterAuctionStepLabel(entry.step)}
              {entry.dueOn != null ? (
                <>
                  {' '}
                  <Badge tone={Tone.NEUTRAL}>
                    {copy.debt.dueOn} {formatCalendarDate(entry.dueOn)}
                  </Badge>
                </>
              ) : null}
            </Paragraph>
            <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
              {afterAuctionStepText(entry.step)}
            </Paragraph>
          </ListItem>
        ))}
      </List>
      <Subheading>{copy.checklist.resale}</Subheading>
      <List gap={Space.LARGE}>
        {resaleChecklist.map((document) => (
          <ListItem key={document}>{resaleDocumentLabel(document)}</ListItem>
        ))}
      </List>
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {copy.checklist.afterAuctionNote}
      </Paragraph>
    </Panel>
  ) : null;
}

type AfterAuctionPanelProps = { view: LotPageView };
