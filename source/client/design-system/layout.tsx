import type { ReactNode } from 'react';
import { createElement } from 'react';
import '#source/client/design-system/layout.css';

export enum Space {
  LARGE = 'large',
  MEDIUM = 'medium',
  NONE = 'none',
  SMALL = 'small',
  XLARGE = 'xlarge',
  XSMALL = 'xsmall',
  XXSMALL = 'xxsmall',
}

export enum Direction {
  COLUMN = 'column',
  ROW = 'row',
}

export enum Alignment {
  BASELINE = 'baseline',
  CENTER = 'center',
  END = 'end',
  START = 'start',
}

export enum Justification {
  BETWEEN = 'between',
  END = 'end',
}

export enum StackElement {
  ASIDE = 'aside',
  DIV = 'div',
  HEADER = 'header',
  SECTION = 'section',
}

export enum StackWidth {
  READING = 'reading',
}

export enum SmallScreenLayout {
  COLUMN = 'column',
  FILL = 'fill',
}

export function Stack(props: StackProps): ReactNode {
  return createElement(
    props.element ?? StackElement.DIV,
    {
      'aria-label': props.label,
      className: 'stack',
      'data-align': props.align,
      'data-direction': props.direction ?? Direction.COLUMN,
      'data-gap': props.gap ?? Space.MEDIUM,
      'data-grow': props.isGrowing === true ? 'true' : undefined,
      'data-justify': props.justify,
      'data-print': props.isPrintHidden === true ? 'hidden' : undefined,
      'data-raised': props.isRaised === true ? 'true' : undefined,
      'data-small-screen': props.smallScreenLayout,
      'data-width': props.width,
      'data-wrap': props.isWrapped === true ? 'true' : undefined,
    },
    props.children,
  );
}

export function Columns(props: ColumnsProps): ReactNode {
  return (
    <div className="columns" data-main={props.isMainWide === true ? 'wide' : undefined}>
      {props.main}
      {props.side}
    </div>
  );
}

export function Grid(props: GridProps): ReactNode {
  return <div className="grid">{props.children}</div>;
}

type StackProps = {
  align?: Alignment | undefined;
  children: ReactNode;
  direction?: Direction | undefined;
  element?: StackElement | undefined;
  gap?: Space | undefined;
  isGrowing?: boolean | undefined;
  isPrintHidden?: boolean | undefined;
  isRaised?: boolean | undefined;
  isWrapped?: boolean | undefined;
  justify?: Justification | undefined;
  label?: string | undefined;
  smallScreenLayout?: SmallScreenLayout | undefined;
  width?: StackWidth | undefined;
};

type GridProps = { children: ReactNode };

type ColumnsProps = { isMainWide?: boolean | undefined; main: ReactNode; side: ReactNode };
