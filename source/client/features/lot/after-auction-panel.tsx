import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import {
  afterAuctionStepLabel,
  afterAuctionStepText,
  copy,
  resaleDocumentLabel,
} from '#source/client/copy.ts';
import { Badge, BadgeTone } from '#source/client/design-system/badge.tsx';
import { Space } from '#source/client/design-system/layout.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import {
  Paragraph,
  Subheading,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
import { formatCalendarDate } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import { resaleChecklist } from '#source/domain/after-auction.ts';

export function AfterAuctionPanel(props: AfterAuctionPanelProps): ReactNode {
  return props.view.afterAuction ? (
    <Panel look={PanelStyle.PLAIN} title={copy.afterAuction}>
      <List gap={Space.LARGE}>
        {props.view.afterAuction.map((entry) => (
          <ListItem key={contentKey(entry)}>
            <Paragraph size={TextSize.BODY} weight={TextWeight.SEMIBOLD}>
              {afterAuctionStepLabel(entry.step)}
              {entry.dueOn ? (
                <>
                  {' '}
                  <Badge tone={BadgeTone.NEUTRAL}>
                    {copy.dueOn} {formatCalendarDate(entry.dueOn)}
                  </Badge>
                </>
              ) : null}
            </Paragraph>
            <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
              {afterAuctionStepText(entry.step)}
            </Paragraph>
          </ListItem>
        ))}
      </List>
      <Subheading>{copy.resaleChecklist}</Subheading>
      <List gap={Space.LARGE}>
        {resaleChecklist().map((document) => (
          <ListItem key={document}>{resaleDocumentLabel(document)}</ListItem>
        ))}
      </List>
      <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
        {copy.afterAuctionNote}
      </Paragraph>
    </Panel>
  ) : null;
}

type AfterAuctionPanelProps = {
  view: LotPageView;
};
