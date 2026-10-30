"use client";
import StaticLocation from "./static-location";
import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "./google-loader";
import type { PublicLocation } from "@/lib/property-location";
import "leaflet/dist/leaflet.css";

type Nearby = "school" | "transit_station";
export default function PropertyMap({
  location,
  onPick,
}: {
  location: PublicLocation;
  onPick?: (lat: number, lng: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    box = useRef<HTMLDivElement>(null);
  const callback = useRef(onPick);
  callback.current = onPick;
  const [visible, setVisible] = useState(!!onPick),
    [mode, setMode] = useState<"google" | "leaflet" | "offline">("google");
  const [message, setMessage] = useState(""),
    [ready, setReady] = useState(false),
    [nearby, setNearby] = useState<Nearby[]>([]);
  const gm = useRef<google.maps.Map | null>(null);
  const { lat, lng, exact, radius, address } = location;
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const offline = () => {
      setMode("offline");
      setMessage("You are offline. The saved address is shown below.");
    };
    const failed = () => {
      setMode("leaflet");
      setMessage("Google Maps is unavailable. Showing OpenStreetMap.");
    };
    window.addEventListener("offline", offline);
    window.addEventListener("urbannest:maps-error", failed);
    if (!navigator.onLine) offline();
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("urbannest:maps-error", failed);
    };
  }, []);
  useEffect(() => {
    if (!visible || !host.current || mode === "offline") return;
    let disposed = false,
      cleanup = () => {};
    setReady(false);
    const node = host.current;
    node.replaceChildren();
    const canvas = document.createElement("div");
    canvas.style.height = "100%";
    node.append(canvas);
    async function init() {
      if (mode === "google") {
        try {
          await loadGoogleMaps();
          const { Map } = (await google.maps.importLibrary(
            "maps",
          )) as google.maps.MapsLibrary;
          const { AdvancedMarkerElement } = (await google.maps.importLibrary(
            "marker",
          )) as google.maps.MarkerLibrary;
          if (disposed) return;
          const map = new Map(canvas, {
            center: { lat, lng },
            zoom: exact ? 16 : 14,
            mapId: process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID",
            gestureHandling: "cooperative",
            streetViewControl: false,
            mapTypeControl: false,
          });
          gm.current = map;
          const marker = exact
            ? new AdvancedMarkerElement({
                map,
                position: { lat, lng },
                gmpDraggable: !!callback.current,
                title: "Property location",
              })
            : null;
          const circle = !exact
            ? new google.maps.Circle({
                map,
                center: { lat, lng },
                radius,
                fillColor: "#528dc6",
                fillOpacity: 0.2,
                strokeColor: "#528dc6",
                strokeWeight: 2,
              })
            : null;
          const click = map.addListener(
            "click",
            (event: google.maps.MapMouseEvent) => {
              if (event.latLng)
                callback.current?.(event.latLng.lat(), event.latLng.lng());
            },
          );
          const drag = marker?.addListener("dragend", () => {
            const p = marker.position;
            if (p) {
              const ll = new google.maps.LatLng(p);
              callback.current?.(ll.lat(), ll.lng());
            }
          });
          cleanup = () => {
            click.remove();
            drag?.remove();
            if (marker) marker.map = null;
            circle?.setMap(null);
            gm.current = null;
          };
          setReady(true);
        } catch {
          if (!disposed) {
            setMode("leaflet");
            setMessage(
              "Google Maps is unavailable. Showing OpenStreetMap; enter the address manually if needed.",
            );
          }
        }
      } else {
        try {
          const L = await import("leaflet");
          if (disposed) return;
          const map = L.map(canvas, {
            scrollWheelZoom: false,
            dragging: !L.Browser.mobile || !!onPick,
            tapHold: false,
          }).setView([lat, lng], exact ? 16 : 14);
          const tiles = L.tileLayer(
            "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
              maxZoom: 19,
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            },
          ).addTo(map);
          tiles.on("tileerror", () => {
            if (!disposed)
              setMessage(
                "Map tiles could not load. The saved address and coordinates remain available.",
              );
          });
          if (exact) {
            const marker = L.marker([lat, lng], {
              draggable: !!onPick,
              icon: L.divIcon({
                className: "un-map-pin",
                html: '<span style="display:block;background:#25483e;border:3px solid white;border-radius:50%;width:22px;height:22px;box-shadow:0 2px 8px #0005"></span>',
                iconSize: [22, 22],
                iconAnchor: [11, 11],
              }),
            }).addTo(map);
            marker.on("dragend", () => {
              const p = marker.getLatLng();
              callback.current?.(p.lat, p.lng);
            });
          } else
            L.circle([lat, lng], {
              radius,
              color: "#528dc6",
              fillOpacity: 0.2,
            }).addTo(map);
          map.on("click", (e) =>
            callback.current?.(e.latlng.lat, e.latlng.lng),
          );
          cleanup = () => map.remove();
          setReady(true);
        } catch {
          if (!disposed) {
            setMode("offline");
            setMessage("Map unavailable. Use the saved address below.");
          }
        }
      }
    }
    void init();
    return () => {
      disposed = true;
      cleanup();
      canvas.remove();
    };
  }, [visible, mode, lat, lng, exact, radius, !!onPick]);
  useEffect(() => {
    if (!ready || mode !== "google" || !gm.current || !nearby.length) return;
    let disposed = false;
    const markers: google.maps.marker.AdvancedMarkerElement[] = [];
    async function search() {
      try {
        const { Place } = (await google.maps.importLibrary(
          "places",
        )) as google.maps.PlacesLibrary;
        const { places } = await Place.searchNearby({
          fields: ["location", "displayName"],
          locationRestriction: { center: { lat, lng }, radius: 1500 },
          includedPrimaryTypes: nearby,
          maxResultCount: 20,
        });
        if (disposed) return;
        for (const place of places)
          if (place.location)
            markers.push(
              new google.maps.marker.AdvancedMarkerElement({
                map: gm.current,
                position: place.location,
                title: place.displayName ?? "Nearby place",
              }),
            );
        setMessage(
          places.length
            ? `${places.length} nearby places shown within 1.5 km.`
            : "No matching places found nearby.",
        );
      } catch {
        if (!disposed)
          setMessage(
            "Nearby places are unavailable. Check that Places API (New) is enabled.",
          );
      }
    }
    void search();
    return () => {
      disposed = true;
      markers.forEach((m) => {
        m.map = null;
      });
    };
  }, [nearby, ready, mode, lat, lng]);
  const coords = `${lat},${lng}`;
  return (
    <div ref={box} className="un-map-block">
      <div
        style={{
          height: 300,
          position: "relative",
          background: "#e8ece9",
          borderRadius: 14,
          overflow: "hidden",
          isolation: "isolate",
        }}
      >
        {visible && (!ready || mode === "offline") && (
          <StaticLocation location={location} />
        )}
        <div
          ref={host}
          style={{ height: "100%", position: "relative", zIndex: 1 }}
        />
        {(!ready || mode === "offline") && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeContent: "center",
              textAlign: "center",
              padding: 24,
              color: "#25483e",
              background: "#e8ece9b0",
              pointerEvents: "none",
            }}
          >
            <strong>
              {mode === "offline" ? "Map unavailable offline" : "Loading map…"}
            </strong>
            <span>{address}</span>
            <small>{coords}</small>
          </div>
        )}
      </div>
      {!onPick && (
        <div className="un-map-controls">
          {(["school", "transit_station"] as Nearby[]).map((type) => (
            <button
              key={type}
              type="button"
              disabled={mode !== "google" || !ready}
              aria-pressed={nearby.includes(type)}
              onClick={() =>
                setNearby((v) =>
                  v.includes(type) ? v.filter((t) => t !== type) : [...v, type],
                )
              }
            >
              {type === "school" ? "Schools" : "Transit"}
            </button>
          ))}
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coords)}`}
            target="_blank"
            rel="noreferrer"
          >
            Get directions{!exact ? " to area" : ""} ↗
          </a>
        </div>
      )}
      <p className="un-muted" style={{ marginTop: 12 }}>
        {address}
        {!exact && " · Approximate area (300 m radius)"}
      </p>
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords)}`}
        target="_blank"
        rel="noreferrer"
      >
        Open in Google Maps ↗
      </a>
      {message && (
        <p role="status" style={{ fontSize: 12, marginTop: 8 }}>
          {message}
        </p>
      )}
      {mode !== "google" && !onPick && (
        <p style={{ fontSize: 12 }}>
          Nearby-place toggles require Google Maps. On mobile, use zoom buttons
          to explore this alternative map.
        </p>
      )}
      {mode === "offline" && (
        <button
          type="button"
          onClick={() => {
            setMode("leaflet");
            setMessage("");
          }}
        >
          Retry map
        </button>
      )}
    </div>
  );
}
