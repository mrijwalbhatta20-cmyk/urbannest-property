import Image from "next/image";

export type PropertyWebsiteData = {
  title: string;
  location: string;
  address: string;
  formattedPrice: string;
  description: string | null;
  facts: {
    label: string;
    value: string;
  }[];
  coverPhotoId: string | null;
  photos: {
    id: string;
    src: string;
    alt: string;
  }[];
};

export default function ModernTemplate({
  property,
}: {
  property: PropertyWebsiteData;
}) {
  const cover =
    property.photos.find(
      (photo) => photo.id === property.coverPhotoId,
    ) ?? property.photos[0];

  const hasPhotos = property.photos.length > 0;

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#202923]">
      <header className="border-b border-black/10 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <span className="relative block h-12 w-32 shrink-0 sm:w-44">
            <Image
              src="/urbannestlogo.png"
              alt="UrbanNest"
              fill
              priority
              sizes="(max-width: 640px) 128px, 176px"
              className="object-contain object-left"
            />
          </span>

          <nav
            aria-label="Property sections"
            className="flex items-center gap-4 text-sm text-stone-600 sm:gap-6"
          >
            <a
              href="#overview"
              className="transition-colors hover:text-stone-950"
            >
              Overview
            </a>

            {hasPhotos && (
              <a
                href="#gallery"
                className="transition-colors hover:text-stone-950"
              >
                Photos
              </a>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section
          aria-labelledby="property-title"
          className="relative isolate flex min-h-[520px] items-end overflow-hidden bg-[#263c32] sm:min-h-[640px]"
        >
          {cover && (
            <Image
              src={cover.src}
              alt={cover.alt}
              fill
              priority
              unoptimized
              sizes="100vw"
              className="object-cover"
            />
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10"
          />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-32 pb-10 text-white sm:px-8 sm:pb-16">
            <p className="mb-5 text-xs font-medium tracking-[0.22em] text-white/80 uppercase">
              {property.location}
            </p>

            <h1
              id="property-title"
              className="max-w-4xl font-serif text-4xl leading-[1.08] break-words sm:text-6xl lg:text-7xl"
            >
              {property.title}
            </h1>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
              <p className="text-2xl font-medium tracking-tight sm:text-3xl">
                {property.formattedPrice}
              </p>

              {hasPhotos && (
                <a
                  href="#gallery"
                  className="inline-flex items-center gap-3 rounded-full border border-white/40 bg-white/10 px-6 py-3 text-sm font-medium backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  Explore photos
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </div>
        </section>

        {property.facts.length > 0 && (
          <section
            aria-label="Property highlights"
            className="border-b border-black/10 bg-white"
          >
            <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-5 py-8 sm:px-8 md:flex md:flex-wrap md:gap-16">
              {property.facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-xs tracking-wide text-stone-500">
                    {fact.label}
                  </dt>

                  <dd className="mt-2 text-2xl font-medium tracking-tight">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section
          id="overview"
          aria-labelledby="overview-heading"
          className="mx-auto grid max-w-7xl scroll-mt-8 gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.6fr_1fr] lg:gap-24"
        >
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#718372] uppercase">
              The property
            </p>

            <h2
              id="overview-heading"
              className="mt-4 font-serif text-3xl tracking-tight sm:text-4xl"
            >
              A closer look.
            </h2>

            {property.description?.trim() ? (
              <p className="mt-6 text-base leading-8 whitespace-pre-wrap text-stone-600 [overflow-wrap:anywhere]">
                {property.description}
              </p>
            ) : (
              <p className="mt-6 text-base leading-8 text-stone-500">
                Property description coming soon.
              </p>
            )}
          </div>

          <aside className="self-start rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
            <h3 className="text-sm font-semibold">
              Property at a glance
            </h3>

            <dl className="mt-6 space-y-5">
              <div>
                <dt className="text-xs text-stone-500">
                  Asking price
                </dt>

                <dd className="mt-1.5 text-xl font-semibold text-[#25483e]">
                  {property.formattedPrice}
                </dd>
              </div>

              <div className="border-t border-stone-100 pt-5">
                <dt className="text-xs text-stone-500">
                  Location
                </dt>

                <dd className="mt-1.5 text-sm leading-6">
                  {property.location}
                </dd>
              </div>

              {property.address && (
                <div className="border-t border-stone-100 pt-5">
                  <dt className="text-xs text-stone-500">
                    Address
                  </dt>

                  <dd className="mt-1.5 text-sm leading-6 break-words">
                    {property.address}
                  </dd>
                </div>
              )}
            </dl>
          </aside>
        </section>

        {hasPhotos && (
          <section
            id="gallery"
            aria-labelledby="gallery-heading"
            className="scroll-mt-8 border-t border-stone-200 bg-[#f0f1eb]"
          >
            <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
              <div className="mb-8 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-[#718372] uppercase">
                    In pictures
                  </p>

                  <h2
                    id="gallery-heading"
                    className="mt-4 font-serif text-3xl sm:text-4xl"
                  >
                    Explore every detail.
                  </h2>
                </div>

                <p className="shrink-0 text-xs text-stone-500">
                  {property.photos.length}{" "}
                  {property.photos.length === 1
                    ? "photo"
                    : "photos"}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {property.photos.map((photo, index) => (
                  <a
                    key={photo.id}
                    href={photo.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open photo ${index + 1} at full size in a new tab`}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25483e]"
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                    />

                    <span className="absolute right-3 bottom-3 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white">
                      View full size ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white px-5 py-8">
        <div className="flex items-center justify-center gap-2 text-xs text-stone-500">
          <Image
            src="/logo.png"
            alt=""
            width={24}
            height={24}
            className="h-6 w-6 object-contain"
          />

          <p>
            Property website powered by{" "}
            <span className="font-semibold text-[#25483e]">
              UrbanNest
            </span>
          </p>
        </div>
      </footer>
    </div>
  );
}