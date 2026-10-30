"use client";
import LocationPicker from "@/components/maps/location-picker";
import {
  emptyLocation,
  hasPin,
  PHOTO_CATEGORIES,
  FEATURES,
} from "@/lib/property-location";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, InputHTMLAttributes, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import AppIcon from "@/components/ui/app-icon";
import { useRouter } from "next/navigation";
import { MARKETS, isMarketCode } from "@/lib/markets";
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from "@/lib/properties/editor";
import type { PropertyEditorValues } from "@/lib/properties/editor";
import { saveProperty } from "@/server/properties/save-property";
type PhotoItem = {
  key: string;
  id?: string;
  file?: File;
  url: string;
  name: string;
  error?: string;
  caption?: string;
  category?: string;
};
const inputStyle =
  "mt-2 block min-h-11 w-full min-w-0 rounded-lg border border-[#dedfd8] bg-white px-3 py-2.5 text-base text-[#252a26] outline-none transition-colors placeholder:text-stone-400 focus:border-[#68745c] focus:ring-2 focus:ring-[#68745c]/15 disabled:bg-[#f5f5f1] disabled:text-stone-500 sm:text-sm";
const focusStyle =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#68745c]";

function EditorSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid min-w-0 gap-5 border-b border-[#e8e9e2] p-5 last:border-b-0 sm:p-7 md:grid-cols-[160px_minmax(0,1fr)] md:gap-8"
    >
      <div>
        <h2 id={id} className="text-sm font-semibold text-[#252a26]">
          {title}
        </h2>
        <p className="mt-2 max-w-xs text-xs leading-5 text-stone-500">
          {description}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
function Field({
  label,
  name,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
}) {
  return (
    <label htmlFor={name} className="block text-xs font-medium text-stone-700">
      {label}
      <input id={name} name={name} className={inputStyle} {...props} />
    </label>
  );
}
export default function PropertyEditor({
  initial,
}: {
  initial?: PropertyEditorValues;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"location" | "details">("location");
  const [location, setLocation] = useState(
    initial?.propertyLocation ?? {
      ...emptyLocation,
      addressComponents: {
        ...emptyLocation.addressComponents,
        street: initial?.addressLine1 ?? "",
        city: initial?.city ?? "",
        region: initial?.region ?? "",
        postalCode: initial?.postalCode ?? "",
      },
    },
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const propertyId = useRef<string | null>(initial?.id ?? null);
  const creationId = useRef<string | null>(null);
  const saving = useRef(false);
  const objectUrls = useRef(new Set<string>());
  const removedPhotoIds = useRef(new Set<string>());
  const attemptedUploads = useRef(new Set<string>());
  const [market, setMarket] = useState(initial?.market ?? "US");
  const [savedId, setSavedId] = useState(initial?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [removalCount, setRemovalCount] = useState(0);
  const [photos, setPhotos] = useState<PhotoItem[]>(() =>
    (initial?.photos ?? []).map((photo) => ({
      key: photo.id,
      id: photo.id,
      name: photo.filename,
      caption: photo.caption ?? "",
      category: photo.category ?? "OTHER",
      url: `/api/property-photos/${photo.id}`,
    })),
  );
  const [coverKey, setCoverKey] = useState<string | null>(
    initial?.coverPhotoId ?? initial?.photos[0]?.id ?? null,
  );
  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);
  const currency = isMarketCode(market) ? MARKETS[market].currency : "USD";
  function addFiles(incoming: File[]) {
    if (saving.current) return;
    const accepted: PhotoItem[] = [];
    const errors: string[] = [];
    const signatures = new Set(
      photos
        .filter((photo) => photo.file)
        .map(
          (photo) =>
            `${photo.file!.name}:${photo.file!.size}:${photo.file!.lastModified}`,
        ),
    );
    for (const file of incoming) {
      if (photos.length + accepted.length >= MAX_PHOTOS) {
        errors.push(`You can add up to ${MAX_PHOTOS} photos.`);
        break;
      }
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size === 0
      ) {
        errors.push(`${file.name}: choose a JPG, PNG or WebP image.`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        errors.push(`${file.name}: the maximum size is 3 MB.`);
        continue;
      }
      const signature = `${file.name}:${file.size}:${file.lastModified}`;
      if (signatures.has(signature)) continue;
      signatures.add(signature);
      const url = URL.createObjectURL(file);
      objectUrls.current.add(url);
      accepted.push({
        key: crypto.randomUUID(),
        name: file.name,
        url,
        file,
      });
    }
    if (accepted.length) {
      setPhotos((current) => [...current, ...accepted]);
      setCoverKey((current) => current ?? accepted[0].key);
    }
    setSelectionError(errors.join(" "));
    if (fileInput.current) {
      fileInput.current.value = "";
    }
  }
  function removePhoto(photo: PhotoItem) {
    if (saving.current) return;
    const remaining = photos.filter((item) => item.key !== photo.key);
    setPhotos(remaining);
    if (coverKey === photo.key) {
      setCoverKey(remaining[0]?.key ?? null);
    }
    // An attempted upload may have succeeded even if its response was lost.
    if (photo.id || attemptedUploads.current.has(photo.key)) {
      removedPhotoIds.current.add(photo.id ?? photo.key);
      setRemovalCount(removedPhotoIds.current.size);
    }
    if (photo.file) {
      URL.revokeObjectURL(photo.url);
      objectUrls.current.delete(photo.url);
    }
    setSelectionError("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    if (!hasPin(location)) {
      setError("Pin the property location to continue.");
      setStep("location");
      return;
    }
    const form = new FormData(event.currentTarget);
    form.set("propertyLocation", JSON.stringify(location));
    creationId.current ??= crypto.randomUUID();
    form.set("creationId", creationId.current);
    form.set("market", market);
    if (propertyId.current) {
      form.set("propertyId", propertyId.current);
    }
    saving.current = true;
    setBusy(true);
    setError("");
    setProgress("Saving property…");
    try {
      const result = await saveProperty(form);
      if (!result.ok) {
        throw new Error(result.error);
      }
      propertyId.current = result.id;
      setSavedId(result.id);
      for (const photoId of [...removedPhotoIds.current]) {
        setProgress("Removing selected photos…");
        const response = await fetch(`/api/properties/${result.id}/photos`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoId }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            payload?.error ?? "Could not remove a photo. Save again to retry.",
          );
        }
        removedPhotoIds.current.delete(photoId);
        setRemovalCount(removedPhotoIds.current.size);
      }
      const resolvedIds = new Map(
        photos
          .filter((photo) => photo.id)
          .map((photo) => [photo.key, photo.id!]),
      );
      const pending = photos.filter((photo) => photo.file);
      let failed = 0;
      for (let index = 0; index < pending.length; index++) {
        const photo = pending[index];
        setProgress(`Uploading photo ${index + 1} of ${pending.length}…`);
        try {
          const body = new FormData();
          body.set("file", photo.file!);
          body.set("uploadId", photo.key);
          attemptedUploads.current.add(photo.key);
          const response = await fetch(`/api/properties/${result.id}/photos`, {
            method: "POST",
            body,
          });
          const payload = await response.json().catch(() => null);
          if (!response.ok || typeof payload?.photo?.id !== "string") {
            throw new Error(payload?.error ?? "Upload failed. Try again.");
          }
          const id: string = payload.photo.id;
          resolvedIds.set(photo.key, id);
          setPhotos((current) =>
            current.map((item) =>
              item.key === photo.key
                ? {
                    key: item.key,
                    id,
                    name: photo.name,
                    caption: photo.caption ?? "",
                    category: photo.category ?? "OTHER",
                    url: `/api/property-photos/${id}`,
                  }
                : item,
            ),
          );
          URL.revokeObjectURL(photo.url);
          objectUrls.current.delete(photo.url);
        } catch (uploadError) {
          failed++;
          setPhotos((current) =>
            current.map((item) =>
              item.key === photo.key
                ? {
                    ...item,
                    error:
                      uploadError instanceof Error
                        ? uploadError.message
                        : "Upload failed.",
                  }
                : item,
            ),
          );
        }
      }
      const coverId = coverKey ? resolvedIds.get(coverKey) : undefined;
      if (coverId) {
        setProgress("Saving cover photo…");
        const response = await fetch(`/api/properties/${result.id}/photos`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoId: coverId }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            payload?.error ??
              "Photos saved, but the cover could not be updated. Save again to retry.",
          );
        }
      }
      const metadata = photos
        .filter((p) => resolvedIds.has(p.key))
        .map((p) => ({
          id: resolvedIds.get(p.key),
          caption: p.caption ?? "",
          category: p.category ?? "OTHER",
        }));
      for (let offset = 0; offset < metadata.length; offset += 5) {
        const metadataResponse = await fetch(
          `/api/properties/${result.id}/photo-details`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              photos: metadata.slice(offset, offset + 5),
            }),
          },
        );
        if (!metadataResponse.ok) {
          const body = await metadataResponse.json().catch(() => null);
          throw new Error(
            body?.error ??
              "Photo captions could not be saved. Save again to retry.",
          );
        }
      }
      if (failed) {
        throw new Error(
          `Property saved. ${failed} photo${failed === 1 ? " was" : "s were"} not uploaded. Save again to retry, or remove the failed selection.`,
        );
      }
      setProgress("Saved. Opening your properties…");
      router.push("/dashboard/properties");
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save. Please try again.",
      );
      setProgress("");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-5xl text-[#252a26]">
      <Link
        href="/dashboard/properties"
        className={`inline-flex min-h-11 items-center gap-2 rounded text-xs text-stone-500 hover:text-[#252a26] ${focusStyle}`}
      >
        <AppIcon name="back" size={14} />
        <span>Back to properties</span>
      </Link>

      <div className="mb-7 mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#737b68]">
            Property editor
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            {initial ? "Edit property" : "Create property"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-stone-500">
            Prepare the details and photos for your listing.
          </p>
        </div>
        <span className="rounded-full border border-[#dedfd8] bg-white px-3 py-1.5 text-xs text-stone-500">
          * Required fields
        </span>
      </div>

      {step === "location" && (
        <LocationPicker
          value={location}
          onChange={setLocation}
          onContinue={() => {
            setStep("details");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}
      <div hidden={step !== "details"}>
        <button
          type="button"
          onClick={() => setStep("location")}
          className="mb-4 min-h-11 rounded-lg border bg-white px-4 py-2 text-sm"
        >
          ← Edit property location
        </button>
        <form
          onSubmit={submit}
          aria-busy={busy}
          className="rounded-xl border border-[#dedfd8] bg-white"
        >
          <fieldset disabled={busy} className="min-w-0">
            <EditorSection
              id="website-facts"
              title="Website features"
              description="These details appear on the property website."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  Listing status
                  <select
                    name="listingIntent"
                    defaultValue={initial?.listingIntent ?? "SALE"}
                    className={inputStyle}
                  >
                    <option value="SALE">For sale</option>
                    <option value="RENT">For rent</option>
                    <option value="SOLD">Sold</option>
                  </select>
                </label>
                <Field
                  label="Parking spaces"
                  name="parking"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  defaultValue={initial?.parking}
                />
              </div>
              <fieldset className="mt-5 grid grid-cols-2 gap-3">
                <legend className="mb-3 text-sm">Features</legend>
                {Object.entries(FEATURES).map(([key, label]) => (
                  <label key={key} className="flex gap-2 text-sm">
                    <input
                      name="features"
                      value={key}
                      type="checkbox"
                      defaultChecked={initial?.features?.includes(key)}
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
            </EditorSection>
            <EditorSection
              id="listing-heading"
              title="Listing details"
              description="Give your property a clear title and set its asking price."
            >
              <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field
                    label="Property title *"
                    name="title"
                    defaultValue={initial?.title}
                    placeholder="Modern apartment with a private terrace"
                    minLength={3}
                    maxLength={120}
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="market"
                    className="block text-xs font-medium text-stone-700"
                  >
                    Market *
                    <select
                      id="market"
                      name="market"
                      value={market}
                      onChange={(event) => setMarket(event.target.value)}
                      disabled={!!savedId}
                      aria-describedby={savedId ? "market-help" : undefined}
                      className={inputStyle}
                    >
                      {Object.entries(MARKETS).map(([code, value]) => (
                        <option key={code} value={code}>
                          {value.name} ({value.currency})
                        </option>
                      ))}
                    </select>
                  </label>
                  {savedId && (
                    <p
                      id="market-help"
                      className="mt-2 text-xs leading-5 text-stone-500"
                    >
                      Market is fixed after the property is created.
                    </p>
                  )}
                </div>
                <Field
                  label={`Asking price (${currency}) *`}
                  name="price"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="999999999999.99"
                  step="0.01"
                  defaultValue={initial?.price}
                  placeholder="1250000"
                  required
                />
              </div>
            </EditorSection>

            <EditorSection
              id="location-heading"
              title="Location"
              description="Help buyers understand where the property is located."
            >
              <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field
                    label="Street address"
                    name="addressLine1"
                    value={location.addressComponents.street}
                    onChange={(e) =>
                      setLocation({
                        ...location,
                        addressComponents: {
                          ...location.addressComponents,
                          street: e.target.value,
                        },
                      })
                    }
                    placeholder="Street and building number"
                    maxLength={200}
                  />
                </div>
                <Field
                  label="City *"
                  name="city"
                  value={location.addressComponents.city}
                  onChange={(e) =>
                    setLocation({
                      ...location,
                      addressComponents: {
                        ...location.addressComponents,
                        city: e.target.value,
                      },
                    })
                  }
                  placeholder="Enter the city"
                  minLength={2}
                  maxLength={80}
                  required
                />
                <Field
                  label="State / region"
                  name="region"
                  value={location.addressComponents.region}
                  onChange={(e) =>
                    setLocation({
                      ...location,
                      addressComponents: {
                        ...location.addressComponents,
                        region: e.target.value,
                      },
                    })
                  }
                  maxLength={100}
                />
                <Field
                  label="Postal code"
                  name="postalCode"
                  value={location.addressComponents.postalCode}
                  onChange={(e) =>
                    setLocation({
                      ...location,
                      addressComponents: {
                        ...location.addressComponents,
                        postalCode: e.target.value,
                      },
                    })
                  }
                  maxLength={20}
                />
              </div>
            </EditorSection>

            <EditorSection
              id="specifications-heading"
              title="Specifications"
              description="Add the key facts. Leave fields blank when they do not apply."
            >
              <div className="grid min-w-0 grid-cols-2 gap-4 sm:gap-5">
                <Field
                  label="Bedrooms"
                  name="bedrooms"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="100"
                  step="1"
                  defaultValue={initial?.bedrooms}
                  placeholder="—"
                />
                <Field
                  label="Bathrooms"
                  name="bathrooms"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="100"
                  step="0.01"
                  defaultValue={initial?.bathrooms}
                  placeholder="—"
                />
                <Field
                  label="Floor area"
                  name="floorArea"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="9999999999.99"
                  step="0.01"
                  defaultValue={initial?.floorArea}
                  placeholder="—"
                />
                <label
                  htmlFor="floorAreaUnit"
                  className="block text-xs font-medium text-stone-700"
                >
                  Area unit
                  <select
                    id="floorAreaUnit"
                    name="floorAreaUnit"
                    defaultValue={initial?.floorAreaUnit ?? "SQ_FT"}
                    className={inputStyle}
                  >
                    <option value="SQ_FT">Square feet</option>
                    <option value="SQ_M">Square metres</option>
                  </select>
                </label>
              </div>
            </EditorSection>

            <EditorSection
              id="description-heading"
              title="Description"
              description="Describe the property in your own words. Focus on the details buyers will value."
            >
              <label
                htmlFor="description"
                className="block text-xs font-medium text-stone-700"
              >
                About this property
                <textarea
                  id="description"
                  name="description"
                  defaultValue={initial?.description}
                  maxLength={10000}
                  rows={6}
                  placeholder="Layout, natural light, outdoor space and nearby amenities…"
                  className={`${inputStyle} min-h-40 resize-y leading-6`}
                />
              </label>
            </EditorSection>

            <EditorSection
              id="photos-heading"
              title="Property photos"
              description="Add multiple photos and choose the image buyers will see first."
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p
                  id="photos-help"
                  className="text-xs leading-5 text-stone-500"
                >
                  JPG, PNG or WebP · Up to {MAX_PHOTO_BYTES / (1024 * 1024)} MB
                  each
                </p>
                <span className="rounded-full bg-[#f2f3ed] px-2.5 py-1 text-xs tabular-nums text-[#626c58]">
                  {photos.length} / {MAX_PHOTOS} photos
                </span>
              </div>
              <input
                ref={fileInput}
                id="property-photo-files"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  addFiles(Array.from(event.target.files ?? []))
                }
                className="hidden"
                tabIndex={-1}
              />
              <button
                type="button"
                disabled={busy || photos.length >= MAX_PHOTOS}
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!busy) setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  addFiles(Array.from(event.dataTransfer.files));
                }}
                aria-describedby="photos-help"
                className={`flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-7 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusStyle} ${dragging ? "border-[#68745c] bg-[#edf0e7]" : "border-[#cfd2c6] bg-[#f8f9f5] hover:border-[#68745c] hover:bg-[#f0f2ea]"}`}
              >
                <AppIcon name="upload" size={22} className="text-[#68745c]" />
                <span className="text-sm font-medium">
                  {photos.length >= MAX_PHOTOS
                    ? "Photo limit reached"
                    : "Choose photos"}
                </span>
                <span className="text-xs text-stone-500">
                  Select several at once, or drag them here.
                </span>
              </button>

              {selectionError && (
                <p role="alert" className="mt-3 text-xs leading-5 text-red-700">
                  {selectionError}
                </p>
              )}
              {removalCount > 0 && (
                <p
                  role="status"
                  className="mt-3 rounded-md bg-[#f7f3e8] px-3 py-2 text-xs leading-5 text-[#796038]"
                >
                  {removalCount} photo{removalCount === 1 ? "" : "s"} will be
                  removed when you save changes.
                </p>
              )}
              {photos.length > 0 && (
                <div className="mt-5 grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
                  {photos.map((photo) => (
                    <div
                      key={photo.key}
                      className={`min-w-0 overflow-hidden rounded-lg border ${photo.error ? "border-red-300" : coverKey === photo.key ? "border-[#68745c]" : "border-[#e3e4dd]"}`}
                    >
                      <div className="relative aspect-[4/3] bg-[#f1f2ec]">
                        <Image
                          src={photo.url}
                          alt={photo.name}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 45vw, 240px"
                          className="object-cover"
                        />
                        {coverKey === photo.key && (
                          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-[#252a26] px-2 py-1 text-[10px] font-medium text-white">
                            <AppIcon name="check" size={10} />
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => removePhoto(photo)}
                          aria-label={`Remove ${photo.name}`}
                          title="Remove photo"
                          className={`absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg bg-white/95 text-stone-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 ${focusStyle}`}
                        >
                          <AppIcon name="close" size={16} />
                        </button>
                      </div>
                      <div className="p-2.5">
                        <p
                          title={photo.name}
                          className="truncate text-xs text-stone-600"
                        >
                          {photo.name}
                        </p>
                        <p
                          className={`mt-1 text-[10px] ${photo.error ? "text-red-700" : "text-stone-400"}`}
                        >
                          {photo.error
                            ? "Upload needs attention"
                            : photo.file
                              ? "Ready to upload"
                              : "Uploaded"}
                        </p>
                        <button
                          type="button"
                          onClick={() => setCoverKey(photo.key)}
                          disabled={busy}
                          aria-pressed={coverKey === photo.key}
                          className={`mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border px-1.5 py-2 text-xs font-medium transition-colors disabled:opacity-50 ${focusStyle} ${coverKey === photo.key ? "border-[#d9dfcf] bg-[#edf0e7] text-[#4d5e3c]" : "border-[#e3e4dd] bg-white text-stone-600 hover:bg-[#f5f5f1]"}`}
                        >
                          <AppIcon
                            name={coverKey === photo.key ? "check" : "photos"}
                            size={12}
                          />
                          <span>
                            {coverKey === photo.key
                              ? "Cover selected"
                              : "Use as cover"}
                          </span>
                        </button>
                        <label className="mt-3 block text-xs">
                          Category
                          <select
                            aria-label={`Category for ${photo.name}`}
                            className={inputStyle}
                            value={photo.category ?? "OTHER"}
                            onChange={(e) =>
                              setPhotos((items) =>
                                items.map((p) =>
                                  p.key === photo.key
                                    ? { ...p, category: e.target.value }
                                    : p,
                                ),
                              )
                            }
                          >
                            {Object.entries(PHOTO_CATEGORIES).map(
                              ([key, label]) => (
                                <option key={key} value={key}>
                                  {label}
                                </option>
                              ),
                            )}
                          </select>
                        </label>
                        <label className="mt-3 block text-xs">
                          Caption
                          <input
                            aria-label={`Caption for ${photo.name}`}
                            className={inputStyle}
                            maxLength={300}
                            value={photo.caption ?? ""}
                            onChange={(e) =>
                              setPhotos((items) =>
                                items.map((p) =>
                                  p.key === photo.key
                                    ? { ...p, caption: e.target.value }
                                    : p,
                                ),
                              )
                            }
                          />
                        </label>
                        {photo.error && (
                          <p className="mt-2 break-words text-xs leading-5 text-red-700">
                            {photo.error}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-4 text-xs leading-5 text-stone-500">
                Photo uploads, removals and cover changes are applied when you
                save.
              </p>
            </EditorSection>
          </fieldset>

          <div className="sticky bottom-0 z-20 rounded-b-xl border-t border-[#dedfd8] bg-[#fafaf7] px-4 py-4 sm:px-7">
            {error && (
              <p
                role="alert"
                className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-5 text-red-700"
              >
                {error}
              </p>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
              <div
                role="status"
                aria-live="polite"
                className="text-xs leading-5 text-stone-500"
              >
                {progress ||
                  (initial
                    ? "Save to apply your changes."
                    : savedId
                      ? "Draft saved. Retry any remaining photo changes."
                      : "Your property will be saved as a draft.")}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => router.push("/dashboard/properties")}
                  className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[#dedfd8] bg-white px-3 py-2.5 text-sm text-stone-600 hover:bg-[#f0f1eb] disabled:opacity-50 sm:flex-none ${focusStyle}`}
                >
                  <AppIcon
                    name={savedId && !initial ? "back" : "close"}
                    size={14}
                  />
                  <span>
                    {savedId && !initial ? "Back to properties" : "Cancel"}
                  </span>
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#252a26] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#414a42] disabled:cursor-wait disabled:opacity-60 sm:flex-none sm:px-5 ${focusStyle}`}
                >
                  <AppIcon
                    name={
                      busy ? "loading" : initial || savedId ? "save" : "plus"
                    }
                    size={14}
                    spinning={busy}
                  />
                  <span>
                    {busy
                      ? "Saving…"
                      : initial || savedId
                        ? "Save changes"
                        : "Create property"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
