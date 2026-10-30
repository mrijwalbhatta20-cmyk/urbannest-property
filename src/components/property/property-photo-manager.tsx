"use client";

import { useRef, useState, useTransition } from "react";
import type { FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

type Photo = {
  id: string;
  filename: string;
  width: number;
  height: number;
};

type Props = {
  propertyId: string;
  coverPhotoId: string | null;
  photos: Photo[];
};

export default function PropertyPhotoManager({
  propertyId,
  coverPhotoId,
  photos,
}: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [working, setWorking] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const busy = working || refreshing;
  const endpoint = `/api/properties/${propertyId}/photos`;

  async function sendRequest(
    options: RequestInit,
    successMessage: string,
  ) {
    setWorking(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(endpoint, options);
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.error ?? `Request failed (${response.status}).`,
        );
      }

      setMessage(successMessage);

      if (options.method === "POST" && inputRef.current) {
        inputRef.current.value = "";
      }

      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setWorking(false);
    }
  }

  async function uploadPhoto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    const file = inputRef.current?.files?.[0];

    if (!file) {
      setError("Choose a photo first.");
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError("Choose a photo smaller than 3 MB.");
      return;
    }

    const body = new FormData();
    body.set("file", file);

    await sendRequest(
      { method: "POST", body },
      "Photo uploaded successfully.",
    );
  }

  async function setCover(photoId: string) {
    if (busy) return;

    await sendRequest(
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId }),
      },
      "Cover photo updated.",
    );
  }

  return (
    <section
      aria-labelledby="property-photos-heading"
      className="mt-8 rounded-xl border border-stone-200 bg-white p-5 sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-[#6a7d65]">
            BRING YOUR LISTING TO LIFE
          </p>
          <h2
            id="property-photos-heading"
            className="mt-2 text-2xl font-semibold tracking-tight"
          >
            Property photos
          </h2>
          <p className="mt-2 text-sm leading-6 text-stone-500">
            Upload your photos and choose the best first impression.
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-500">
          {photos.length} / 20
        </span>
      </div>

      <form
        onSubmit={uploadPhoto}
        className="mt-6 rounded-xl border border-dashed border-[#bdcbb5] bg-[#f5f7f1] p-5"
      >
        <label
          htmlFor="property-photo-file"
          className="block text-sm font-semibold text-[#25483e]"
        >
          Add a property photo
        </label>

        <p className="mt-2 text-xs leading-5 text-stone-500">
          JPG, PNG, or WebP. Up to 3 MB per photo. Upload one at a time.
        </p>

        <input
          ref={inputRef}
          id="property-photo-file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy || photos.length >= 20}
          className="mt-4 block w-full text-sm text-stone-600 file:mr-4 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-[#25483e] disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={busy || photos.length >= 20}
          className="mt-5 rounded-lg bg-[#25483e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#19362e] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Saving…" : "Upload photo"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="mt-4 text-sm text-[#25483e]">
          {message}
        </p>
      )}

      {photos.length === 0 ? (
        <p className="py-10 text-center text-sm text-stone-400">
          Your photo gallery will appear here.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((photo) => {
            const isCover = photo.id === coverPhotoId;

            return (
              <div
                key={photo.id}
                className="overflow-hidden rounded-lg border border-stone-200"
              >
                <div className="relative aspect-[4/3] bg-stone-100">
                  <Image
                    src={`/api/property-photos/${photo.id}`}
                    alt={photo.filename}
                    fill
                    unoptimized
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 33vw"
                  />

                  {isCover && (
                    <span className="absolute top-3 left-3 rounded-full bg-[#25483e] px-3 py-1 text-xs font-semibold text-white">
                      Cover photo
                    </span>
                  )}
                </div>

                <div className="p-4">
                  <p className="truncate text-xs text-stone-500">
                    {photo.filename}
                  </p>

                  <button
                    type="button"
                    disabled={busy || isCover}
                    onClick={() => setCover(photo.id)}
                    className="mt-3 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-[#25483e] hover:bg-[#f1f5ed] disabled:cursor-default disabled:opacity-50"
                  >
                    {isCover ? "Current cover" : "Set as cover"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}