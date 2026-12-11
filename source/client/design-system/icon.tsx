import type { ReactNode } from 'react';

export enum IconKind {
  ALERT = 'alert',
  ARCHIVE = 'archive',
  AREA = 'area',
  ARROW_LEFT = 'arrow-left',
  ARROW_RIGHT = 'arrow-right',
  ARROW_UP_RIGHT = 'arrow-up-right',
  BATH = 'bath',
  BED = 'bed',
  BOOK = 'book',
  CHAIN = 'chain',
  CHECK = 'check',
  CHEVRON_DOWN = 'chevron-down',
  CHEVRON_RIGHT = 'chevron-right',
  CLOSE = 'close',
  DASHED = 'dashed',
  DISCOUNT = 'discount',
  DOWNLOAD = 'download',
  FILE = 'file',
  FILE_UP = 'file-up',
  FILTER = 'filter',
  FLOOR = 'floor',
  GRID = 'grid',
  GRIP = 'grip',
  HAMMER = 'hammer',
  HELP = 'help',
  HISTORY = 'history',
  HOUSE = 'house',
  IMAGE_OFF = 'image-off',
  INFORMATION = 'information',
  LINK = 'link',
  LIST = 'list',
  LIST_CHECKS = 'list-checks',
  LOG_OUT = 'log-out',
  MAIL_PLUS = 'mail-plus',
  MAP = 'map',
  MONITOR = 'monitor',
  MOON = 'moon',
  NUMBER = 'number',
  PARKING = 'parking',
  PAUSE = 'pause',
  PEN = 'pen',
  PLUS = 'plus',
  RESET = 'reset',
  SEARCH = 'search',
  STOP = 'stop',
  SUN = 'sun',
  TRASH = 'trash',
  TRENDING_DOWN = 'trending-down',
  TRIANGLE = 'triangle',
  TROPHY = 'trophy',
  UPLOAD = 'upload',
  USERS = 'users',
  WIFI_OFF = 'wifi-off',
}

export enum IconTone {
  HIGHLIGHT = 'highlight',
  SOFT = 'soft',
}

export function Icon(props: IconProps): ReactNode {
  return (
    <svg aria-hidden="true" className="icon" data-tone={props.tone} viewBox="0 0 24 24">
      <path d={iconPath(props.kind)} />
    </svg>
  );
}

