import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import { Badge } from '#source/client/design-system/badge';
import { Space } from '#source/client/design-system/layout';
import { List } from '#source/client/design-system/list';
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
import { screenCopy } from '#source/client/texts/screen-copy';
import { afterAuctionStepText } from '#source/client/texts/task-texts';
import { resaleChecklist } from '#source/domain/after-auction';

export function AfterAuctionPanel(props: AfterAuctionPanelProps): ReactNode {
  return props.view.afterAuction ? (
    <Panel look={PanelLook.PLAIN} title={screenCopy.checklist.afterAuction}>
      <List.Root gap={Space.LARGE}>
        {props.view.afterAuction.map((entry) => (
          <List.Item key={contentKey(entry)}>
            <Paragraph size={TextSize.BODY} weight={TextWeight.SEMIBOLD}>
              {afterAuctionStepLabel(entry.step)}
              {entry.dueOn == null ? null : (
                <>
                  {' '}
                  <Badge tone={Tone.NEUTRAL}>
                    {screenCopy.debt.dueOn} {formatCalendarDate(entry.dueOn)}
                  </Badge>
                </>
              )}
            </Paragraph>
            <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
              {afterAuctionStepText(entry.step)}
            </Paragraph>
          </List.Item>
        ))}
      </List.Root>
      <Subheading>{screenCopy.checklist.resale}</Subheading>
      <List.Root gap={Space.LARGE}>
        {resaleChecklist.map((document) => (
          <List.Item key={document}>{resaleDocumentLabel(document)}</List.Item>
        ))}
      </List.Root>
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {screenCopy.checklist.afterAuctionNote}
      </Paragraph>
    </Panel>
  ) : null;
}

type AfterAuctionPanelProps = { view: LotPageView };
