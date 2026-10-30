import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageMotion from "@/components/ui/page-motion";

export const metadata: Metadata = {
  title: "UrbanNest | Property marketing, beautifully simple",
  description:
    "A workspace for your property listings, websites, and marketing.",
};

const photos = {
  house:
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85",
  interior:
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85",
  exterior:
    "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=900&q=85",
};

const templates = [
  {
    name: "Modern",
    description: "Bold photography. Clean, confident details.",
    image: photos.house,
    title: "The Willow Residence",
    location: "AUSTIN, TEXAS",
    style: "bg-[#eef1eb] text-[#263e34]",
  },
  {
    name: "Editorial",
    description: "A considered story for a distinctive home.",
    image: photos.interior,
    title: "Room to slow down.",
    location: "SPACES WITH CHARACTER",
    style: "bg-[#f1e9df] text-[#463d34]",
  },
  {
    name: "Classic",
    description: "Timeless presentation. Effortless browsing.",
    image: photos.exterior,
    title: "Welcome to something special.",
    location: "EXCEPTIONAL HOMES",
    style: "bg-[#263e34] text-white",
  },
];

const primaryButton =
  "inline-flex items-center justify-center gap-3 rounded-lg bg-[#25483e] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#19362e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25483e]";

const secondaryButton =
  "inline-flex items-center justify-center gap-3 rounded-lg border border-stone-300 bg-white px-6 py-3.5 text-sm font-semibold text-stone-800 transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#25483e]";

