import type { JSX } from "@solidjs/web";

export enum IconKind {
  AREA = "area",
  BATH = "bath",
  BED = "bed",
  CLOSE = "close",
  DISCOUNT = "discount",
  FILTER = "filter",
  FLOOR = "floor",
  GRID = "grid",
  HOUSE = "house",
  LINK = "link",
  LIST = "list",
  MAP = "map",
  NUMBER = "number",
  PARKING = "parking",
  RESET = "reset",
}

export function Icon(props: IconProps): JSX.Element {
  return (
    <svg aria-hidden="true" class="icon" viewBox="0 0 24 24">
      <path d={iconPath(props.kind)} />
    </svg>
  );
}

function iconPath(kind: IconKind): string {
  switch (kind) {
    case IconKind.AREA: {
      return "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5";
    }
    case IconKind.BATH: {
      return "M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2";
    }
    case IconKind.BED: {
      return "M3 19V6M3 15h18M21 19v-6a3 3 0 0 0-3-3h-8v5M9 11a2 2 0 1 1-4 0a2 2 0 1 1 4 0";
    }
    case IconKind.CLOSE: {
      return "M6 6l12 12M18 6 6 18";
    }
    case IconKind.DISCOUNT: {
      return "M19 5 5 19M9.5 7a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M19.5 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0";
    }
    case IconKind.FILTER: {
      return "M4 5h16l-6 7v6l-4 2v-8z";
    }
    case IconKind.FLOOR: {
      return "M5 21V4h10v17M15 9h4v12M3 21h18M8 8h4M8 12h4M8 16h4";
    }
    case IconKind.GRID: {
      return "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z";
    }
    case IconKind.HOUSE: {
      return "M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6";
    }
    case IconKind.LINK: {
      return "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5";
    }
    case IconKind.LIST: {
      return "M4 6h16M4 12h16M4 18h16";
    }
    case IconKind.MAP: {
      return "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM14.5 10a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0";
    }
    case IconKind.NUMBER: {
      return "M5 9h14M5 15h14M10 4 8 20M16 4l-2 16";
    }
    case IconKind.PARKING: {
      return "M4 17v-4l2-5h12l2 5v4zM7 17v2M17 17v2M4 13h16";
    }
    case IconKind.RESET: {
      return "M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4";
    }
  }
}

type IconProps = {
  kind: IconKind;
};
