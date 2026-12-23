import type { BayPhotoAsset } from "@/lib/garage-photos";

export function BayPhoto({
  photo,
  className = "",
}: {
  photo: BayPhotoAsset;
  className?: string;
}) {
  return (
    <img
      src={photo.src}
      alt={photo.alt}
      width={1280}
      height={720}
      className={`aspect-video w-full object-cover ${className}`}
    />
  );
}
