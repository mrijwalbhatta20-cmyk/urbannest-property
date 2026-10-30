"use client";
import { useEffect, useRef, useState } from "react";
import type { PropertyPresentation } from "@/lib/property-templates";
import { PHOTO_CATEGORIES } from "@/lib/property-location";
export type SitePhoto = PropertyPresentation["photos"][number];
export function Lightbox({
  photos,
  start,
  onClose,
}: {
  photos: SitePhoto[];
  start: number;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    touch = useRef<number | null>(null);
  const [index, setIndex] = useState(start),
    [zoom, setZoom] = useState(false),
    [category, setCategory] = useState("ALL");
  const filtered =
      category === "ALL"
        ? photos
        : photos.filter((p) => p.category === category),
    safeIndex = Math.min(index, Math.max(0, filtered.length - 1)),
    photo = filtered[safeIndex];
  function move(delta: number) {
    setIndex((i) => (i + delta + filtered.length) % filtered.length);
    setZoom(false);
  }
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      node?.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="un-lightbox"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-label="Property photo gallery"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          move(1);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      <div className="un-lightbox-toolbar">
        <span aria-live="polite">
          {safeIndex + 1} / {filtered.length}
        </span>
        <div>
          <button
            type="button"
            aria-pressed={zoom}
            onClick={() => setZoom((v) => !v)}
          >
            {zoom ? "Zoom out −" : "Zoom in +"}
          </button>
          <button type="button" onClick={onClose} aria-label="Close gallery">
            Close ×
          </button>
        </div>
      </div>
      <div className="un-chips">
        {["ALL", ...new Set(photos.map((p) => p.category ?? "OTHER"))].map(
          (c) => (
            <button
              type="button"
              aria-pressed={category === c}
              key={c}
              onClick={() => {
                setCategory(c);
                setIndex(0);
                setZoom(false);
              }}
            >
              {c === "ALL"
                ? "All"
                : (PHOTO_CATEGORIES[c as keyof typeof PHOTO_CATEGORIES] ??
                  "Other")}
            </button>
          ),
        )}
      </div>
      <div
        className={`un-lightbox-image ${zoom ? "is-zoomed" : ""}`}
        onTouchStart={(e) => {
          touch.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (!zoom && touch.current != null) {
            const delta = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1);
          }
          touch.current = null;
        }}
      >
        {photo && (
          <img
            src={photo.src}
            alt={photo.alt}
            onDoubleClick={() => setZoom((v) => !v)}
            draggable={false}
          />
        )}
      </div>
      <div className="un-lightbox-caption">
        <button
          type="button"
          onClick={() => move(-1)}
          aria-label="Previous photo"
        >
          ←
        </button>
        <p>{photo?.caption || photo?.alt}</p>
        <button type="button" onClick={() => move(1)} aria-label="Next photo">
          →
        </button>
      </div>
      <div className="un-thumbnails">
        {filtered.map((p, i) => (
          <button
            type="button"
            key={p.id}
            aria-label={`View photo ${i + 1}`}
            aria-pressed={safeIndex === i}
            onClick={() => {
              setIndex(i);
              setZoom(false);
            }}
          >
            <img src={p.src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </dialog>
  );
}
export default function ShowcaseGallery({
  photos,
  floorPlans = false,
}: {
  photos: SitePhoto[];
  floorPlans?: boolean;
}) {
  const [category, setCategory] = useState("ALL"),
    [open, setOpen] = useState<number | null>(null);
  const filtered =
    category === "ALL" ? photos : photos.filter((p) => p.category === category);
  const categories = ["ALL", "EXTERIOR", "LIVING", "BEDROOM", "OUTDOOR"];
  return (
    <>
      {!floorPlans && (
        <div className="un-chips" aria-label="Photo categories">
          {categories.map((c) => (
            <button
              type="button"
              key={c}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c === "ALL"
                ? "All"
                : PHOTO_CATEGORIES[c as keyof typeof PHOTO_CATEGORIES]}
            </button>
          ))}
        </div>
      )}
      {!filtered.length ? (
        <p className="un-empty">
          {floorPlans
            ? "Floor plans have not been provided. Ask the agent for details."
            : "No photos in this category yet."}
        </p>
      ) : (
        <div
          className={`${floorPlans ? "un-floor-grid" : "un-bento"} count-${Math.min(5, filtered.length)}`}
        >
          {filtered.slice(0, floorPlans ? 20 : 5).map((p, i) => (
            <button
              type="button"
              key={p.id}
              className="un-photo"
              onClick={() => setOpen(i)}
              aria-label={`Open ${p.caption || p.alt}${i === 4 && filtered.length > 5 ? `, ${filtered.length - 5} more photos` : ""}`}
            >
              <img src={p.src} alt={p.alt} loading="lazy" />
              <span className="un-photo-caption">{p.caption}</span>
              {i === 4 && !floorPlans && filtered.length > 5 && (
                <strong className="un-more">
                  +{filtered.length - 5} photos
                </strong>
              )}
            </button>
          ))}
        </div>
      )}
      {open !== null && (
        <Lightbox
          photos={filtered}
          start={open}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
