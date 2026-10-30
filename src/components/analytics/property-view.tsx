"use client";

import { useEffect } from "react";

export default function PropertyView({
  propertyId,
  token,
}: {
  propertyId: string;
  token: string | null;
}) {
  useEffect(() => {
    if (!token) return;

    let sent = false;

    function track() {
      if (
        sent ||
        document.visibilityState !== "visible"
      ) {
        return;
      }

      sent = true;

      void fetch(
        `/api/public/properties/${encodeURIComponent(propertyId)}/views`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
          credentials: "same-origin",
          keepalive: true,
        },
      ).catch(() => {
        // Analytics failure must not interrupt the property website.
      });
    }

    track();

    document.addEventListener(
      "visibilitychange",
      track,
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        track,
      );
    };
  }, [propertyId, token]);

  return null;
}