"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import QRCode from "qrcode";

import {
  FORMATS,
  type Design,
  type ExportOptions,
  type Format,
  type MarketingData,
} from "@/lib/marketing/types";

import {
  buildCaption,
  downloadArtwork,
  downloadBlob,
  renderMarketing,
} from "@/lib/marketing/render";

const control =
  "mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#25483e]/30";

const primary =
  "rounded-lg bg-[#25483e] px-5 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50";

const secondary =
  "rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium disabled:opacity-50";

export default function MarketingStudio({
  data,
}: {
  data: MarketingData;
}) {
  const property = data.property;

  const [status, setStatus] = useState(data.status);
  const [format, setFormat] = useState<Format>("square");
  const [design, setDesign] = useState<Design>("clean");
  const [headline, setHeadline] = useState("Just Listed");
  const [subheading, setSubheading] = useState("");

  const [photoIds, setPhotoIds] = useState(() => {
    const cover =
      property.photos.find(
        (photo) => photo.id === property.coverPhotoId,
      ) ?? property.photos[0];

    return cover ? [cover.id] : [];
  });

  const [includeQR, setIncludeQR] = useState(false);

  const current = useMemo(
    () => ({ ...data, status }),
    [data, status],
  );

  const options: ExportOptions = useMemo(
    () => ({
      format,
      design,
      headline,
      subheading,
      photoIds,
      includeQR,
    }),
    [
      format,
      design,
      headline,
      subheading,
      photoIds,
      includeQR,
    ],
  );

  const [caption, setCaption] = useState(
    () => buildCaption(data, options),
  );

  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmPublish, setConfirmPublish] = useState(false);

  const preview = useRef<HTMLCanvasElement>(null);

  const ready =
    !!property.brand && photoIds.length > 0;

  const shareReady =
    status === "PUBLISHED" &&
    data.canShare &&
    !!data.publicUrl;

  const localPath =
    `/p/${encodeURIComponent(property.id)}`;

  useEffect(() => {
    let cancelled = false;

    setRenderError("");

    if (!ready) {
      setRendering(false);
      return;
    }

    setRendering(true);

    const timer = window.setTimeout(() => {
      renderMarketing(current, options)
        .then((canvas) => {
          if (cancelled || !preview.current) return;

          preview.current.width = canvas.width;
          preview.current.height = canvas.height;

          preview.current
            .getContext("2d")
            ?.drawImage(canvas, 0, 0);
        })
        .catch((failure) => {
          if (!cancelled) {
            setRenderError(
              failure instanceof Error
                ? failure.message
                : "Could not render the preview.",
            );
          }
        })
        .finally(() => {
          if (!cancelled) setRendering(false);
        });
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [current, options, ready]);

  async function task(work: () => Promise<void>) {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setMessage("");
    setError("");

    try {
      await work();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function publish(published: boolean) {
    void task(async () => {
      const response = await fetch(
        `/api/properties/${encodeURIComponent(
          property.id,
        )}/publication`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ published }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Publication failed.",
        );
      }

      setStatus(result.status);
      setConfirmPublish(false);

      if (!published) setIncludeQR(false);

      setMessage(
        published
          ? "Website published. Review it using Open website."
          : "Website unpublished. Visitors can no longer open it.",
      );
    });
  }

  function exportFile() {
    void task(async () => {
      if (!ready) {
        throw new Error(
          "Save a Brand Kit and select a property photo first.",
        );
      }

      const canvas = await renderMarketing(
        current,
        options,
      );

      await downloadArtwork(
        canvas,
        `urbannest-${property.id}-${format}-${design}`,
        format === "flyer",
      );

      setMessage(
        format === "flyer"
          ? "PDF flyer downloaded."
          : "Social graphic downloaded.",
      );
    });
  }

  function copy(text: string) {
    void task(async () => {
      if (!navigator.clipboard) {
        throw new Error(
          "Clipboard access is unavailable. Select and copy the text manually.",
        );
      }

      await navigator.clipboard.writeText(text);
      setMessage("Copied to clipboard.");
    });
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Property marketing
          </p>
          <h1 className="mt-2 break-words text-3xl font-semibold">
            {property.title}
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            One listing. Your website, social posts and flyer.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/dashboard/properties/${property.id}/edit`}
            className={secondary}
          >
            Edit property
          </Link>

          <Link
            href={`/preview/properties/${property.id}`}
            className={secondary}
          >
            Website design
          </Link>

          <Link
            href="/dashboard/brand-kit"
            className={secondary}
          >
            Brand kit
          </Link>
        </div>
      </div>

      <section
        className="mb-6 rounded-xl border border-stone-200 bg-white p-5"
        aria-label="Website publishing"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">
              Property website
              <span className="ml-2 rounded bg-stone-100 px-2 py-1 text-xs font-normal">
                {status === "PUBLISHED"
                  ? "Published"
                  : status === "ARCHIVED"
                    ? "Archived"
                    : "Draft"}
              </span>
            </h2>

            <p className="mt-2 max-w-2xl text-sm text-stone-500">
              Publishing displays the property details,
              all uploaded photos and your Brand Kit contact
              details. Saved edits update the published page.
            </p>
          </div>

          {status === "PUBLISHED" ? (
            <div className="flex flex-wrap gap-2">
              <a
                className={secondary}
                href={localPath}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open website ↗
              </a>

              <button
                className={secondary}
                disabled={busy}
                onClick={() => publish(false)}
              >
                Unpublish
              </button>
            </div>
          ) : (
            <button
              className={primary}
              disabled={
                busy ||
                !property.brand ||
                !property.photos.length
              }
              onClick={() => setConfirmPublish(true)}
            >
              Publish website
            </button>
          )}
        </div>

        {confirmPublish && (
          <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-4">
            <p className="text-sm">
              Make this property and your agent contact
              details accessible to visitors?
            </p>

            <div className="mt-3 flex gap-3">
              <button
                className={primary}
                disabled={busy}
                onClick={() => publish(true)}
              >
                Confirm publish
              </button>

              <button
                className={secondary}
                disabled={busy}
                onClick={() => setConfirmPublish(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {!data.canShare && (
          <p className="mt-4 text-xs leading-5 text-amber-800">
            Public sharing is not configured for this
            workspace yet. You can still preview your
            website and download graphics.
          </p>
        )}

        {shareReady && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input
              readOnly
              aria-label="Published property URL"
              value={data.publicUrl}
              className="min-w-0 flex-1 rounded border border-stone-200 px-3 py-2 text-sm"
            />

            <button
              className={secondary}
              disabled={busy}
              onClick={() => copy(data.publicUrl)}
            >
              Copy link
            </button>

            <button
              className={secondary}
              disabled={busy}
              onClick={() =>
                void task(async () => {
                  const url = await QRCode.toDataURL(
                    data.publicUrl,
                    {
                      width: 1200,
                      margin: 4,
                      errorCorrectionLevel: "M",
                    },
                  );

                  downloadBlob(
                    await (await fetch(url)).blob(),
                    `property-${property.id}-qr.png`,
                  );

                  setMessage("QR code downloaded.");
                })
              }
            >
              Download QR
            </button>
          </div>
        )}
      </section>

      {!property.brand && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          Save your agent details in{" "}
          <Link
            href="/dashboard/brand-kit"
            className="font-semibold underline"
          >
            Brand kit
          </Link>{" "}
          to create branded materials.
        </div>
      )}

      {!property.photos.length && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          Upload property photos in the editor to start
          creating marketing materials.
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <fieldset
          disabled={busy}
          className="min-w-0 space-y-5 rounded-xl border border-stone-200 bg-white p-5"
        >
          <legend className="sr-only">
            Marketing design options
          </legend>

          <h2 className="text-lg font-semibold">
            Create your material
          </h2>

          <label className="block text-sm font-medium">
            Format
            <select
              aria-label="Format"
              className={control}
              value={format}
              onChange={(event) =>
                setFormat(event.target.value as Format)
              }
            >
              {Object.entries(FORMATS).map(([id, item]) => (
                <option key={id} value={id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium">
            Design
            <select
              aria-label="Design"
              className={control}
              value={design}
              onChange={(event) =>
                setDesign(event.target.value as Design)
              }
            >
              <option value="clean">Clean</option>
              <option value="editorial">Editorial</option>
              <option value="bold">Bold</option>
            </select>
          </label>

          <label className="block text-sm font-medium">
            Headline
            <input
              className={control}
              value={headline}
              maxLength={60}
              onChange={(event) =>
                setHeadline(event.target.value)
              }
            />
          </label>

          <div className="flex flex-wrap gap-2">
            {[
              "Just Listed",
              "Open House",
              "Price Update",
              "Sold",
            ].map((label) => (
              <button
                type="button"
                key={label}
                onClick={() => setHeadline(label)}
                className="rounded-full border border-stone-200 px-3 py-1 text-xs"
              >
                {label}
              </button>
            ))}
          </div>

          <label className="block text-sm font-medium">
            Extra line{" "}
            <span className="font-normal text-stone-400">
              · optional
            </span>

            <input
              className={control}
              value={subheading}
              maxLength={100}
              placeholder="For example: Open house · Sunday, 1–3 pm"
              onChange={(event) =>
                setSubheading(event.target.value)
              }
            />
          </label>

          <div>
            <p className="text-sm font-medium">
              Choose up to 3 photos{" "}
              <span className="font-normal text-stone-500">
                · {photoIds.length}/3
              </span>
            </p>

            <p className="mt-1 text-xs text-stone-500">
              The first selected photo is the main image.
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {property.photos.map((photo, index) => (
                <label
                  key={photo.id}
                  className={`relative cursor-pointer overflow-hidden rounded-lg border-2 ${
                    photoIds.includes(photo.id)
                      ? "border-[#25483e]"
                      : "border-transparent"
                  }`}
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className="aspect-[4/3] w-full object-cover"
                    loading="lazy"
                  />

                  <input
                    type="checkbox"
                    aria-label={`Use photo ${index + 1}`}
                    checked={photoIds.includes(photo.id)}
                    disabled={
                      !photoIds.includes(photo.id) &&
                      photoIds.length >= 3
                    }
                    className="absolute left-2 top-2 h-4 w-4 accent-[#25483e]"
                    onChange={(event) =>
                      setPhotoIds((ids) =>
                        event.target.checked
                          ? [...ids, photo.id].slice(0, 3)
                          : ids.filter((id) => id !== photo.id),
                      )
                    }
                  />

                  {photoIds.includes(photo.id) && (
                    <span className="absolute bottom-1 right-1 rounded bg-white px-1.5 text-xs">
                      {photoIds.indexOf(photo.id) + 1}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeQR}
              disabled={!shareReady}
              onChange={(event) =>
                setIncludeQR(event.target.checked)
              }
              className="accent-[#25483e]"
            />
            Include property website QR code
          </label>

          <button
            className={`${primary} w-full`}
            disabled={
              !ready ||
              busy ||
              rendering ||
              !!renderError
            }
            onClick={exportFile}
          >
            {busy
              ? "Working…"
              : format === "flyer"
                ? "Download PDF flyer"
                : "Download PNG graphic"}
          </button>
        </fieldset>

        <section
          className="min-w-0 rounded-xl border border-stone-200 bg-stone-100 p-4 sm:p-6 xl:sticky xl:top-4"
          aria-label="Artwork preview"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-medium">
              Export preview
            </h2>

            <span className="text-xs text-stone-500">
              {rendering
                ? "Updating…"
                : FORMATS[format].label}
            </span>
          </div>

          {ready ? (
            <canvas
              ref={preview}
              aria-label="Preview of your branded marketing artwork"
              className={`mx-auto h-auto w-full max-w-[520px] bg-white shadow-sm ${
                rendering || renderError ? "opacity-40" : ""
              }`}
            />
          ) : (
            <div className="flex min-h-80 items-center justify-center rounded-lg border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
              Add your brand details and select a photo
              to preview your design.
            </div>
          )}

          {renderError && (
            <p
              role="alert"
              className="mt-4 text-sm text-red-700"
            >
              {renderError}
            </p>
          )}

          <p className="mt-4 text-xs leading-5 text-stone-500">
            Check photo crops, text and contact details
            before downloading. Headline labels do not
            change the property’s status.
          </p>
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">
              Caption & message
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Built from your saved listing details.
              Edit it for Instagram, email or WhatsApp.
            </p>
          </div>

          <button
            className={secondary}
            disabled={busy}
            onClick={() => {
              setCaption(buildCaption(current, options));
              setMessage(
                "Caption updated from the current listing and headline.",
              );
            }}
          >
            Reset from listing
          </button>
        </div>

        <textarea
          aria-label="Marketing caption"
          value={caption}
          onChange={(event) =>
            setCaption(event.target.value)
          }
          rows={9}
          className={control}
        />

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            className={secondary}
            disabled={busy}
            onClick={() => copy(caption)}
          >
            Copy text
          </button>

          <button
            className={secondary}
            onClick={() =>
              downloadBlob(
                new Blob([caption], {
                  type: "text/plain;charset=utf-8",
                }),
                `property-${property.id}-caption.txt`,
              )
            }
          >
            Download text
          </button>
        </div>
      </section>

      <p
        role="status"
        aria-live="polite"
        className="mt-5 text-sm text-[#25483e]"
      >
        {message}
      </p>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}