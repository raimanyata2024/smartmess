import Image from "next/image";

/**
 * Dish photo through next/image: the 4K library photos are resized to the slot they fill
 * (sharp on retina screens, light on phones) and served as AVIF/WebP. Admin uploads pass through as-is.
 */
export function DishPhoto({ src, alt, className, sizes, size }: { src: string; alt: string; className?: string; sizes?: string; size?: number }) {
  // library photos are optimised (resized, AVIF/WebP); uploads and blob previews are shown as-is
  const unoptimized = !src.startsWith("https://images.unsplash.com/");
  return size ? (
    <Image src={src} alt={alt} width={size} height={size} className={className} quality={85} unoptimized={unoptimized} />
  ) : (
    <Image src={src} alt={alt} fill sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"} className={className} quality={85} unoptimized={unoptimized} />
  );
}
