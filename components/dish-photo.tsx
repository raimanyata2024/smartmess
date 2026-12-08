import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Dish photo through next/image. The whole dish is always visible (object-contain); the empty
 * space around it is filled with a blurred, zoomed copy of the same photo, so no frame shows bars
 * and nothing is cropped. The 4K library photos are resized to the slot they fill and served as
 * AVIF/WebP; the blurred backdrop is a ~1 KB 64 px copy that appears first, like a placeholder.
 * Admin uploads (served by /api/uploads) pass through as-is.
 */
export function DishPhoto({
  src,
  alt,
  className,
  sizes,
  size,
  priority,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  size?: number;
  priority?: boolean;
}) {
  const unoptimized = !src.startsWith("https://images.unsplash.com/");
  const layers = (
    <>
      <Image
        src={src}
        alt=""
        aria-hidden
        fill
        sizes="64px"
        quality={40}
        unoptimized={unoptimized}
        priority={priority}
        className="scale-125 object-cover opacity-70 blur-xl"
      />
      <Image
        src={src}
        alt={alt}
        fill
        sizes={size ? `${size}px` : (sizes ?? "(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw")}
        quality={85}
        unoptimized={unoptimized}
        priority={priority}
        className="object-contain drop-shadow-md"
      />
    </>
  );
  return size ? (
    <span className={cn("relative block shrink-0 overflow-hidden bg-muted", className)} style={{ width: size, height: size }}>
      {layers}
    </span>
  ) : (
    <span className={cn("absolute inset-0 overflow-hidden", className)}>{layers}</span>
  );
}
