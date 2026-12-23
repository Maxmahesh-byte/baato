import { useId } from "react";

export function ServiceBay({
  title = "Service bay",
  compact = false,
}: {
  title?: string;
  compact?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const sky = `baySky-${uid}`;
  const floor = `bayFloor-${uid}`;
  return (
    <svg
      viewBox="0 0 640 420"
      role="img"
      aria-label={title}
      className={compact ? "h-44 w-full" : "h-auto w-full"}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={sky} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#dbe7f5" />
          <stop offset="100%" stopColor="#f7fbff" />
        </linearGradient>
        <linearGradient id={floor} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#e8edf3" />
          <stop offset="100%" stopColor="#d5dde7" />
        </linearGradient>
      </defs>
      <rect width="640" height="420" fill={`url(#${sky})`} />
      <rect y="268" width="640" height="152" fill={`url(#${floor})`} />
      <rect y="262" width="640" height="8" fill="#0B1F3A" />
      <rect x="36" y="28" width="568" height="54" rx="8" fill="#0B1F3A" />
      <rect x="36" y="28" width="10" height="54" fill="#E1251B" />
      <text
        x="62"
        y="63"
        fill="#FFFFFF"
        fontFamily="Barlow Condensed, Barlow, sans-serif"
        fontSize="26"
        fontWeight="600"
        letterSpacing="0.6"
      >
        NEPAL AUTO WORLD
      </text>
      <rect x="468" y="42" width="116" height="26" rx="13" fill="#E1251B" />
      <text
        x="526"
        y="60"
        fill="#FFFFFF"
        fontFamily="Barlow, sans-serif"
        fontSize="12"
        fontWeight="600"
        textAnchor="middle"
      >
        GARAGE
      </text>
      <rect x="48" y="108" width="150" height="142" rx="10" fill="#FFFFFF" stroke="#c9d3df" />
      <rect x="64" y="124" width="118" height="18" rx="4" fill="#E1251B" />
      <rect x="64" y="152" width="52" height="36" rx="4" fill="#0B1F3A" />
      <rect x="124" y="152" width="58" height="36" rx="4" fill="#FFB400" />
      <rect x="64" y="196" width="118" height="36" rx="4" fill="#dbe4ee" />
      <rect x="214" y="118" width="250" height="18" rx="4" fill="#0B1F3A" />
      <rect x="228" y="150" width="18" height="112" fill="#8b98a8" />
      <rect x="432" y="150" width="18" height="112" fill="#8b98a8" />
      <rect x="214" y="168" width="250" height="14" rx="3" fill="#E1251B" />
      <rect x="248" y="196" width="182" height="54" rx="10" fill="#FFFFFF" stroke="#0B1F3A" strokeWidth="3" />
      <circle cx="278" cy="250" r="16" fill="#0B1F3A" />
      <circle cx="400" cy="250" r="16" fill="#0B1F3A" />
      <circle cx="278" cy="250" r="6" fill="#FFB400" />
      <circle cx="400" cy="250" r="6" fill="#FFB400" />
      <rect x="292" y="208" width="94" height="16" rx="4" fill="#dbe7f5" />
      <rect x="488" y="118" width="104" height="144" rx="10" fill="#FFFFFF" stroke="#c9d3df" />
      <rect x="504" y="136" width="72" height="12" rx="3" fill="#0B1F3A" />
      <rect x="504" y="160" width="72" height="28" rx="4" fill="#f4f5f7" />
      <rect x="504" y="198" width="72" height="28" rx="4" fill="#f4f5f7" />
      <circle cx="540" cy="246" r="8" fill="#E1251B" />
      <rect x="70" y="292" width="120" height="18" rx="4" fill="#c5d0dc" />
      <rect x="250" y="300" width="180" height="10" rx="3" fill="#b7c3d1" />
      <rect x="470" y="292" width="100" height="18" rx="4" fill="#c5d0dc" />
    </svg>
  );
}
