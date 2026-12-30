type IconProps = {
  name: IconName;
  className?: string;
};

export type IconName =
  | "home"
  | "wallet"
  | "transfer"
  | "list"
  | "card"
  | "users"
  | "logout"
  | "bell"
  | "search"
  | "plus"
  | "arrow-up"
  | "arrow-down"
  | "chevron-right"
  | "lock"
  | "snow"
  | "check"
  | "shield"
  | "spark"
  | "eye";

const paths: Record<IconName, React.ReactNode> = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h5v-6h4v6h5V9.5" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <path d="M3 10h18" />
      <circle cx="16.5" cy="15" r="1.2" />
    </>
  ),
  transfer: (
    <>
      <path d="M4 8h13l-3-3" />
      <path d="M20 16H7l3 3" />
    </>
  ),
  list: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="3.5" cy="6" r="1" />
      <circle cx="3.5" cy="12" r="1" />
      <circle cx="3.5" cy="18" r="1" />
    </>
  ),
  card: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="3" />
      <path d="M2.5 10h19" />
      <path d="M6.5 15h4" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c.6-3.5 3-5.5 6-5.5s5.4 2 6 5.5" />
      <path d="M16 5.4a3.2 3.2 0 0 1 0 6.2M17.5 14.6c2 .7 3.2 2.5 3.5 5.4" />
    </>
  ),
  logout: (
    <>
      <path d="M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </>
  ),
  bell: (
    <>
      <path d="M18 16H6l1.4-2.2V10a4.6 4.6 0 1 1 9.2 0v3.8Z" />
      <path d="M10 19a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  "arrow-up": <path d="M12 19V5m0 0-6 6m6-6 6 6" />,
  "arrow-down": <path d="M12 5v14m0 0 6-6m-6 6-6-6" />,
  "chevron-right": <path d="m9 5 7 7-7 7" />,
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    </>
  ),
  snow: (
    <>
      <path d="M12 3v18M4 7.5l16 9M20 7.5l-16 9" />
      <path d="m9 5 3 2 3-2M9 19l3-2 3 2M4.6 10.2l3.5.4 1-3.4M19.4 13.8l-3.5-.4-1 3.4M19.4 10.2l-3.5.4-1-3.4M4.6 13.8l3.5-.4 1 3.4" />
    </>
  ),
  check: <path d="m5 13 4 4L19 7" />,
  shield: (
    <>
      <path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6 8.4 8.4M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};

export function Icon({ name, className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
