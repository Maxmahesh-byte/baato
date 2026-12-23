export function BrandMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="12" fill="#132A4A" />
      <rect x="1.5" y="1.5" width="45" height="45" rx="10.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" />
      <path d="M8 10h18.5L22 20.5H8V10Z" fill="#E1251B" />
      <path d="M8 22.5h16.2L20 34H8V22.5Z" fill="#E1251B" />
      <circle cx="31.5" cy="28.5" r="9.2" fill="none" stroke="#FFFFFF" strokeWidth="2.6" />
      <circle cx="31.5" cy="28.5" r="3.1" fill="#FFB400" />
      <path
        d="M31.5 20.4v2.2M31.5 34.4v2.2M23.4 28.5h2.2M37.4 28.5h2.2"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinecap="square"
      />
    </svg>
  );
}