function iconPath(kind: IconKind): string {
  switch (kind) {
    case IconKind.ALERT:
      return 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 8L12 12M12 16L12.01 16';
    case IconKind.ARCHIVE:
      return 'M3 3h18v5H3zM4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4';
    case IconKind.AREA:
      return 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5';
    case IconKind.ARROW_LEFT:
      return 'M12 19l-7-7 7-7M19 12H5';
    case IconKind.ARROW_RIGHT:
      return 'M5 12h14M12 5l7 7-7 7';
    case IconKind.ARROW_UP_RIGHT:
      return 'M7 7h10v10M7 17 17 7';
    case IconKind.BATH:
      return 'M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2';
    case IconKind.BED:
      return 'M3 19V6M3 15h18M21 19v-6a3 3 0 0 0-3-3h-8v5M9 11a2 2 0 1 1-4 0a2 2 0 1 1 4 0';
    case IconKind.BOOK:
      return 'M12 5v16M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z';
    case IconKind.CHAIN:
      return 'M11 6l1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13M13 18l-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11M9 15l6-6';
    case IconKind.CHECK:
      return 'M20 6 9 17l-5-5';
    case IconKind.CHEVRON_DOWN:
      return 'M6 9l6 6 6-6';
    case IconKind.CHEVRON_RIGHT:
      return 'M9 18l6-6-6-6';
    case IconKind.CLOSE:
      return 'M18 6 6 18M6 6l12 12';
    case IconKind.DASHED:
      return 'M10.1 2.182a10 10 0 0 1 3.8 0M13.9 21.818a10 10 0 0 1-3.8 0M17.609 3.721a10 10 0 0 1 2.69 2.7M2.182 13.9a10 10 0 0 1 0-3.8M20.279 17.609a10 10 0 0 1-2.7 2.69M21.818 10.1a10 10 0 0 1 0 3.8M3.721 6.391a10 10 0 0 1 2.7-2.69M6.391 20.279a10 10 0 0 1-2.69-2.7';
    case IconKind.DISCOUNT:
      return 'M19 5 5 19M9.5 7a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M19.5 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0';
    case IconKind.DOWNLOAD:
      return 'M12 15V3M7 10l5 5 5-5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4';
    case IconKind.FILE:
      return 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M10 9H8M16 13H8M16 17H8';
    case IconKind.FILE_UP:
      return 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M12 12v6M15 15l-3-3-3 3';
    case IconKind.FILTER:
      return 'M4 5h16l-6 7v6l-4 2v-8z';
    case IconKind.FLOOR:
      return 'M5 21V4h10v17M15 9h4v12M3 21h18M8 8h4M8 12h4M8 16h4';
    case IconKind.GRID:
      return 'M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z';
    case IconKind.GRIP:
      return 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01';
    case IconKind.HAMMER:
      return 'M15 12l-9.373 9.373a1 1 0 0 1-3.001-3L12 9M18 15l4-4M21.5 11.5l-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5';
    case IconKind.HELP:
      return 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5M12 17h.01';
    case IconKind.HISTORY:
      return 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2';
    case IconKind.HOUSE:
      return 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6';
    case IconKind.IMAGE_OFF:
      return 'M2 2L22 22M10.41 10.41a2 2 0 1 1-2.83-2.83M13.5 13.5L6 21M18 12L21 15M3.59 3.59A2 2 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59M21 15V5a2 2 0 0 0-2-2H9';
    case IconKind.INFORMATION:
      return 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 16v-4M12 8h.01';
    case IconKind.LINK:
      return 'M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6';
    case IconKind.LIST:
      return 'M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13';
    case IconKind.LIST_CHECKS:
      return 'M13 5h8M13 12h8M13 19h8M3 17l2 2 4-4M3 7l2 2 4-4';
    case IconKind.LOG_OUT:
      return 'M16 17l5-5-5-5M21 12H9M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4';
    case IconKind.MAIL_PLUS:
      return 'M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8M22 7l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7M19 16v6M16 19h6';
    case IconKind.MAP:
      return 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0';
    case IconKind.MONITOR:
      return 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2zM8 21L16 21M12 17L12 21';
    case IconKind.MOON:
      return 'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401';
    case IconKind.NUMBER:
      return 'M5 9h14M5 15h14M10 4 8 20M16 4l-2 16';
    case IconKind.PARKING:
      return 'M4 17v-4l2-5h12l2 5v4zM7 17v2M17 17v2M4 13h16';
    case IconKind.PAUSE:
      return 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M10 15L10 9M14 15L14 9';
    case IconKind.PEN:
      return 'M13 21h8M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z';
    case IconKind.PLUS:
      return 'M5 12h14M12 5v14';
    case IconKind.RESET:
      return 'M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4';
    case IconKind.SEARCH:
      return 'M21 21l-4.34-4.34M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0';
    case IconKind.STOP:
      return 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M15 9l-6 6M9 9l6 6';
    case IconKind.SUN:
      return 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41';
    case IconKind.TRASH:
      return 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6';
    case IconKind.TRENDING_DOWN:
      return 'M16 17h6v-6M22 17l-8.5-8.5-5 5L2 7';
    case IconKind.TRIANGLE:
      return 'M21.73 18l-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01';
    case IconKind.TROPHY:
      return 'M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3M4 22h16M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1zM6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3';
    case IconKind.UPLOAD:
      return 'M12 3v12M17 8l-5-5-5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4';
    case IconKind.USERS:
      return 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0';
    case IconKind.WIFI_OFF:
      return 'M12 20h.01M8.5 16.429a5 5 0 0 1 7 0M5 12.859a10 10 0 0 1 5.17-2.69M19 12.859a10 10 0 0 0-2.007-1.523M2 8.82a15 15 0 0 1 4.177-2.643M22 8.82a15 15 0 0 0-11.288-3.764M2 2l20 20';
  }
}

type IconProps = {
  kind: IconKind;
  tone?: IconTone | undefined;
};
