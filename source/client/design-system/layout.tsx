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
  XXLARGE = 'xxlarge',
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
  STRETCH = 'stretch',
}

export enum Justification {
  BETWEEN = 'between',
  CENTER = 'center',
  END = 'end',
  START = 'start',
}

export enum StackElement {
  ARTICLE = 'article',
  ASIDE = 'aside',
  DIV = 'div',
  FOOTER = 'footer',
  HEADER = 'header',
  SECTION = 'section',
}

export enum ColumnSize {
  LARGE = 'large',
  MEDIUM = 'medium',
  SMALL = 'small',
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
      'aria-labelledby': props.labelledBy,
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
      role: props.isGroup === true ? 'group' : undefined,
    },
    props.children,
  );
}

export function Columns(props: ColumnsProps): ReactNode {
  return (
    <div className="columns">
      {props.main}
      {props.side}
    </div>
  );
}

export function Grid(props: GridProps): ReactNode {
  return (
    <div className="grid" data-columns={props.columnSize} data-gap={props.gap ?? Space.MEDIUM}>
      {props.children}
    </div>
  );
}

type StackProps = {
  readonly align?: Alignment | undefined;
  readonly children: ReactNode;
  readonly direction?: Direction | undefined;
  readonly element?: StackElement | undefined;
  readonly gap?: Space | undefined;
  readonly isGroup?: boolean | undefined;
  readonly isGrowing?: boolean | undefined;
  readonly isPrintHidden?: boolean | undefined;
  readonly isRaised?: boolean | undefined;
  readonly isWrapped?: boolean | undefined;
  readonly justify?: Justification | undefined;
  readonly label?: string | undefined;
  readonly labelledBy?: string | undefined;
  readonly smallScreenLayout?: SmallScreenLayout | undefined;
  readonly width?: StackWidth | undefined;
};

type GridProps = {
  readonly children: ReactNode;
  readonly columnSize: ColumnSize;
  readonly gap?: Space | undefined;
};

type ColumnsProps = { readonly main: ReactNode; readonly side: ReactNode };
