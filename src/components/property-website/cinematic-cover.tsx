"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export default function CinematicCover({
  src,
  alt,
  sizes,
}: {
  src: string;
  alt: string;
  sizes: string;
}) {
  const mask = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (
      image.current?.complete &&
      image.current.naturalWidth > 0
    ) {
      setReady(true);
    }
  }, [src]);

  useGSAP(
    () => {
      if (!ready || !mask.current || !image.current) return;

      const media = gsap.matchMedia();

      media.add(
        "(prefers-reduced-motion: no-preference)",
        () => {
          const mobile = window.innerWidth < 640;

          gsap
            .timeline()
            .fromTo(
              mask.current,
              {
                clipPath: "inset(0% 0% 100% 0%)",
              },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: mobile ? 0.65 : 0.9,
                ease: "power3.inOut",
                clearProps: "clipPath",
              },
            )
            .fromTo(
              image.current,
              {
                scale: mobile ? 1.035 : 1.08,
              },
              {
                scale: 1,
                duration: mobile ? 0.85 : 1.2,
                ease: "power2.out",
                clearProps: "transform",
              },
              0,
            );
        },
      );

      return () => media.revert();
    },
    {
      scope: mask,
      dependencies: [ready, src],
      revertOnUpdate: true,
    },
  );

  return (
    <div
      ref={mask}
      data-cinematic-cover
      className="absolute inset-0 overflow-hidden"
    >
      <Image
        ref={image}
        src={src}
        alt={alt}
        fill
        priority
        unoptimized
        sizes={sizes}
        onLoad={() => setReady(true)}
        className="object-cover"
      />
    </div>
  );
}