"use client";
let pending: Promise<typeof google> | undefined;
declare global {
  interface Window {
    urbanNestMapsReady?: () => void;
    gm_authFailure?: () => void;
  }
}
export function loadGoogleMaps() {
  if (pending) return pending;
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!key)
    return Promise.reject(
      new Error("Google Maps is not configured. Use the alternative map."),
    );
  pending = new Promise((resolve, reject) => {
    const fail = () => {
      window.dispatchEvent(new Event("urbannest:maps-error"));
      reject(new Error("Google Maps could not load."));
    };
    window.gm_authFailure = fail;
    if (
      typeof google !== "undefined" &&
      typeof google.maps?.importLibrary === "function"
    ) {
      resolve(google);
      return;
    }
    const timer = setTimeout(fail, 12000);
    window.urbanNestMapsReady = () => {
      clearTimeout(timer);
      resolve(google);
    };
    const script = document.createElement("script");
    script.async = true;
    script.onerror = () => {
      clearTimeout(timer);
      fail();
    };
    const params = new URLSearchParams({
      key,
      callback: "urbanNestMapsReady",
      loading: "async",
      v: "weekly",
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.nonce =
      document.querySelector<HTMLScriptElement>("script[nonce]")?.nonce ?? "";
    document.head.append(script);
  });
  return pending;
}
