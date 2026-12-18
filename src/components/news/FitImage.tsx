// components/news/FitImage.tsx
/* eslint-disable @next/next/no-img-element */

/**
 * Shows the WHOLE image (no cropping). The empty space around it is
 * filled with a blurred, more vivid copy of the same image, so it
 * looks like an intentional backdrop and not a gray bar.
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
  className?: string; // size/shape of the frame, e.g. "aspect-[16/10]"
  loading?: "lazy" | "eager";
  zoomOnHover?: boolean; // parent must have the "group" class
}) {
  return (
    <div className={`relative overflow-hidden bg-[#E9F0E6] ${className}`}>
      {/* blurred backdrop */}
      <img
        src={src}
        alt=""
        aria-hidden
        loading={loading}
        className="absolute inset-0 h-full w-full scale-125 object-cover blur-xl saturate-150"
      />
      {/* the real image, fully visible */}
      <img
        src={src}
        alt={alt}
        loading={loading}
        className={`relative h-full w-full object-contain ${
          zoomOnHover
            ? "transition-transform duration-500 group-hover:scale-[1.03]"
            : ""
        }`}
      />
    </div>
  );
}
