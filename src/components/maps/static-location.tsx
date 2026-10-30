"use client";
import type { PublicLocation } from "@/lib/property-location";
// A small, noninteractive OSM tile snapshot. Uses normal browser caching; no tile prefetch or offline scraping.
export default function StaticLocation({
  location,
}: {
  location: PublicLocation;
}) {
  const z = 14,
    n = 2 ** z,
    latitude = (Math.max(-85, Math.min(85, location.lat)) * Math.PI) / 180;
  const x = ((location.lng + 180) / 360) * n,
    y = ((1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2) * n;
  const tileX = Math.floor(x),
    tileY = Math.floor(y),
    px = (x - tileX) * 256,
    py = (y - tileY) * 256;
  const radius = location.radius / ((156543.03392 * Math.cos(latitude)) / n);
  return (
    <div
      aria-label={`Static location map: ${location.address}`}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: "#e6eae4",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: `translate(${-256 - px}px,${-256 - py}px)`,
          width: 768,
          height: 768,
        }}
      >
        {[-1, 0, 1].flatMap((dy) =>
          [-1, 0, 1].map((dx) => (
            <img
              key={`${dx}:${dy}`}
              alt=""
              loading="lazy"
              src={`https://tile.openstreetmap.org/${z}/${(((tileX + dx) % n) + n) % n}/${Math.max(0, Math.min(n - 1, tileY + dy))}.png`}
              style={{
                position: "absolute",
                left: (dx + 1) * 256,
                top: (dy + 1) * 256,
                width: 256,
                height: 256,
                maxWidth: "none",
              }}
            />
          )),
        )}
      </div>
      <span
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: "translate(-50%,-50%)",
          width: location.exact ? 20 : radius * 2,
          height: location.exact ? 20 : radius * 2,
          border: "2px solid #25483e",
          borderRadius: "50%",
          background: location.exact ? "#25483e" : "#25483e33",
        }}
      />
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
        style={{
          position: "absolute",
          bottom: 0,
          right: 0,
          background: "white",
          color: "#222",
          fontSize: 10,
          padding: 3,
        }}
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}
