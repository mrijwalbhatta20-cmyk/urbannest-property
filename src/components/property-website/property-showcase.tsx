"use client";
import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPersonSwimming,
  faWarehouse,
  faSeedling,
  faHouseSignal,
  faBuilding,
  faSnowflake,
  faShieldHalved,
  faElevator,
  faPhone,
  faEnvelope,
  faCommentDots,
} from "@fortawesome/free-solid-svg-icons";
import type { PropertyPresentation } from "@/lib/property-templates";
import { FEATURES } from "@/lib/property-location";
import PropertyMap from "@/components/maps/property-map";
import ShowcaseGallery from "./showcase-gallery";
import ViewingDialog from "./viewing-dialog";
import MortgageCalculator from "./mortgage-calculator";
import "./property-showcase.css";
const sections = [
  ["overview", "Overview"],
  ["gallery", "Gallery"],
  ["features", "Features"],
  ["floor-plans", "Floor plans"],
  ["location", "Location"],
  ["mortgage", "Mortgage"],
  ["contact", "Contact"],
];
const icons = {
  pool: faPersonSwimming,
  garage: faWarehouse,
  garden: faSeedling,
  smart_home: faHouseSignal,
  balcony: faBuilding,
  air_conditioning: faSnowflake,
  security: faShieldHalved,
  elevator: faElevator,
};
export default function PropertyShowcase({
  data,
}: {
  data: PropertyPresentation;
}) {
  const root = useRef<HTMLDivElement>(null),
    [active, setActive] = useState("overview"),
    [dialog, setDialog] = useState<"viewing" | "general" | null>(null);
  const gallery = data.photos.filter((p) => p.category !== "FLOOR_PLAN"),
    plans = data.photos.filter((p) => p.category === "FLOOR_PLAN");
  const cover = gallery.find((p) => p.id === data.coverPhotoId) ?? gallery[0],
    brand = data.brand;
  const digits = (brand?.phone ?? "").replace(/\D/g, "");
  const phone = brand?.phone
    ? `tel:${brand.phone.replace(/[^+\d]/g, "")}`
    : null;
  const whatsapp = digits.length >= 8 ? `https://wa.me/${digits}` : null;
  const email = brand?.email ? `mailto:${brand.email}` : null;
  useEffect(() => {
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        let top = -Infinity;
        let candidates = ["overview"];
        for (const [id] of sections) {
          const el = root.current?.querySelector<HTMLElement>(`#${id}`);
          const y = el?.getBoundingClientRect().top;
          if (y != null && y <= 150) {
            if (y > top + 2) {
              top = y;
              candidates = [id];
            } else if (Math.abs(y - top) <= 2) candidates.push(id);
          }
        }
        if (
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 10
        )
          candidates = ["contact"];
        setActive((previous) =>
          candidates.includes(previous) ? previous : candidates[0],
        );
      });
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);
  function jump(id: string) {
    setActive(id);
    root.current?.querySelector(`#${id}`)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  }
  return (
    <div ref={root} className="un-showcase">
      <header className="un-site-nav">
        <a
  href="#overview"
  className="un-site-name"
  aria-label={`${brand?.brokerage || brand?.agentName || data.title} — overview`}
  onClick={(e) => {
    e.preventDefault();
    jump("overview");
  }}
>
  {brand?.logo ? (
    <img
      src={brand.logo}
      alt={brand.brokerage || `${brand.agentName} logo`}
      style={{
        display: "block",
        height: "40px",
        width: "auto",
        maxWidth: "160px",
        objectFit: "contain",
      }}
    />
  ) : (
    <span>
      {brand?.brokerage || brand?.agentName || data.title}
    </span>
  )}
</a>
        <nav aria-label="Property sections">
          {sections.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                jump(id);
              }}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>
      <section id="overview" className="un-hero">
        {cover ? (
          <img
            className="un-cover"
            src={cover.src}
            alt={cover.alt}
            fetchPriority="high"
          />
        ) : (
          <div className="un-cover un-cover-empty" />
        )}
        <div className="un-overlay" />
        <div className="un-hero-content">
          <div>
            <span
              className={`un-sale-pill ${data.listingIntent === "SOLD" ? "sold" : ""}`}
            >
              {data.listingIntent === "RENT"
                ? "For rent"
                : data.listingIntent === "SOLD"
                  ? "Sold"
                  : "For sale"}
            </span>
            <h1>{data.title}</h1>
            <p className="un-stats">
              <strong>{data.price}</strong>
              {data.facts.map((f) => (
                <span key={f.label}>
                  {f.value}{" "}
                  {f.label === "Bedrooms"
                    ? "beds"
                    : f.label === "Bathrooms"
                      ? "baths"
                      : f.label.replace("Area · ", "")}
                </span>
              ))}
              {data.parking != null && <span>{data.parking} parking</span>}
            </p>
          </div>
          <div className="un-hero-actions">
            <button
              type="button"
              className="un-primary"
              onClick={() => setDialog("viewing")}
            >
              Book a viewing
            </button>
            <button
              type="button"
              className="un-outline"
              onClick={() => setDialog("general")}
            >
              Contact agent
            </button>
          </div>
        </div>
      </section>
      <div className="un-site-body">
        <section id="gallery">
          <h2>Gallery</h2>
          <ShowcaseGallery photos={gallery} />
        </section>
        {data.description && (
          <p className="un-description">{data.description}</p>
        )}
        <section id="features">
          <h2>Features</h2>
          <div className="un-features">
            {(data.features ?? [])
              .filter((f) => Object.hasOwn(FEATURES, f))
              .map((f) => (
                <div key={f}>
                  <FontAwesomeIcon icon={icons[f as keyof typeof icons]} />
                  <span>{FEATURES[f as keyof typeof FEATURES]}</span>
                </div>
              ))}
          </div>
          {!data.features?.length && (
            <p className="un-empty">Contact the agent for property features.</p>
          )}
        </section>
        <section id="floor-plans">
          <h2>Floor plans</h2>
          <ShowcaseGallery photos={plans} floorPlans />
        </section>
        <div className="un-location-mortgage">
          <section id="location">
            <h2>Location</h2>
            {data.mapLocation ? (
              <PropertyMap location={data.mapLocation} />
            ) : (
              <div className="un-empty">
                <p>{data.location}</p>
                <p>The agent has not pinned this property yet.</p>
              </div>
            )}
          </section>
          <section id="mortgage">
            <h2>Mortgage calculator</h2>
            {data.listingIntent === "RENT" ? (
              <p className="un-empty">
                This is a rental listing. Contact the agent for tenancy costs.
              </p>
            ) : (
              <MortgageCalculator
                price={data.numericPrice ?? 0}
                currency={data.currency ?? "USD"}
              />
            )}
          </section>
        </div>
        <section id="contact" className="un-agent-card">
          {brand?.headshot ? (
            <img
              src={brand.headshot}
              alt={brand.agentName}
              className="un-avatar"
              loading="lazy"
            />
          ) : (
            <div className="un-avatar un-initials">
              {brand?.agentName
                .split(" ")
                .map((s) => s[0])
                .slice(0, 2)
                .join("") || "UN"}
            </div>
          )}
          <div className="un-agent-info">
            <h2>{brand?.agentName || "Listing agent"}</h2>
            <p>{brand?.brokerage || "Enquire for more details"}</p>
            <div className="un-contact-links">
              {phone && (
                <a href={phone}>
                  <FontAwesomeIcon icon={faPhone} /> Call
                </a>
              )}
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noreferrer">
                  <FontAwesomeIcon icon={faCommentDots} /> WhatsApp
                </a>
              )}
              {email && (
                <a href={email}>
                  <FontAwesomeIcon icon={faEnvelope} /> Email
                </a>
              )}
            </div>
          </div>
          {brand?.logo && (
            <img
              src={brand.logo}
              alt={brand.brokerage || "Agent logo"}
              className="un-agent-logo"
              loading="lazy"
            />
          )}
          <button
            type="button"
            className="un-primary"
            onClick={() => setDialog("general")}
          >
            Enquire
          </button>
        </section>
        <footer className="un-site-footer">
          <a href="/" aria-label="UrbanNest home">
            <img src="/logo.png" alt="" />
            <img src="/urbannestlogo.png" alt="UrbanNest" />
          </a>
          <span>Property marketing by UrbanNest</span>
        </footer>
      </div>
      <div className="un-mobile-contact">
        {phone ? (
          <a href={phone}>
            <FontAwesomeIcon icon={faPhone} /> Call
          </a>
        ) : (
          <button disabled>Call unavailable</button>
        )}
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noreferrer">
            <FontAwesomeIcon icon={faCommentDots} /> WhatsApp
          </a>
        ) : (
          <button disabled>WhatsApp unavailable</button>
        )}
        <button
          className="un-primary"
          type="button"
          onClick={() => setDialog("general")}
        >
          Enquire
        </button>
      </div>
      {dialog && (
        <ViewingDialog
          viewing={dialog === "viewing"}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
