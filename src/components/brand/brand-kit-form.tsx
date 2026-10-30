"use client";

/* eslint-disable @next/next/no-img-element */

import AppIcon from "@/components/ui/app-icon";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

type Slot = "logo" | "headshot";

type Values = {
  agentName: string;
  brokerage: string;
  email: string;
  phone: string;
  website: string;
  brandColor: string;
};

type Initial = Values & {
  revision: string;
  hasLogo: boolean;
  hasHeadshot: boolean;
};

const slots: Slot[] = ["logo", "headshot"];

const fields = [
  {
    name: "agentName",
    label: "Agent name",
    max: 120,
    required: true,
    type: "text",
    placeholder: "Your full name",
  },
  {
    name: "brokerage",
    label: "Brokerage / company",
    max: 160,
    type: "text",
    placeholder: "Your real estate company",
  },
  {
    name: "email",
    label: "Public contact email",
    max: 254,
    required: true,
    type: "email",
    placeholder: "you@example.com",
  },
  {
    name: "phone",
    label: "Contact phone",
    max: 40,
    type: "tel",
    placeholder: "+1 555 123 4567",
  },
  {
    name: "website",
    label: "Your website",
    max: 300,
    type: "url",
    placeholder: "https://example.com",
  },
] as const;

const inputClass =
  "mt-2 min-h-11 w-full min-w-0 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-base font-normal outline-none transition-colors focus:border-[#25483e] focus:ring-2 focus:ring-[#25483e]/15 sm:text-sm";

function useImage(
  file: File | null,
  saved: string | null,
  removed: boolean,
) {
  const [local, setLocal] = useState<{
    file: File;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (!file) {
      setLocal(null);
      return;
    }

    const url = URL.createObjectURL(file);

    setLocal({ file, url });

    return () => URL.revokeObjectURL(url);
  }, [file]);

  return removed
    ? null
    : file && local?.file === file
      ? local.url
      : saved;
}

