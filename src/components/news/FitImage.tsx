// components/news/FitImage.tsx
/* eslint-disable @next/next/no-img-element */

/**
 * Always fills its frame (no whitespace). The image is absolutely
 * positioned, so the frame's size comes only from `className`
 * (aspect ratio, min-height, or "absolute inset-0" inside a sized parent).
 * `object-top` keeps faces visible; only the bottom gets cropped.
 */
export function FitImage({
  src,
  alt = "",
  className = "",
  loading,
  zoomOnHover = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  loading?: "lazy" | "eager";
  zoomOnHover?: boolean; // parent must have the "group" class
}) {
  return (
    <div className={`relative overflow-hidden bg-[#E9F0E6] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        className={`absolute inset-0 h-full w-full object-cover object-top ${
          zoomOnHover
            ? "transition-transform duration-500 group-hover:scale-[1.03]"
            : ""
        }`}
      />
    </div>
  );
}
