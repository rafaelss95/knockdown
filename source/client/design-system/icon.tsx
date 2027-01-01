import type { ReactNode } from 'react';
import '#source/client/design-system/icon.css';
import type { TextColor } from '#source/client/design-system/tone';

export function AlertIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 8L12 12M12 16L12.01 16"
      tone={props.tone}
    />
  );
}

export function ArchiveIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M3 3h18a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"
      tone={props.tone}
    />
  );
}

export function ArchiveRestoreIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M3 3h18a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M4 8v11a2 2 0 0 0 2 2h2M20 8v11a2 2 0 0 1-2 2h-2M9 15l3-3l3 3M12 12v9"
      tone={props.tone}
    />
  );
}

export function ArrowLeftIcon(props: IconProps): ReactNode {
  return <IconPath path="M12 19l-7-7 7-7M19 12H5" tone={props.tone} />;
}

export function ArrowRightIcon(props: IconProps): ReactNode {
  return <IconPath path="M5 12h14M12 5l7 7-7 7" tone={props.tone} />;
}

export function ArrowUpRightIcon(props: IconProps): ReactNode {
  return <IconPath path="M7 7h10v10M7 17 17 7" tone={props.tone} />;
}

export function BellIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"
      tone={props.tone}
    />
  );
}

export function BookIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M12 5v16M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"
      tone={props.tone}
    />
  );
}

export function CheckIcon(props: IconProps): ReactNode {
  return <IconPath path="M20 6 9 17l-5-5" tone={props.tone} />;
}

export function ChevronDownIcon(props: IconProps): ReactNode {
  return <IconPath path="M6 9l6 6 6-6" tone={props.tone} />;
}

export function ChevronRightIcon(props: IconProps): ReactNode {
  return <IconPath path="M9 18l6-6-6-6" tone={props.tone} />;
}

export function CircleDotIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"
      tone={props.tone}
    />
  );
}

export function CloseIcon(props: IconProps): ReactNode {
  return <IconPath path="M18 6 6 18M6 6l12 12" tone={props.tone} />;
}

export function DashedIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M10.1 2.182a10 10 0 0 1 3.8 0M13.9 21.818a10 10 0 0 1-3.8 0M17.609 3.721a10 10 0 0 1 2.69 2.7M2.182 13.9a10 10 0 0 1 0-3.8M20.279 17.609a10 10 0 0 1-2.7 2.69M21.818 10.1a10 10 0 0 1 0 3.8M3.721 6.391a10 10 0 0 1 2.7-2.69M6.391 20.279a10 10 0 0 1-2.69-2.7"
      tone={props.tone}
    />
  );
}

export function DiscountIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M19 5 5 19M9.5 7a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M19.5 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0"
      tone={props.tone}
    />
  );
}

export function DownloadIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M12 15V3M7 10l5 5 5-5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
      tone={props.tone}
    />
  );
}

export function FileIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M10 9H8M16 13H8M16 17H8"
      tone={props.tone}
    />
  );
}

export function FileUpIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M12 12v6M15 15l-3-3-3 3"
      tone={props.tone}
    />
  );
}

export function GridIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z"
      tone={props.tone}
    />
  );
}

export function GripIcon(props: IconProps): ReactNode {
  return (
    <IconPath path="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" tone={props.tone} />
  );
}

export function HammerIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M15 12l-9.373 9.373a1 1 0 0 1-3.001-3L12 9M18 15l4-4M21.5 11.5l-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"
      tone={props.tone}
    />
  );
}

export function HistoryIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2"
      tone={props.tone}
    />
  );
}

export function ImageOffIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M2 2L22 22M10.41 10.41a2 2 0 1 1-2.83-2.83M13.5 13.5L6 21M18 12L21 15M3.59 3.59A2 2 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59M21 15V5a2 2 0 0 0-2-2H9"
      tone={props.tone}
    />
  );
}

export function InformationIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 16L12 12M12 8L12.01 8"
      tone={props.tone}
    />
  );
}

export function KanbanIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 7v7M12 7v4M16 7v9"
      tone={props.tone}
    />
  );
}

export function LinkIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"
      tone={props.tone}
    />
  );
}

export function ListChecksIcon(props: IconProps): ReactNode {
  return <IconPath path="M13 5h8M13 12h8M13 19h8M3 17l2 2 4-4M3 7l2 2 4-4" tone={props.tone} />;
}

export function ListIcon(props: IconProps): ReactNode {
  return <IconPath path="M3 5h.01M3 12h.01M3 19h.01M8 5h13M8 12h13M8 19h13" tone={props.tone} />;
}

export function LogOutIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M16 17l5-5-5-5M21 12H9M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
      tone={props.tone}
    />
  );
}

export function MailPlusIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8M22 7l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7M19 16v6M16 19h6"
      tone={props.tone}
    />
  );
}

export function MapIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"
      tone={props.tone}
    />
  );
}

export function MoonIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"
      tone={props.tone}
    />
  );
}

export function MoreIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M11 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"
      tone={props.tone}
    />
  );
}

export function NumberIcon(props: IconProps): ReactNode {
  return <IconPath path="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16" tone={props.tone} />;
}

export function PauseIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M10 15L10 9M14 15L14 9"
      tone={props.tone}
    />
  );
}

export function PenIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M13 21h8M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"
      tone={props.tone}
    />
  );
}

export function PlusIcon(props: IconProps): ReactNode {
  return <IconPath path="M5 12h14M12 5v14" tone={props.tone} />;
}

export function ResetIcon(props: IconProps): ReactNode {
  return <IconPath path="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" tone={props.tone} />;
}

export function SearchIcon(props: IconProps): ReactNode {
  return (
    <IconPath path="M21 21l-4.34-4.34M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0" tone={props.tone} />
  );
}

export function StopIcon(props: IconProps): ReactNode {
  return (
    <IconPath path="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M15 9l-6 6M9 9l6 6" tone={props.tone} />
  );
}

export function SunIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
      tone={props.tone}
    />
  );
}

export function TrashIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"
      tone={props.tone}
    />
  );
}

export function TrendingDownIcon(props: IconProps): ReactNode {
  return <IconPath path="M16 17h6v-6M22 17l-8.5-8.5-5 5L2 7" tone={props.tone} />;
}

export function TriangleIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M21.73 18l-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01"
      tone={props.tone}
    />
  );
}

export function UploadIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M12 3v12M17 8l-5-5-5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
      tone={props.tone}
    />
  );
}

export function UsersIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"
      tone={props.tone}
    />
  );
}

export function WifiOffIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M12 20h.01M8.5 16.429a5 5 0 0 1 7 0M5 12.859a10 10 0 0 1 5.17-2.69M19 12.859a10 10 0 0 0-2.007-1.523M2 8.82a15 15 0 0 1 4.177-2.643M22 8.82a15 15 0 0 0-11.288-3.764M2 2l20 20"
      tone={props.tone}
    />
  );
}

export function ZoomInIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path="M21 21l-4.34-4.34M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M11 8v6M8 11h6"
      tone={props.tone}
    />
  );
}

function IconPath(props: IconPathProps): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      data-part="icon"
      data-tone={props.tone}
      viewBox="0 0 24 24"
    >
      <path d={props.path} />
    </svg>
  );
}

export type IconComponent = (props: IconProps) => ReactNode;

type IconPathProps = { path: string; tone: TextColor | undefined };

type IconProps = { tone?: TextColor | undefined };
