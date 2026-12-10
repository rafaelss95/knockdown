import type { JSX } from "@solidjs/web";

export enum SkeletonVariant {
  CARD = "card",
  LIST = "list",
  PAGE = "page",
}

export function Skeleton(props: SkeletonProps): JSX.Element {
  switch (props.variant ?? SkeletonVariant.LIST) {
    case SkeletonVariant.CARD: {
      return (
        <div class="card">
          <div class="skeleton" />
          <div class="skeleton" />
        </div>
      );
    }
    case SkeletonVariant.LIST: {
      return (
        <div class="stack">
          <div class="card">
            <div class="skeleton" />
            <div class="skeleton" />
          </div>
          <div class="card">
            <div class="skeleton" />
            <div class="skeleton" />
          </div>
        </div>
      );
    }
    case SkeletonVariant.PAGE: {
      return (
        <div class="stack">
          <div class="skeleton" />
          <div class="skeleton" />
          <div class="skeleton" />
          <div class="skeleton" />
        </div>
      );
    }
  }
}

type SkeletonProps = {
  variant?: SkeletonVariant;
};
