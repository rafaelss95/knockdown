import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import '#source/client/design-system/kanban.css';

const cardTransition = { duration: 0.18, ease: 'easeOut' } as const;
const liftedCard = { opacity: 1, rotate: 2, scale: 1.04 } as const;
const restingCard = { opacity: 1, rotate: 0, scale: 1, x: 0, y: 0 } as const;
const followTransition = { ...cardTransition, x: { duration: 0 }, y: { duration: 0 } } as const;
const settleSpring = { damping: 28, stiffness: 420, type: 'spring' } as const;
const settleTransition = { ...cardTransition, x: settleSpring, y: settleSpring } as const;

export function Kanban(props: KanbanProps): ReactNode {
  return (
    <div className="board" data-dragging={props.isDragging ? 'true' : undefined}>
      {props.children}
    </div>
  );
}

export function KanbanColumn(props: KanbanColumnProps): ReactNode {
  return (
    <section
      className="board-column"
      data-column={props.columnId}
      data-drop-target={props.isDropTarget ? 'true' : undefined}
    >
      <Stack gap={Space.XXSMALL}>
        <Stack
          align={Alignment.CENTER}
          direction={Direction.ROW}
          gap={Space.SMALL}
          justify={Justification.BETWEEN}
        >
          <Heading
            isLabel
            level={HeadingLevel.TWO}
            size={TextSize.TINY}
            tone={props.isHighlighted === true ? TextTone.SUCCESS : TextTone.SOFT}
            weight={TextWeight.SEMIBOLD}
          >
            {props.label}
          </Heading>
          <Text isNumeric size={TextSize.TINY} tone={TextTone.SOFT}>
            {String(props.count)}
          </Text>
        </Stack>
        <Paragraph size={TextSize.TINY} tone={TextTone.FAINT}>
          {props.note}
        </Paragraph>
      </Stack>
      {props.children}
    </section>
  );
}

export function KanbanCards(props: KanbanCardsProps): ReactNode {
  return (
    <ul className="cards">
      <AnimatePresence initial={false}>{props.children}</AnimatePresence>
    </ul>
  );
}

export function KanbanSlot(props: KanbanSlotProps): ReactNode {
  return (
    <motion.li
      animate={{ opacity: 1 }}
      aria-hidden="true"
      className="card-slot"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      transition={cardTransition}
    >
      <Text size={TextSize.TINY} tone={TextTone.SOFT}>
        {props.label}
      </Text>
    </motion.li>
  );
}

export function KanbanCard(props: KanbanCardProps): ReactNode {
  const isDragged = props.dragOffset != null;
  return (
    <motion.li
      animate={isDragged ? { ...liftedCard, ...props.dragOffset } : restingCard}
      aria-busy={props.isBusy ? 'true' : 'false'}
      className="card"
      data-card={props.cardId}
      data-dragging={isDragged ? 'true' : undefined}
      data-tone={props.isHighlighted ? 'success' : undefined}
      exit={{ opacity: 0, scale: 0.96 }}
      initial={{ opacity: 0, scale: 0.96 }}
      layout="position"
      transition={isDragged ? followTransition : settleTransition}
    >
      {props.children}
    </motion.li>
  );
}

type KanbanProps = { readonly children: ReactNode; readonly isDragging: boolean };

type KanbanColumnProps = {
  readonly children: ReactNode;
  readonly columnId: string;
  readonly count: number;
  readonly isDropTarget: boolean;
  readonly isHighlighted?: boolean | undefined;
  readonly label: string;
  readonly note: string;
};

type KanbanCardsProps = { readonly children: ReactNode };

type KanbanSlotProps = { readonly label: string };

type KanbanCardProps = {
  readonly cardId: string;
  readonly children: ReactNode;
  readonly dragOffset: KanbanOffset | null;
  readonly isBusy: boolean;
  readonly isHighlighted: boolean;
};

type KanbanOffset = { readonly x: number; readonly y: number };
