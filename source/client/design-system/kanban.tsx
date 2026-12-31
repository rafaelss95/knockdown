import type { ReactNode, RefObject } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { useCallback, useState } from 'react';
import {
  Alignment,
  Direction,
  Justification,
  Space,
  Stack,
} from '#source/client/design-system/layout';
import '#source/client/design-system/kanban.css';
import { noop } from '#source/client/design-system/noop';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import {
  Heading,
  HeadingLevel,
  Paragraph,
  Text,
  TextSize,
  TextWeight,
} from '#source/client/design-system/typography';

enum MotionAxis {
  LEFT = 'x',
  TOP = 'y',
}

const NEAR_END_IN_PIXELS = 400;
const SCROLLING_OVERFLOW = /auto|scroll/u;
const cardTransition = { duration: 0.18, ease: 'easeOut' } as const;
const liftedCard = { opacity: 1, rotate: 2, scale: 1.04 } as const;
const restingPlace = { [MotionAxis.LEFT]: 0, [MotionAxis.TOP]: 0 } as const satisfies Record<
  MotionAxis,
  number
>;
const restingCard = { ...restingPlace, opacity: 1, rotate: 0, scale: 1 } as const;
const followAxes = {
  [MotionAxis.LEFT]: { duration: 0 },
  [MotionAxis.TOP]: { duration: 0 },
} as const satisfies Record<MotionAxis, object>;
const followTransition = { ...cardTransition, ...followAxes } as const;
const settleSpring = { damping: 28, stiffness: 420, type: 'spring' } as const;
const settleAxes = {
  [MotionAxis.LEFT]: settleSpring,
  [MotionAxis.TOP]: settleSpring,
} as const satisfies Record<MotionAxis, object>;
const settleTransition = { ...cardTransition, ...settleAxes } as const;

export function Kanban(props: KanbanProps): ReactNode {
  return (
    <div className="board" data-dragging={props.isDragging ? 'true' : undefined} data-part="board">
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
      data-part="board-column"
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
            tone={props.isHighlighted === true ? Tone.SUCCESS : Emphasis.SOFT}
            weight={TextWeight.SEMIBOLD}
          >
            {props.label}
          </Heading>
          <Text isNumeric size={TextSize.TINY} tone={Emphasis.SOFT}>
            {String(props.count)}
          </Text>
        </Stack>
        <Paragraph size={TextSize.TINY} tone={Emphasis.FAINT}>
          {props.note}
        </Paragraph>
      </Stack>
      <div className="lane-body">{props.children}</div>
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

export function KanbanEnd(props: KanbanEndProps): ReactNode {
  const { onReached } = props;
  const watch = useCallback(
    (end: HTMLDivElement) => {
      if (typeof IntersectionObserver !== 'function') {
        return noop;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            onReached();
          }
        },
        { root: scrollerOf(end), rootMargin: `0px 0px ${String(NEAR_END_IN_PIXELS)}px` },
      );
      observer.observe(end);
      return (): void => {
        observer.unobserve(end);
      };
    },
    [onReached],
  );
  return <div className="cards-end" ref={watch} />;
}

function scrollerOf(element: HTMLElement): HTMLElement | null {
  let scroller = element.parentElement;
  while (scroller != null && !SCROLLING_OVERFLOW.test(getComputedStyle(scroller).overflowY)) {
    scroller = scroller.parentElement;
  }
  return scroller;
}

export function cardHandle(cardId: string): RefObject<HTMLElement | null> {
  return {
    get current(): HTMLElement | null {
      return document.querySelector<HTMLElement>(
        `[data-card="${cardId}"]:not([data-leaving]) .card-handle`,
      );
    },
  };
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
      <Text size={TextSize.TINY} tone={Emphasis.SOFT}>
        {props.label}
      </Text>
    </motion.li>
  );
}

export function KanbanCard(props: KanbanCardProps): ReactNode {
  const isPresent = useIsPresent();
  const [heldOffset, setHeldOffset] = useState(props.dragOffset);
  if (isPresent && heldOffset !== props.dragOffset) {
    setHeldOffset(props.dragOffset);
  }
  const isDragged = heldOffset != null;
  return (
    <motion.li
      animate={isDragged ? liftedTo(heldOffset) : restingCard}
      aria-busy={props.isBusy ? 'true' : 'false'}
      className="card"
      data-card={props.cardId}
      data-dragging={isDragged ? 'true' : undefined}
      data-leaving={isPresent ? undefined : 'true'}
      data-part="board-card"
      data-tone={props.isHighlighted ? 'success' : undefined}
      exit={{ opacity: 0, scale: 0.96 }}
      initial={props.isArriving ? { opacity: 0, scale: 0.96 } : false}
      layout="position"
      transition={isDragged ? followTransition : settleTransition}
    >
      {props.children}
    </motion.li>
  );
}

function liftedTo(offset: KanbanOffset): LiftedCard {
  return { ...liftedCard, [MotionAxis.LEFT]: offset.left, [MotionAxis.TOP]: offset.top };
}

type KanbanCardProps = {
  cardId: string;
  children: ReactNode;
  dragOffset: KanbanOffset | null;
  isArriving: boolean;
  isBusy: boolean;
  isHighlighted: boolean;
};

type KanbanCardsProps = { children: ReactNode };

type KanbanColumnProps = {
  children: ReactNode;
  columnId: string;
  count: number;
  isDropTarget: boolean;
  isHighlighted?: boolean | undefined;
  label: string;
  note: string;
};

type KanbanEndProps = { onReached: () => void };

type KanbanOffset = { left: number; top: number };

type KanbanProps = { children: ReactNode; isDragging: boolean };

type KanbanSlotProps = { label: string };

type LiftedCard = {
  [MotionAxis.LEFT]: number;
  [MotionAxis.TOP]: number;
  opacity: number;
  rotate: number;
  scale: number;
};
