"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import gsap from "gsap";
import Image from "next/image";
import Link from "next/link";

import PropertyMap from "@/components/maps/property-map";
import PropertyShowcase from "@/components/property-website/property-showcase";
import CinematicCover from "@/components/property-website/cinematic-cover";
import {
  TemplateShell,
  TemplateActions,
  TemplateFeatures,
  TemplateContact,
} from "./template-extras";
import ShowcaseGallery from "./showcase-gallery";
import MortgageCalculator from "./mortgage-calculator";
import PageMotion from "@/components/ui/page-motion";
import { readableAccent } from "@/lib/marketing/types";
import {
  PROPERTY_TEMPLATES,
  type PropertyPresentation,
  type PropertyTemplate,
} from "@/lib/property-templates";
import { savePropertyTemplate } from "@/server/properties/save-template";

function Brand() {
  return (
    <Link
      href="/"
      aria-label="UrbanNest home"
      className="inline-flex shrink-0 items-center gap-3"
    >
      <Image
        src="/logo.png"
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 object-contain"
      />
      <Image
        src="/urbannestlogo.png"
        alt="UrbanNest"
        width={160}
        height={40}
        className="h-8 w-auto max-w-[160px] object-contain"
      />
    </Link>
  );
}

function TemplateThumbnail({ template }: { template: PropertyTemplate }) {
  if (template === "editorial") {
    return (
      <div
        aria-hidden="true"
        className="grid h-16 grid-cols-2 gap-2 rounded bg-[#f1e9df] p-3"
      >
        <div className="space-y-2 pt-1">
          <div className="h-1 w-4/5 bg-[#a0907e]" />
          <div className="h-1 w-3/5 bg-[#bdae9d]" />
        </div>
        <div className="rounded-sm bg-[#c7bba9]" />
      </div>
    );
  }

  if (template === "classic") {
    return (
      <div
        aria-hidden="true"
        className="flex h-16 flex-col items-center justify-center gap-2 rounded bg-[#25483e] p-3"
      >
        <div className="h-1 w-12 bg-white/60" />
        <div className="h-5 w-full rounded-sm bg-white/20" />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="h-16 space-y-2 rounded bg-[#eaf0ec] p-3">
      <div className="h-1 w-12 bg-[#82988b]" />
      <div className="h-6 rounded-sm bg-[#b5c6b9]" />
    </div>
  );
}

export function PropertySite({
  data,
  template,
}: {
  data: PropertyPresentation;
  template: PropertyTemplate;
}) {
  if (template === "modern") return <PropertyShowcase data={data} />;
  const brand = data.brand;
  const colour = brand?.brandColor ?? "#25483e";

  const theme = {
    "--brand-accent": readableAccent(colour),
    "--brand-colour": colour,
  } as CSSProperties;

  const gallery = data.photos.filter(
    (photo) => photo.category !== "FLOOR_PLAN",
  );
  const plans = data.photos.filter((photo) => photo.category === "FLOOR_PLAN");
  const cover =
    gallery.find((photo) => photo.id === data.coverPhotoId) ?? gallery[0];

  const editorial = template === "editorial";
  const classic = template === "classic";

  const titleClass =
    editorial || classic ? "font-serif font-normal" : "font-semibold";

  const mapUrl =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(data.address);

  const coverImage = cover ? (
    <CinematicCover
      key={cover.id}
      src={cover.src}
      alt={cover.alt}
      sizes={editorial ? "(max-width: 1024px) 100vw, 55vw" : "100vw"}
    />
  ) : (
    <div className="flex h-full min-h-64 items-center justify-center bg-stone-100 p-6 text-sm text-stone-500">
      Add photos in the property editor.
    </div>
  );

  return (
    <TemplateShell data={data} template={template}>
      <PageMotion>
        <div
          style={theme}
          className={
            editorial
              ? "bg-[#faf7f2] text-[#302b25]"
              : "bg-[#fafaf8] text-stone-900"
          }
        >
          <header className="border-b border-stone-200 bg-white">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-5">
              {brand ? (
                <a href="#" className="inline-flex min-w-0 items-center gap-3">
                  {brand.logo ? (
                    <Image
                      unoptimized
                      src={brand.logo}
                      alt={brand.brokerage || brand.agentName}
                      width={180}
                      height={64}
                      className="max-h-14 w-auto max-w-[180px] object-contain"
                    />
                  ) : (
                    <span className="break-words text-lg font-semibold">
                      {brand.brokerage || brand.agentName}
                    </span>
                  )}
                </a>
              ) : (
                <Brand />
              )}

              <nav
                aria-label="Property sections"
                className="flex flex-wrap gap-5 text-sm text-stone-600"
              >
                <a
                  href="#overview"
                  className="hover:text-[var(--brand-accent)]"
                >
                  Overview
                </a>

                {gallery.length > 0 && (
                  <a
                    href="#gallery"
                    className="hover:text-[var(--brand-accent)]"
                  >
                    Gallery
                  </a>
                )}

                <a href="#details" className="hover:text-[var(--brand-accent)]">
                  Details
                </a>

                <a
                  href="#location"
                  className="hover:text-[var(--brand-accent)]"
                >
                  Location
                </a>

                <a
                  href="#features"
                  className="hover:text-[var(--brand-accent)]"
                >
                  Features
                </a>
                <a
                  href="#floor-plans"
                  className="hover:text-[var(--brand-accent)]"
                >
                  Floor plans
                </a>
                <a
                  href="#mortgage"
                  className="hover:text-[var(--brand-accent)]"
                >
                  Mortgage
                </a>
                {
                  <a
                    href="#contact"
                    className="font-semibold text-[var(--brand-accent)]"
                  >
                    Contact agent
                  </a>
                }
              </nav>
            </div>
          </header>

          <main>
            {editorial ? (
              <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:py-16">
                <div data-reveal>
                  <p className="text-xs uppercase tracking-[0.2em] text-stone-500">
                    {data.location}
                  </p>

                  <h1 className="mt-6 break-words font-serif text-4xl leading-[1.08] tracking-tight sm:text-6xl">
                    {data.title}
                  </h1>

                  <div className="mt-8 border-t border-stone-300 pt-6">
                    <p className="text-xs text-stone-500">Asking price</p>
                    <p className="mt-2 text-2xl font-medium">{data.price}</p>
                  </div>

                  <TemplateActions data={data} />
                  <a
                    href="#overview"
                    className="mt-8 inline-block text-sm underline underline-offset-8"
                  >
                    Discover the property ↓
                  </a>
                </div>

                <div className="relative aspect-[4/5] overflow-hidden bg-stone-100 sm:aspect-[5/4] lg:aspect-[4/5]">
                  {coverImage}
                </div>
              </section>
            ) : classic ? (
              <section>
                <div
                  data-reveal
                  className="mx-auto max-w-4xl px-6 py-12 text-center sm:py-16"
                >
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)]">
                    {data.location}
                  </p>

                  <h1 className="mt-5 break-words font-serif text-4xl leading-tight tracking-tight sm:text-6xl">
                    {data.title}
                  </h1>

                  <p className="mt-5 text-xl font-medium text-[var(--brand-accent)]">
                    {data.price}
                  </p>
                  <div className="flex justify-center text-left">
                    <TemplateActions data={data} />
                  </div>
                </div>

                <div className="relative mx-auto aspect-[4/3] max-w-[1600px] overflow-hidden bg-stone-100 sm:aspect-[21/9]">
                  {coverImage}
                </div>
              </section>
            ) : (
              <section className="mx-auto max-w-7xl px-6 pt-10 sm:pt-12">
                <div
                  data-reveal
                  className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
                >
                  <div className="min-w-0 max-w-3xl">
                    <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)]">
                      {data.location}
                    </p>

                    <h1 className="mt-3 break-words text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                      {data.title}
                    </h1>
                  </div>

                  <div className="shrink-0">
                    <p className="text-xs text-stone-500">Asking price</p>
                    <p className="mt-2 text-2xl font-semibold text-[var(--brand-accent)]">
                      {data.price}
                    </p>
                  </div>
                </div>

                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100 sm:aspect-[16/9] lg:aspect-[21/10]">
                  {coverImage}
                </div>
              </section>
            )}

            {gallery.length > 0 && (
              <div className="mx-auto flex max-w-6xl justify-end px-6 pt-4">
                <a
                  href="#gallery"
                  className="text-sm font-medium text-[var(--brand-accent)] underline underline-offset-4"
                >
                  View all {gallery.length} photos ↗
                </a>
              </div>
            )}

            <section
              id="overview"
              className="mx-auto max-w-6xl scroll-mt-6 px-6 py-12 sm:py-16"
            >
              {data.facts.length > 0 && (
                <dl
                  data-reveal
                  className="mb-12 grid grid-cols-2 gap-6 border-b border-stone-200 pb-8 sm:grid-cols-3"
                >
                  {data.facts.map((fact) => (
                    <div key={fact.label}>
                      <dt className="text-xs text-stone-500">{fact.label}</dt>
                      <dd className="mt-2 text-3xl font-medium text-[var(--brand-accent)]">
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
                <div data-reveal>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)]">
                    A closer look
                  </p>

                  <h2
                    className={`mt-3 text-3xl tracking-tight sm:text-4xl ${titleClass}`}
                  >
                    About this property.
                  </h2>

                  <p className="mt-6 whitespace-pre-line break-words text-base leading-8 text-stone-600">
                    {data.description ||
                      "Add a description in the property editor to introduce the home and highlight its best features."}
                  </p>
                </div>

                <aside
                  id="location"
                  className="min-w-0 scroll-mt-6 self-start rounded-xl border border-stone-200 bg-white p-6"
                >
                  <h2 className="text-base font-semibold">Location</h2>

                  {data.mapLocation ? (
                    <div className="mt-4 min-w-0 text-sm text-stone-700 [overflow-wrap:anywhere] [&_.un-muted]:text-stone-600 [&_.un-map-controls_a]:ml-0 [&_.un-map-controls_button]:border-stone-300 [&_.un-map-controls_button[aria-pressed=true]]:bg-[var(--brand-accent)] [&_.un-map-controls_button[aria-pressed=true]]:text-white [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50 [&_a]:text-[var(--brand-accent)] [&_a]:underline [&_a]:underline-offset-4">
                      <PropertyMap
                        key={`${data.id}-${data.mapLocation.exact}`}
                        location={data.mapLocation}
                      />
                    </div>
                  ) : (
                    <>
                      <p className="mt-3 text-sm leading-7 text-stone-600">
                        {data.address}
                      </p>
                      <p className="mt-2 text-xs text-stone-500">
                        The agent has not pinned this property yet.
                      </p>
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 inline-flex rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-medium text-[var(--brand-accent)] hover:bg-stone-50"
                      >
                        Open in Google Maps ↗
                      </a>
                    </>
                  )}

                  <div className="mt-6 border-t border-stone-100 pt-5">
                    <p className="text-xs text-stone-500">Asking price</p>
                    <p className="mt-2 text-xl font-semibold text-[var(--brand-accent)]">
                      {data.price}
                    </p>
                  </div>
                </aside>
              </div>
            </section>

            <section
              id="gallery"
              className="mx-auto max-w-6xl min-w-0 px-6 py-12 sm:py-16"
            >
              <h2
                className={`mb-6 text-3xl tracking-tight sm:text-4xl ${titleClass}`}
              >
                Gallery
              </h2>
              <ShowcaseGallery photos={gallery} />
            </section>
            <section
              id="features"
              className="mx-auto max-w-6xl px-6 py-12 sm:py-16"
            >
              <h2
                className={`mb-6 text-3xl tracking-tight sm:text-4xl ${titleClass}`}
              >
                Features
              </h2>
              <TemplateFeatures data={data} />
            </section>
            <section
              id="floor-plans"
              className="mx-auto max-w-6xl px-6 py-12 sm:py-16"
            >
              <h2
                className={`mb-6 text-3xl tracking-tight sm:text-4xl ${titleClass}`}
              >
                Floor plans
              </h2>
              <ShowcaseGallery photos={plans} floorPlans />
            </section>
            <section
              id="mortgage"
              className="mx-auto max-w-6xl px-6 py-12 sm:py-16"
            >
              <div className="grid items-start gap-8 lg:grid-cols-2">
                <div>
                  <h2
                    className={`text-3xl tracking-tight sm:text-4xl ${titleClass}`}
                  >
                    Plan your purchase.
                  </h2>
                  <p className="mt-4 max-w-md text-sm leading-7 text-stone-600">
                    Explore an estimated monthly payment using your own down
                    payment, interest rate and loan term.
                  </p>
                </div>
                {data.listingIntent === "RENT" ? (
                  <p className="un-empty">
                    This is a rental listing. Contact the agent for tenancy
                    costs.
                  </p>
                ) : (
                  <MortgageCalculator
                    price={data.numericPrice ?? 0}
                    currency={data.currency ?? "USD"}
                  />
                )}
              </div>
            </section>

            <section
              id="details"
              className="mx-auto max-w-6xl scroll-mt-6 px-6 py-12 sm:py-16"
            >
              <div data-reveal>
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)]">
                  The essentials
                </p>
                <h2
                  className={`mt-3 text-3xl tracking-tight sm:text-4xl ${titleClass}`}
                >
                  Property details.
                </h2>
              </div>

              <dl className="mt-8 grid gap-x-12 sm:grid-cols-2">
                {data.details.map((detail) => (
                  <div
                    key={detail.label}
                    className="flex justify-between gap-5 border-b border-stone-200 py-4 text-sm"
                  >
                    <dt className="text-stone-500">{detail.label}</dt>
                    <dd className="text-right font-medium">{detail.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <TemplateContact data={data} />
          </main>

          <footer className="border-t border-stone-200 bg-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8">
              <Brand />
              <p className="text-xs text-stone-500">
                Property presentation by UrbanNest
              </p>
            </div>
          </footer>
        </div>
      </PageMotion>
    </TemplateShell>
  );
}

export default function WebsitePreview({
  data,
}: {
  data: PropertyPresentation;
}) {
  const [template, setTemplate] = useState<PropertyTemplate>(data.template);

  const [savedTemplate, setSavedTemplate] = useState<PropertyTemplate>(
    data.template,
  );

  const [displayedTemplate, setDisplayedTemplate] = useState<PropertyTemplate>(
    data.template,
  );

  const [busy, setBusy] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const saving = useRef(false);
  const switching = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  const transition = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    return () => {
      transition.current?.kill();
    };
  }, []);

  function chooseTemplate(next: PropertyTemplate) {
    if (saving.current || switching.current || next === template) return;

    setMessage("");
    setError("");
    setTemplate(next);

    if (
      !stage.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplayedTemplate(next);
      return;
    }

    switching.current = true;
    setAnimating(true);
    transition.current?.kill();

    transition.current = gsap
      .timeline({
        onComplete: () => {
          switching.current = false;
          setAnimating(false);
        },
      })
      .to(stage.current, {
        opacity: 0,
        duration: 0.16,
        ease: "power1.in",
      })
      .call(() => {
        flushSync(() => setDisplayedTemplate(next));
      })
      .to(stage.current, {
        opacity: 1,
        duration: 0.3,
        ease: "power2.out",
        clearProps: "opacity",
      });
  }

  const changed = template !== savedTemplate;

  async function saveDesign() {
    if (saving.current || switching.current || !changed) return;

    saving.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const result = await savePropertyTemplate(data.id, template);

      if (!result.ok) {
        setError(result.error ?? "Unable to save the design.");
        return;
      }

      setSavedTemplate(template);
      setMessage("Design saved for this property.");
    } catch {
      setError("Unable to save the design. Please try again.");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <section
        aria-label="Private website design controls"
        className="border-b border-stone-200 bg-[#f4f5f2] px-5 py-5 text-stone-900"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Website design</p>
              <p className="mt-1 text-xs text-stone-500">
                Private preview · Your saved property details and photos
              </p>
            </div>

            <Link
              href={`/dashboard/properties/${data.id}/marketing`}
              className="text-sm font-medium text-[#25483e] underline underline-offset-4"
            >
              Marketing & publish →
            </Link>

            <Link
              href={`/dashboard/properties/${data.id}/edit`}
              className="text-sm font-medium text-[#25483e] underline underline-offset-4"
            >
              ← Back to editor
            </Link>
          </div>

          <fieldset disabled={busy || animating} className="mt-4">
            <legend className="sr-only">
              Choose a property website template
            </legend>

            <div className="grid gap-3 sm:grid-cols-3">
              {PROPERTY_TEMPLATES.map((option) => (
                <label
                  key={option.id}
                  className={`cursor-pointer rounded-lg border bg-white p-3 ${
                    template === option.id
                      ? "border-[#25483e] ring-1 ring-[#25483e]"
                      : "border-stone-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="website-template"
                      value={option.id}
                      checked={template === option.id}
                      onChange={() => chooseTemplate(option.id)}
                      className="accent-[#25483e]"
                    />
                    <span className="text-sm font-medium">{option.name}</span>
                  </div>

                  <div className="mt-3 hidden sm:block">
                    <TemplateThumbnail template={option.id} />
                  </div>

                  <p className="mt-2 text-xs leading-5 text-stone-500">
                    {option.description}
                  </p>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p
              role="status"
              aria-live="polite"
              className="text-xs text-stone-600"
            >
              {busy
                ? "Saving design…"
                : message ||
                  (changed
                    ? "Unsaved design. Save to keep this template."
                    : "Select a design to preview it below.")}
            </p>

            <button
              type="button"
              disabled={busy || animating || !changed}
              onClick={saveDesign}
              className="rounded-lg bg-[#25483e] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#19362e] disabled:opacity-50"
            >
              {busy ? "Saving…" : changed ? "Save design" : "Design saved"}
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      </section>

      <div ref={stage} aria-busy={animating} inert={animating}>
        <PropertySite
          key={displayedTemplate}
          data={data}
          template={displayedTemplate}
        />
      </div>
    </>
  );
}
