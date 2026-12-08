import Image from "next/image";

/**
 * Dish photo through next/image: bundled photos are resized and served as WebP/AVIF.
 * Admin uploads (served by /api/uploads) are passed through as-is.
 */
export function DishPhoto({ src, alt, className, sizes, size }: { src: string; alt: string; className?: string; sizes?: string; size?: number }) {
  const unoptimized = !src.startsWith("/images/");
  return size ? (
    <Image src={src} alt={alt} width={size} height={size} className={className} unoptimized={unoptimized} />
  ) : (
    <Image src={src} alt={alt} fill sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"} className={className} unoptimized={unoptimized} />
  );
}