function Brand() {
  return (
    <Link
      href="/"
      aria-label="UrbanNest home"
      className="inline-flex shrink-0 items-center gap-2 sm:gap-3"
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
        className="h-7 w-auto max-w-[125px] object-contain sm:h-8 sm:max-w-[160px]"
      />
    </Link>
  );
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

function Photo({
  src,
  alt,
  eager = false,
}: {
  src: string;
  alt: string;
  eager?: boolean;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      loading={eager ? "eager" : "lazy"}
      className="object-cover"
      sizes="(max-width: 768px) 100vw, 50vw"
    />
  );
}

export default function HomePage() {
  return (
    <PageMotion>
      <div className="min-h-screen bg-[#f7f6f2] text-[#20231f]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-4"
        >
          Skip to content
        </a>

        <header className="border-b border-stone-200/80 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
            <Brand />

            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-8 text-sm text-stone-600 md:flex"
            >
              <a href="#features" className="hover:text-[#25483e]">
                Features
              </a>
              <a href="#templates" className="hover:text-[#25483e]">
                Templates
              </a>
              <a href="#how-it-works" className="hover:text-[#25483e]">
                How it works
              </a>
            </nav>

            <div className="flex items-center gap-5">
              <Link
                href="/sign-in"
                className="hidden text-sm font-medium hover:text-[#25483e] sm:block"
              >
                Log in
              </Link>

              <Link href="/sign-up" className={primaryButton}>
                Get started
              </Link>
            </div>
          </div>

          <nav
            aria-label="Mobile navigation"
            className="flex justify-center gap-6 border-t border-stone-100 px-4 py-3 text-xs text-stone-600 md:hidden"
          >
            <a href="#features">Features</a>
            <a href="#templates">Templates</a>
            <a href="#how-it-works">How it works</a>
            <Link href="/sign-in" className="sm:hidden">
              Log in
            </Link>
          </nav>
        </header>

        <main id="main-content">
          <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14 lg:py-28">
            <div data-reveal>
              <p className="text-xs font-semibold tracking-[0.2em] text-[#526b5c]">
                PROPERTY MARKETING, SIMPLIFIED
              </p>

              <h1 className="mt-6 max-w-xl text-5xl font-medium leading-[1.06] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
                One listing.
                <br />
                Every marketing
                <br />
                <span className="font-serif italic text-[#526b5c]">
                  possibility.
                </span>
              </h1>

              <p className="mt-7 max-w-md text-base leading-7 text-stone-600 sm:text-lg">
                Give every property a beautiful first impression.
                Bring your listings, presentation, and marketing
                together in one workspace.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/sign-up" className={primaryButton}>
                  Get started <Arrow />
                </Link>

                <a href="#templates" className={secondaryButton}>
                  Explore the designs
                </a>
              </div>

              <p className="mt-6 text-xs text-stone-500">
                Built for independent real estate agents.
              </p>
            </div>

            <div className="relative pb-12 sm:pr-9 lg:pb-16">
              <div className="absolute -inset-4 rounded-[40px] bg-[#e7eadd] sm:inset-0" />

              <div className="relative overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl shadow-stone-900/10">
                <div className="flex items-center gap-1.5 border-b border-stone-100 px-4 py-3">
                  <span className="h-2 w-2 rounded-full bg-stone-300" />
                  <span className="h-2 w-2 rounded-full bg-stone-300" />
                  <span className="h-2 w-2 rounded-full bg-stone-300" />

                  <span className="ml-auto text-[10px] text-stone-400">
                    PROPERTY WEBSITE PREVIEW
                  </span>
                </div>

                <div className="relative aspect-[4/3]">
                  <Photo
                    src={photos.house}
                    alt="Contemporary home with large windows and a landscaped garden"
                    eager
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

                  <div className="absolute bottom-6 left-5 right-5 text-white sm:left-7">
                    <p className="text-[10px] tracking-[0.22em]">
                      AUSTIN, TEXAS
                    </p>
                    <h2 className="mt-2 font-serif text-3xl sm:text-4xl">
                      The Willow Residence
                    </h2>
                    <p className="mt-3 text-xs text-white/85">
                      4 bedrooms · 3 bathrooms · 2,850 sq ft
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between px-6 py-5">
                  <p className="text-sm font-semibold">
                    $1,250,000
                  </p>
                  <span className="text-[10px] tracking-widest text-stone-500">
                    SAMPLE LISTING
                  </span>
                </div>
              </div>

              <div className="absolute bottom-0 right-0 w-36 rotate-3 rounded-lg border border-stone-200 bg-white p-2.5 shadow-xl sm:w-44">
                <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
                  <Photo src={photos.interior} alt="" />
                </div>

                <p className="mt-3 font-serif text-base">
                  A place to call home.
                </p>
                <p className="mt-1 text-[9px] tracking-widest text-stone-500">
                  URBANNEST · BROCHURE CONCEPT
                </p>

                <div className="mt-3 h-px bg-stone-200" />
                <div className="mt-2 h-1 w-4/5 bg-stone-100" />
                <div className="mb-2 mt-1.5 h-1 w-3/5 bg-stone-100" />
              </div>
            </div>
          </section>

          <section
            id="how-it-works"
            className="scroll-mt-6 border-y border-stone-200 bg-white"
          >
            <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
              <div data-reveal className="mb-10 max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#526b5c]">
                  A simpler process
                </p>
                <h2 className="mt-4 text-3xl font-medium tracking-tight sm:text-4xl">
                  From listing details to a considered presentation.
                </h2>
              </div>

              <div className="grid gap-8 md:grid-cols-3">
                {[
                  {
                    number: "01",
                    title: "Start with the property",
                    text: "Add the address, asking price, description and the details buyers want to know.",
                  },
                  {
                    number: "02",
                    title: "Give the photos room",
                    text: "Upload your gallery, choose a cover and keep the strongest images together.",
                  },
                  {
                    number: "03",
                    title: "Find the right design",
                    text: "Try three layouts with your own photos, then save the one that fits your listing.",
                  },
                ].map((step) => (
                  <article
                    key={step.number}
                    data-reveal
                    className="border-t border-stone-200 pt-5"
                  >
                    <span className="text-xs text-[#687c6d]">
                      {step.number}
                    </span>
                    <h3 className="mt-4 text-lg font-semibold">
                      {step.title}
                    </h3>
                    <p className="mt-3 max-w-sm text-sm leading-7 text-stone-600">
                      {step.text}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section
            id="features"
            className="mx-auto grid max-w-7xl scroll-mt-6 items-center gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-20"
          >
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <div className="relative aspect-[4/3]">
                <Photo
                  src={photos.interior}
                  alt="Bright living room with a neutral palette and generous seating"
                />
              </div>

              <div className="flex items-center justify-between gap-3 p-5">
                <span className="text-sm font-medium">
                  Space for every detail.
                </span>
                <span className="text-xs text-stone-500">
                  Sample property photo
                </span>
              </div>
            </div>

            <div data-reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#526b5c]">
                Built around your listing
              </p>

              <h2 className="mt-4 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
                A good property deserves a clear story.
              </h2>

              <p className="mt-5 text-base leading-8 text-stone-600">
                Bring the images, the essentials and the setting
                together. Keep the presentation focused on what
                makes the property worth a closer look.
              </p>

              <div className="mt-8 divide-y divide-stone-200">
                {[
                  [
                    "A complete gallery",
                    "Display every uploaded photo with a larger image viewer.",
                  ],
                  [
                    "Details that are easy to find",
                    "Present the price, rooms, floor area and location clearly.",
                  ],
                  [
                    "A design that fits",
                    "Switch between Modern, Editorial and Classic without entering your property details again.",
                  ],
                ].map(([title, text]) => (
                  <div key={title} className="py-5">
                    <h3 className="text-sm font-semibold">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-stone-600">
                      {text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section
            id="templates"
            className="scroll-mt-6 border-y border-stone-200 bg-white"
          >
            <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
              <div
                data-reveal
                className="mb-10 flex flex-wrap items-end justify-between gap-5"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#526b5c]">
                    The design collection
                  </p>
                  <h2 className="mt-4 text-3xl font-medium tracking-tight sm:text-4xl">
                    One property. Your choice of style.
                  </h2>
                </div>

                <p className="max-w-xs text-sm leading-7 text-stone-500">
                  Choose a template in your property preview
                  and see it with your own images.
                </p>
              </div>

              <div className="grid gap-8 md:grid-cols-3">
                {templates.map((template) => (
                  <article key={template.name} data-reveal>
                    <div
                      className={`overflow-hidden rounded-xl border border-stone-200 ${template.style}`}
                    >
                      <div
                        className={`p-5 ${
                          template.name === "Classic"
                            ? "text-center"
                            : ""
                        }`}
                      >
                        <p className="text-[9px] tracking-[0.18em]">
                          {template.location}
                        </p>
                        <h3 className="mt-3 min-h-14 font-serif text-2xl">
                          {template.title}
                        </h3>
                      </div>

                      <div className="relative aspect-[4/3]">
                        <Photo
                          src={template.image}
                          alt={`${template.name} design concept with sample property photography`}
                        />
                      </div>

                      <div className="px-5 py-3 text-[10px] uppercase tracking-wider opacity-75">
                        Sample design
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      <h4 className="text-lg font-semibold">
                        {template.name}
                      </h4>

                      <Link
                        href="/dashboard"
                        aria-label={`Open your properties to try ${template.name}`}
                        className="text-sm font-medium text-[#25483e]"
                      >
                        Try with a property ↗
                      </Link>
                    </div>

                    <p className="mt-2 text-sm leading-6 text-stone-500">
                      {template.description}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 sm:py-24 md:grid-cols-[0.8fr_1.2fr] md:gap-20">
            <div data-reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#526b5c]">
                A few useful answers
              </p>
              <h2 className="mt-4 text-3xl font-medium tracking-tight">
                Before you begin.
              </h2>
            </div>

            <div className="divide-y divide-stone-200 border-y border-stone-200">
              {[
                [
                  "Can I change the design later?",
                  "Yes. Open a property preview, choose another template and save the design. Your property details and photos stay attached to the same listing.",
                ],
                [
                  "Can I upload several photos at once?",
                  "Yes. Choose multiple JPG, PNG or WebP images. Each property supports up to 20 photos, with a maximum of 3 MB per upload.",
                ],
                [
                  "Do I need to start again to update a listing?",
                  "No. Open the existing property to change its details, add or remove photos, and select a new cover.",
                ],
              ].map(([question, answer]) => (
                <details key={question} className="group py-5">
                  <summary className="cursor-pointer text-sm font-medium leading-6">
                    {question}
                  </summary>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-stone-600">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </section>

          <section className="border-t border-stone-200 bg-[#edf1eb]">
            <div
              data-reveal
              className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center"
            >
              <div>
                <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">
                  Make your next listing feel complete.
                </h2>
                <p className="mt-3 text-sm text-stone-600">
                  Start with a property. Give it a presentation
                  of its own.
                </p>
              </div>

              <Link href="/sign-up" className={primaryButton}>
                Get started <Arrow />
              </Link>
            </div>
          </section>
        </main>

        <footer className="border-t border-stone-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-8 sm:px-8">
            <Brand />

            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap gap-6 text-sm text-stone-600"
            >
              <a href="#templates">Designs</a>
              <Link href="/sign-in">Log in</Link>
              <Link href="/dashboard">Your dashboard</Link>
            </nav>

            <p className="text-xs text-stone-500">
              Property marketing, thoughtfully presented.
            </p>
          </div>
        </footer>
      </div>
    </PageMotion>
  );
}