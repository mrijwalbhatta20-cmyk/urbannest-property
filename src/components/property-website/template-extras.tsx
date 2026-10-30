"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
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
  faCalendarDays,
} from "@fortawesome/free-solid-svg-icons";
import type { PropertyPresentation } from "@/lib/property-templates";
import { FEATURES } from "@/lib/property-location";
import { readableAccent } from "@/lib/marketing/types";
import ViewingDialog from "./viewing-dialog";
import "./property-showcase.css";
import "./template-extras.css";

type EnquiryMode = "general" | "viewing";
const OpenEnquiry = createContext<(mode: EnquiryMode) => void>(() => {});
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

function contactLinks(data: PropertyPresentation) {
  const digits = (data.brand?.phone ?? "").replace(/\D/g, "");
  return {
    phone: digits ? `tel:${data.brand!.phone.replace(/[^+\d]/g, "")}` : null,
    whatsapp: digits.length >= 8 ? `https://wa.me/${digits}` : null,
    email: data.brand?.email
      ? `mailto:${encodeURIComponent(data.brand.email)}?subject=${encodeURIComponent(`Enquiry: ${data.title}`)}`
      : null,
  };
}

export function TemplateShell({
  data,
  template,
  children,
}: {
  data: PropertyPresentation;
  template: string;
  children: ReactNode;
}) {
  const [dialog, setDialog] = useState<EnquiryMode | null>(null);
  const links = contactLinks(data);
  return (
    <OpenEnquiry.Provider value={setDialog}>
      <div
        className={`un-traditional un-traditional-${template}`}
        style={
          {
            "--brand-accent": readableAccent(
              data.brand?.brandColor || "#25483e",
            ),
          } as CSSProperties
        }
      >
        {children}
        <div
          className="un-mobile-contact"
          aria-label="Contact the listing agent"
        >
          {links.phone ? (
            <a href={links.phone}>
              <FontAwesomeIcon icon={faPhone} /> Call
            </a>
          ) : (
            <button disabled>Call unavailable</button>
          )}
          {links.whatsapp ? (
            <a href={links.whatsapp} target="_blank" rel="noopener noreferrer">
              <FontAwesomeIcon icon={faCommentDots} /> WhatsApp
            </a>
          ) : (
            <button disabled>WhatsApp unavailable</button>
          )}
          <button
            type="button"
            className="un-template-primary"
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
    </OpenEnquiry.Provider>
  );
}

export function TemplateActions({ data }: { data: PropertyPresentation }) {
  const open = useContext(OpenEnquiry);
  return (
    <div className="un-template-actions">
      <span className="un-template-status">
        {data.listingIntent === "RENT"
          ? "For rent"
          : data.listingIntent === "SOLD"
            ? "Sold"
            : "For sale"}
      </span>
      {data.parking != null && (
        <span className="text-sm text-stone-600">
          {data.parking} parking {data.parking === 1 ? "space" : "spaces"}
        </span>
      )}
      <div>
        <button
          type="button"
          className="un-template-primary"
          onClick={() => open("viewing")}
        >
          <FontAwesomeIcon icon={faCalendarDays} /> Book a viewing
        </button>
        <button
          type="button"
          className="un-template-secondary"
          onClick={() => open("general")}
        >
          Contact agent
        </button>
      </div>
    </div>
  );
}

export function TemplateFeatures({ data }: { data: PropertyPresentation }) {
  const features = [...new Set(data.features ?? [])].filter((key) =>
    Object.hasOwn(FEATURES, key),
  );
  return features.length ? (
    <div className="un-features">
      {features.map((key) => (
        <div key={key}>
          <FontAwesomeIcon icon={icons[key as keyof typeof icons]} />
          <span>{FEATURES[key as keyof typeof FEATURES]}</span>
        </div>
      ))}
    </div>
  ) : (
    <p className="un-empty">Contact the agent for property features.</p>
  );
}

export function TemplateContact({ data }: { data: PropertyPresentation }) {
  const open = useContext(OpenEnquiry),
    brand = data.brand,
    links = contactLinks(data);
  return (
    <section
      id="contact"
      className="mx-auto max-w-6xl scroll-mt-8 px-6 py-12 sm:py-16"
    >
      <div className="un-template-contact">
        {brand?.headshot && (
          <img
            src={brand.headshot}
            alt={brand.agentName}
            className="un-avatar"
            loading="lazy"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Your property contact
          </p>
          <h2 className="mt-2 break-words text-2xl font-semibold">
            {brand?.agentName || "Listing agent"}
          </h2>
          {brand?.brokerage && (
            <p className="mt-1 break-words text-sm text-stone-500">
              {brand.brokerage}
            </p>
          )}
          <div className="un-template-links">
            {links.phone && (
              <a href={links.phone}>
                <FontAwesomeIcon icon={faPhone} /> Call agent
              </a>
            )}
            {links.whatsapp && (
              <a
                href={links.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FontAwesomeIcon icon={faCommentDots} /> WhatsApp
              </a>
            )}
            {links.email && (
              <a href={links.email}>
                <FontAwesomeIcon icon={faEnvelope} /> Email agent
              </a>
            )}
            {brand?.website && (
              <a href={brand.website} target="_blank" rel="noopener noreferrer">
                Agent website ↗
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
          className="un-template-primary"
          type="button"
          onClick={() => open("general")}
        >
          Enquire
        </button>
      </div>
    </section>
  );
}
