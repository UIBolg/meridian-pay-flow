import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * `flip` mirrors icons that point somewhere in right-to-left languages.
 * Wared's own icon set. One 24px grid, one 1.75 stroke and round ends, matching the logo.
 */
function icon(paths: ReactNode, { flip = false } = {}) {
  return function Icon({ className = "size-5" }: { className?: string }) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={cn(className, flip && "rtl:-scale-x-100")}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {paths}
      </svg>
    );
  };
}

export const LogoMark = icon(
  <>
    <path d="M3.5 9.5 8 19.5l4-8 4 8 4.5-10" />
    <circle cx="12" cy="5.5" r="1.6" fill="currentColor" />
  </>,
);
export const HomeIcon = icon(<path d="M3.5 10.5 12 4l8.5 6.5M5.5 9.2V20h13V9.2M10 20v-5.5h4V20" />);
export const TransferIcon = icon(<path d="M4 8.5h15M15 4.5l4 4-4 4M20 15.5H5M9 11.5l-4 4 4 4" />);
export const CardIcon = icon(
  <>
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
    <path d="M3 10h18M7 14.5h3.5" />
  </>,
);
export const AnalyticsIcon = icon(<path d="M3.5 20.5h17M6.5 17v-5M12 17V4.5M17.5 17V8.5" />);
export const SettingsIcon = icon(
  <>
    <path d="M4 8h9M19 8h1M4 16h1M11 16h9" />
    <circle cx="16" cy="8" r="3" />
    <circle cx="8" cy="16" r="3" />
  </>,
);
export const EyeIcon = icon(
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </>,
);
export const EyeOffIcon = icon(
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <path d="M4.5 19.5l15-15" />
  </>,
);
export const ArrowRightIcon = icon(<path d="M5 12h14M13 6l6 6-6 6" />, { flip: true });
export const ArrowLeftIcon = icon(<path d="M19 12H5M11 6l-6 6 6 6" />, { flip: true });
export const ChevronIcon = icon(<path d="M9.5 6l6 6-6 6" />, { flip: true });
export const CheckIcon = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const CloseIcon = icon(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />);
export const DeleteIcon = icon(
  <path d="M9 5.5h10.5A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5H9L3 12l6-6.5ZM11.5 9.5l5 5M16.5 9.5l-5 5" />,
);
export const SearchIcon = icon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </>,
);
export const FreezeIcon = icon(
  <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />,
);
export const MoneyOutIcon = icon(<path d="M7 17 17 7M9 7h8v8" />);
export const MoneyInIcon = icon(<path d="M17 7 7 17M15 17H7V9" />);
export const WalletIcon = icon(
  <>
    <rect x="3" y="6" width="18" height="13" rx="2.5" />
    <path d="M21 10.5h-5a2 2 0 0 0 0 4h5" />
  </>,
);
export const LockIcon = icon(
  <>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </>,
);
export const SignOutIcon = icon(
  <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M9.5 12H20M16 8l4 4-4 4" />,
  { flip: true },
);
/** For Face ID. */
export const FaceIcon = icon(
  <path d="M3.5 8V6A2.5 2.5 0 0 1 6 3.5h2M16 3.5h2A2.5 2.5 0 0 1 20.5 6v2M20.5 16v2a2.5 2.5 0 0 1-2.5 2.5h-2M8 20.5H6A2.5 2.5 0 0 1 3.5 18v-2M8.5 9v1.5M15.5 9v1.5M12.200 9v3.5h-1M9 15.5c1.800 1.400 4.200 1.400 6 0" />,
);
export const FingerprintIcon = icon(
  <path d="M5.5 7.200a8.200 8.200 0 0 1 14.200 3.300M4 12.5c0-1 .1-1.700.3-2.5M20 13.5c0 1.5-.2 3-.6 4.5M7.200 18.5c.6-2 .8-4.200.8-6.5a4 4 0 0 1 8 0c0 3-.4 5.700-1.300 8.200M12 12c0 3.300-.5 6.200-1.600 8.5M4.200 16c.1-.5.2-1 .2-1.5" />,
);
/** Turns while something is loading. */
export const SpinnerIcon = icon(<path d="M12 4a8 8 0 1 1-8 8" />);
export const PlusIcon = icon(<path d="M12 5v14M5 12h14" />);
export const PersonIcon = icon(
  <>
    <circle cx="12" cy="8.5" r="4" />
    <path d="M4.5 20c.8-3.8 3.8-5.5 7.5-5.5s6.7 1.7 7.5 5.5" />
  </>,
);
export const InvoiceIcon = icon(
  <path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17ZM9.5 8.5h5M9.5 12.5h5" />,
);
export const ShareIcon = icon(<path d="M12 14.5V3.5M8 7l4-3.5L16 7M7 11H5.5v9.5h13V11H17" />);
export const CopyIcon = icon(<path d="M8.5 8.5h11v11h-11zM15.5 8.5v-4h-11v11h4" />);
export const DownloadIcon = icon(<path d="M12 3.5v11M8 11l4 3.5 4-3.5M5 16.5v4h14v-4" />);
/* What a card payment was for. */
export const RepeatIcon = icon(
  <path d="M5 11a7 7 0 0 1 12.5-3.5M17.5 4v3.5H14M19 13a7 7 0 0 1-12.5 3.5M6.5 20v-3.5H10" />,
);
export const BillIcon = icon(<path d="M13 3.5 5.5 13.5H11l-1 7 7.5-10H12z" />);
export const BagIcon = icon(<path d="M5 8.5h14l-1 12H6zM9 8.5V7a3 3 0 0 1 6 0v1.5" />);
export const SuitcaseIcon = icon(
  <path d="M6.5 7.5h11v12h-11zM9.5 7.5v-4h5v4M10 11v5M14 11v5M9 19.5V21M15 19.5V21" />,
);
export const CupIcon = icon(
  <path d="M5 8.5h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5v2M12.5 3.5v2" />,
);
export const PrinterIcon = icon(<path d="M7 8.5v-5h10v5M7 16.5H4v-8h16v8h-3M7 13.5h10v7H7z" />);
export const CarIcon = icon(
  <path d="M4 16.5v-5L6 6h12l2 5.5v5zM4 11.5h16M6.5 16.5V19M17.5 16.5V19" />,
);
export const LaptopIcon = icon(<path d="M5.5 5.5h13v10h-13zM3 19h18" />);
export const GlobeIcon = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17" />
  </>,
);
