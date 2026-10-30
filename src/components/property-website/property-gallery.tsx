"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Photo = {
  id: string;
  src: string;
  alt: string;
};

type Rect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export default function PropertyGallery({
  photos,
}: {
  photos: Photo[];
}) {
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const viewerImage = useRef<HTMLImageElement>(null);

  const buttons = useRef(
    new Map<string, HTMLButtonElement>(),
  );

  const origin = useRef<Rect | null>(null);
  const closing = useRef(false);
  const entering = useRef(false);
  const opener = useRef<HTMLButtonElement | null>(null);

  const [activeIndex, setActiveIndex] =
    useState<number | null>(null);

  const active =
    activeIndex === null ? null : photos[activeIndex];

  const isOpen = active !== null;

  function targetRect(): Rect {
    const thumbnail = active
      ? buttons.current.get(active.id)?.querySelector("img")
      : null;

    const loadedImage = viewerImage.current?.naturalWidth
      ? viewerImage.current
      : thumbnail;

    const ratio =
      loadedImage?.naturalWidth && loadedImage.naturalHeight
        ? loadedImage.naturalWidth / loadedImage.naturalHeight
        : 4 / 3;

    const availableWidth = Math.max(
      1,
      window.innerWidth - 32,
    );

    const availableHeight = Math.max(
      1,
      window.innerHeight - 160,
    );

    const width = Math.min(
      availableWidth,
      availableHeight * ratio,
    );

    const height = width / ratio;

    return {
      left: (window.innerWidth - width) / 2,
      top: 80 + (availableHeight - height) / 2,
      width,
      height,
    };
  }

  const { contextSafe } = useGSAP(
    () => {
      if (!active || !dialog.current || !frame.current) {
        return;
      }

      const modal = dialog.current;

      if (!modal.open) modal.showModal();

      closing.current = false;

      const start = origin.current;
      origin.current = null;

      const media = gsap.matchMedia();

      media.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          reduced: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const finish = targetRect();

          if (context.conditions?.reduced) {
            entering.current = false;

            gsap.set(frame.current, {
              ...finish,
              opacity: 1,
              borderRadius: 8,
            });

            return;
          }

          entering.current = true;

          if (start) {
            gsap.fromTo(
              frame.current,
              {
                ...start,
                opacity: 1,
                borderRadius: 12,
              },
              {
                ...finish,
                borderRadius: 8,
                duration: 0.5,
                ease: "power3.inOut",
                onComplete: () => {
                  entering.current = false;
                  resizeViewer();
                },
              },
            );
          } else {
            gsap.set(frame.current, {
              ...finish,
              borderRadius: 8,
            });

            gsap.fromTo(
              frame.current,
              {
                opacity: 0.45,
              },
              {
                opacity: 1,
                duration: 0.22,
                ease: "power2.out",
                onComplete: () => {
                  entering.current = false;
                  resizeViewer();
                },
              },
            );
          }
        },
      );

      return () => {
        media.revert();
        entering.current = false;
      };
    },
    {
      scope: root,
      dependencies: [activeIndex],
      revertOnUpdate: true,
    },
  );

  useEffect(() => {
    if (!isOpen) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  function resizeViewer() {
    if (
      !frame.current ||
      !dialog.current?.open ||
      closing.current ||
      entering.current
    ) {
      return;
    }

    const rect = targetRect();

    Object.assign(frame.current.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
  }

  useEffect(() => {
    if (!isOpen) return;

    const resize = () => {
      if (
        entering.current &&
        frame.current &&
        !closing.current
      ) {
        gsap.killTweensOf(frame.current);
        entering.current = false;
      }

      resizeViewer();
    };

    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
    };
  }, [isOpen, resizeViewer]);

  function finishClose() {
    const returnTo = active
      ? buttons.current.get(active.id)
      : opener.current;

    dialog.current?.close();

    setActiveIndex(null);
    closing.current = false;
    entering.current = false;

    returnTo?.focus({ preventScroll: true });
  }

  const closeViewer = contextSafe(() => {
    if (
      closing.current ||
      !dialog.current?.open ||
      !frame.current
    ) {
      return;
    }

    closing.current = true;
    entering.current = false;

    gsap.killTweensOf(frame.current);

    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches
    ) {
      finishClose();
      return;
    }

    const thumbnail = active
      ? buttons.current.get(active.id)
      : null;

    const rect = thumbnail?.getBoundingClientRect();

    const visible =
      rect &&
      rect.bottom > 0 &&
      rect.top < window.innerHeight &&
      rect.right > 0 &&
      rect.left < window.innerWidth;

    gsap.to(
      frame.current,
      visible
        ? {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            borderRadius: 12,
            duration: 0.38,
            ease: "power3.inOut",
            onComplete: finishClose,
          }
        : {
            opacity: 0,
            duration: 0.2,
            onComplete: finishClose,
          },
    );
  });

  function openViewer(
    index: number,
    button: HTMLButtonElement,
  ) {
    if (isOpen || closing.current) return;

    const rect = button.getBoundingClientRect();

    origin.current = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };

    opener.current = button;
    setActiveIndex(index);
  }

  function movePhoto(direction: number) {
    if (closing.current || !photos.length) return;

    setActiveIndex((current) =>
      current === null
        ? null
        : (current + direction + photos.length) %
          photos.length,
    );
  }

  if (!photos.length) return null;

  return (
    <section
      ref={root}
      id="gallery"
      aria-labelledby="gallery-heading"
      className="mx-auto max-w-6xl scroll-mt-8 px-6 py-12 sm:py-16"
    >
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#657668]">
            Every angle, every detail
          </p>

          <h2
            id="gallery-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl"
          >
            Explore the property.
          </h2>
        </div>

        <span className="shrink-0 text-sm text-stone-500">
          {photos.length} photo
          {photos.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
        {photos.map((photo, index) => (
          <figure key={photo.id} className="min-w-0">
            <button
              ref={(element) => {
                if (element) {
                  buttons.current.set(photo.id, element);
                } else {
                  buttons.current.delete(photo.id);
                }
              }}
              type="button"
              onClick={(event) =>
                openViewer(index, event.currentTarget)
              }
              aria-label={`View photo ${index + 1}: ${photo.alt}`}
              className={`group relative block w-full overflow-hidden rounded-xl bg-stone-100 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25483e] ${
                photos.length === 1
                  ? "aspect-[16/10]"
                  : "aspect-[4/3]"
              }`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                unoptimized
                sizes="(max-width: 640px) 100vw, 50vw"
                className="object-cover"
              />

              <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-stone-800 shadow-sm">
                View photo ↗
              </span>
            </button>

            <figcaption className="mt-3 flex gap-3 text-xs text-stone-500">
              <span className="tabular-nums text-stone-400">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{photo.alt}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-label="Property photo viewer"
        onCancel={(event) => {
          event.preventDefault();
          closeViewer();
        }}
        onClose={() => {
          setActiveIndex(null);
          closing.current = false;
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") {
            event.preventDefault();
            movePhoto(1);
          }

          if (event.key === "ArrowLeft") {
            event.preventDefault();
            movePhoto(-1);
          }
        }}
        className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-white backdrop:bg-black/90"
      >
        {active && (
          <div
            className="absolute inset-0"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                closeViewer();
              }
            }}
          >
            <div className="absolute inset-x-0 top-0 z-10 flex h-16 items-center justify-between gap-4 px-4 sm:px-8">
              <p
                role="status"
                aria-live="polite"
                className="text-sm text-white/80"
              >
                Photo {(activeIndex ?? 0) + 1} of{" "}
                {photos.length}
              </p>

              <button
                type="button"
                autoFocus
                onClick={closeViewer}
                className="rounded-md px-3 py-2 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
              >
                Close ×
              </button>
            </div>

            <div
              ref={frame}
              className="fixed overflow-hidden bg-[#151815] shadow-2xl"
            >
              <Image
                ref={viewerImage}
                key={active.id}
                src={active.src}
                alt={active.alt}
                fill
                unoptimized
                sizes="100vw"
                onLoad={resizeViewer}
                className="object-cover"
              />
            </div>

            <div className="absolute inset-x-0 bottom-0 z-10 flex h-20 items-center justify-between gap-3 px-4 sm:px-8">
              <button
                type="button"
                onClick={() => movePhoto(-1)}
                disabled={photos.length < 2}
                aria-label="Previous photo"
                className="shrink-0 rounded-md px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-30"
              >
                ← Previous
              </button>

              <p className="hidden max-w-xl truncate text-center text-xs text-white/65 sm:block">
                {active.alt}
              </p>

              <button
                type="button"
                onClick={() => movePhoto(1)}
                disabled={photos.length < 2}
                aria-label="Next photo"
                className="shrink-0 rounded-md px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-30"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}