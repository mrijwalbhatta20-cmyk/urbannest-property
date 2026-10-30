import Image from "next/image";
import Link from "next/link";

type BrandLogoProps = {
  size?: "sm" | "md" | "lg";
  priority?: boolean;
  className?: string;
};

const dimensions = {
  sm: {
    icon: "h-8 w-8",
    wordmark: "h-10 w-28",
    sizes: "112px",
  },
  md: {
    icon: "h-8 w-8 sm:h-10 sm:w-10",
    wordmark: "h-10 w-24 sm:h-12 sm:w-36",
    sizes: "(max-width: 640px) 96px, 144px",
  },
  lg: {
    icon: "h-11 w-11 sm:h-12 sm:w-12",
    wordmark: "h-14 w-36 sm:h-16 sm:w-44",
    sizes: "(max-width: 640px) 144px, 176px",
  },
};

export default function BrandLogo({
  size = "md",
  priority = false,
  className = "",
}: BrandLogoProps) {
  const selectedSize = dimensions[size];

  return (
    <Link
      href="/"
      aria-label="UrbanNest home"
      className={`inline-flex w-fit shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25483e] ${className}`}
    >
      <Image
        src="/logo.png"
        alt=""
        width={48}
        height={48}
        priority={priority}
        className={`shrink-0 object-contain ${selectedSize.icon}`}
      />

      <span className={`relative block ${selectedSize.wordmark}`}>
        <Image
          src="/urbannestlogo.png"
          alt="UrbanNest"
          fill
          priority={priority}
          sizes={selectedSize.sizes}
          className="object-contain object-left"
        />
      </span>
    </Link>
  );
}