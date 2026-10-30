"use client";

import { config } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "@fortawesome/fontawesome-svg-core/styles.css";
import {
  faHouse, faChartSimple, faInbox, faPalette, faPenToSquare,
  faWindowMaximize, faBullhorn, faArrowUpRightFromSquare,
  faEllipsis, faPlus, faMagnifyingGlass, faImages, faLocationDot,
  faArrowLeft, faBars, faXmark, faArrowUpFromBracket, faCheck,
  faFloppyDisk, faCircleNotch, faTrashCan, faRotateRight,
  faBell, faGear, faChevronLeft, faChevronRight, faMap, faUsers,
  faFileCsv, faTableCellsLarge, faList, faEye, faGauge, faCopy, faPhone,
} from "@fortawesome/free-solid-svg-icons";

// Next.js loads the stylesheet above; Font Awesome must not inject another one.
config.autoAddCss = false;

const icons = {
  copy: faCopy,
  phone: faPhone,
  dashboard: faGauge,
  bell: faBell,
  settings: faGear,
  collapse: faChevronLeft,
  expand: faChevronRight,
  map: faMap,
  team: faUsers,
  reports: faFileCsv,
  grid: faTableCellsLarge,
  list: faList,
  views: faEye,
  properties: faHouse,
  analytics: faChartSimple,
  enquiries: faInbox,
  brand: faPalette,
  edit: faPenToSquare,
  design: faWindowMaximize,
  marketing: faBullhorn,
  external: faArrowUpRightFromSquare,
  more: faEllipsis,
  plus: faPlus,
  search: faMagnifyingGlass,
  photos: faImages,
  location: faLocationDot,
  back: faArrowLeft,
  menu: faBars,
  close: faXmark,
  upload: faArrowUpFromBracket,
  check: faCheck,
  save: faFloppyDisk,
  loading: faCircleNotch,
  delete: faTrashCan,
  retry: faRotateRight,
} as const;

export type AppIconName = keyof typeof icons;

// Decorative icons: the surrounding link or button supplies its accessible name.
export default function AppIcon({ name, size = 16, className = "", spinning = false }: {
  name: AppIconName;
  size?: number;
  className?: string;
  spinning?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center ${spinning ? "motion-safe:animate-spin" : ""} ${className}`}
      style={{ width: size, height: size }}
    >
      <FontAwesomeIcon icon={icons[name]} aria-hidden="true" focusable="false" style={{ width: "100%", height: "100%" }} />
    </span>
  );
}