export default function BrandKitForm({
  initial,
}: {
  initial: Initial;
}) {
  const [values, setValues] = useState<Values>({
    agentName: initial.agentName,
    brokerage: initial.brokerage,
    email: initial.email,
    phone: initial.phone,
    website: initial.website,
    brandColor: initial.brandColor,
  });

  const [saved, setSaved] = useState({
    revision: initial.revision,
    hasLogo: initial.hasLogo,
    hasHeadshot: initial.hasHeadshot,
  });

  const [files, setFiles] = useState<Record<Slot, File | null>>({
    logo: null,
    headshot: null,
  });

  const [removed, setRemoved] = useState({
    logo: false,
    headshot: false,
  });

  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [inputKey, setInputKey] = useState(0);

  const asset = (slot: Slot, exists: boolean) =>
    exists
      ? `/api/brand-kit/assets/${slot}?v=${encodeURIComponent(saved.revision)}`
      : null;

  const logo = useImage(
    files.logo,
    asset("logo", saved.hasLogo),
    removed.logo,
  );

  const headshot = useImage(
    files.headshot,
    asset("headshot", saved.hasHeadshot),
    removed.headshot,
  );

  const previews = { logo, headshot };

  function choose(slot: Slot, file: File | undefined) {
    if (!file) return;

    setMessage("");
    setError("");

    if (
      file.size > 2 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setError("Choose a JPG, PNG, or WebP up to 2 MB.");
      setInputKey((key) => key + 1);
      return;
    }

    setFiles((current) => ({
      ...current,
      [slot]: file,
    }));

    setRemoved((current) => ({
      ...current,
      [slot]: false,
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending.current) return;

    pending.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    const body = new FormData();

    for (const [key, value] of Object.entries(values)) {
      body.set(key, value.trim());
    }

    body.set("revision", saved.revision);

    for (const slot of slots) {
      if (files[slot]) {
        body.set(slot, files[slot]!);
      }

      body.set(`remove_${slot}`, String(removed[slot]));
    }

    try {
      const response = await fetch("/api/brand-kit", {
        method: "POST",
        body,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Could not save your brand kit.",
        );
      }

      setSaved({
        revision: result.revision,
        hasLogo: result.hasLogo,
        hasHeadshot: result.hasHeadshot,
      });

      setFiles({ logo: null, headshot: null });
      setRemoved({ logo: false, headshot: false });
      setInputKey((key) => key + 1);
      setMessage("Brand kit saved.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Connection interrupted. Reload to check whether your changes saved.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[1.25fr_1fr]">
        <fieldset disabled={busy} className="min-w-0 space-y-6 rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6 disabled:opacity-70">
          <legend className="sr-only">Brand details</legend>
          <div><h2 className="flex items-center gap-2 text-sm font-semibold"><AppIcon name="team" size={15} />Agent details</h2><p className="mt-2 text-xs leading-5 text-stone-500">The identity and contact details buyers see on your listings.</p></div>
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map((field) => (
              <label key={field.name} className={`block text-xs font-medium ${field.name === "website" ? "sm:col-span-2" : ""}`}>
                {field.label}{"required" in field && field.required ? " *" : ""}
                <input name={field.name} type={field.type} maxLength={field.max}
                  required={"required" in field && field.required}
                  value={values[field.name]} placeholder={field.placeholder} className={inputClass}
                  onChange={(event) => { setValues({ ...values, [field.name]: event.target.value }); setMessage(""); }} />
              </label>
            ))}
          </div>
          <div className="border-t border-stone-100 pt-5">
            <label htmlFor="brandColor" className="text-xs font-medium">Brand colour</label>
            <div className="mt-2 flex items-center gap-3">
              <input id="brandColor" type="color" value={values.brandColor}
                className="h-11 w-14 cursor-pointer rounded-xl border border-stone-200 bg-white p-1"
                onChange={(event) => { setValues({ ...values, brandColor: event.target.value }); setMessage(""); }} />
              <span className="font-mono text-sm text-stone-500">{values.brandColor.toUpperCase()}</span>
            </div>
          </div>
          <div className="border-t border-stone-100 pt-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><AppIcon name="photos" size={15} />Brand images</h2>
            <p className="mt-1 text-xs leading-5 text-stone-500">JPG, PNG or WebP. Up to 2 MB each. Transparent PNG works well for logos.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {slots.map((slot) => (
                <div key={slot} className="min-w-0 rounded-2xl border border-stone-200 p-4">
                  <label htmlFor={slot} className="text-sm font-medium">{slot === "logo" ? "Company logo" : "Agent headshot"}</label>
                  <div className="my-3 flex h-28 items-center justify-center rounded-xl bg-[#f5f6f3]">
                    {previews[slot] ? <img src={previews[slot]!} alt={`${slot} preview`} className="max-h-20 max-w-full object-contain" />
                      : <span className="flex flex-col items-center gap-2 text-xs text-stone-500"><AppIcon name={slot === "logo" ? "brand" : "team"} size={22} />No image selected</span>}
                  </div>
                  <input key={`${slot}-${inputKey}`} id={slot} type="file" accept="image/jpeg,image/png,image/webp"
                    className="block min-h-11 w-full min-w-0 rounded-lg text-xs text-stone-500 file:mr-2 file:min-h-11 file:cursor-pointer file:rounded-xl file:border file:border-stone-200 file:bg-white file:px-3 file:py-2 file:text-[#25483e] hover:file:bg-stone-50"
                    onChange={(event) => choose(slot, event.target.files?.[0])} />
                  {previews[slot] && <button type="button" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs text-red-700 hover:bg-red-50"
                    onClick={() => { setFiles((current) => ({ ...current, [slot]: null })); setRemoved((current) => ({ ...current, [slot]: true })); setInputKey((key) => key + 1); setMessage(""); }}><AppIcon name="delete" size={12} />Remove image</button>}
                  {removed[slot] && <button type="button" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs text-stone-600 hover:bg-stone-50"
                    onClick={() => setRemoved((current) => ({ ...current, [slot]: false }))}><AppIcon name="retry" size={12} />Undo removal</button>}
                </div>
              ))}
            </div>
          </div>
        </fieldset>

        <aside className="min-w-0 xl:sticky xl:top-24">
          <p className="mb-3 flex items-center gap-2 text-xs font-medium text-stone-500"><AppIcon name="views" size={13} />Live brand preview</p>
          <div className="overflow-hidden rounded-2xl border border-stone-200/70 bg-white shadow-sm">
            <div className="h-1.5" style={{ backgroundColor: values.brandColor }} />
            <div className="space-y-6 p-5 sm:p-7">
              {logo ? <img src={logo} alt="Company logo" className="h-14 max-w-full object-contain object-left" />
                : <p className="break-words text-lg font-semibold">{values.brokerage || "Your company"}</p>}
              <div className="flex items-center gap-4">
                {headshot ? <img src={headshot} alt="Agent headshot" className="h-16 w-16 shrink-0 rounded-full object-cover" />
                  : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xl text-stone-500">{values.agentName.trim().slice(0, 1).toUpperCase() || "A"}</div>}
                <div className="min-w-0">
                  <p className="break-words text-lg font-semibold">{values.agentName || "Your name"}</p>
                  <p className="mt-1 break-words text-sm text-stone-500">{values.brokerage || "Your brokerage"}</p>
                </div>
              </div>
              <div className="space-y-2 border-t border-stone-100 pt-5 text-sm text-stone-600">
                <p className="break-all">{values.email || "you@example.com"}</p>
                {values.phone && <p className="break-words">{values.phone}</p>}
                {values.website && <p className="break-all">{values.website}</p>}
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs leading-5 text-stone-500">Check the contact details you want buyers to see on your marketing materials.</p>
        </aside>
      </div>
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-stone-200 bg-white/95 p-4 shadow-sm backdrop-blur-sm">
        <button disabled={busy} type="submit" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#25483e] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#19362e] disabled:cursor-wait disabled:opacity-60">
          <AppIcon name={busy ? "loading" : "save"} size={14} spinning={busy} />{busy ? "Saving…" : "Save brand kit"}
        </button>
        <p role="status" className="text-sm text-[#25483e]">{message}</p>
        {error && <p role="alert" className="basis-full text-sm text-red-700">{error}</p>}
      </div>
    </form>
  );
}