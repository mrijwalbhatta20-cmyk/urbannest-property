"use client";

import QRCode from "qrcode";
import { PDFDocument } from "pdf-lib";
import {
  FORMATS,
  readableAccent,
  type ExportOptions,
  type MarketingData,
} from "./types";

const images = new Map<
  string,
  Promise<HTMLImageElement>
>();

function loadImage(src: string) {
  if (images.has(src)) return images.get(src)!;

  const promise = new Promise<HTMLImageElement>(
    (resolve, reject) => {
      const image = new Image();

      const timeout = window.setTimeout(() => {
        image.src = "";

        reject(
          new Error(
            "An image took too long to load. Please try again.",
          ),
        );
      }, 15000);

      image.onload = () => {
        clearTimeout(timeout);
        resolve(image);
      };

      image.onerror = () => {
        clearTimeout(timeout);

        reject(
          new Error(
            "A photo or brand image could not load. Refresh and check your saved images.",
          ),
        );
      };

      image.src = src;
    },
  ).catch((error) => {
    images.delete(src);
    throw error;
  });

  if (images.size > 60) {
    images.delete(images.keys().next().value!);
  }

  images.set(src, promise);
  return promise;
}

function photo(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  contain = false,
) {
  const scale = contain
    ? Math.min(width / image.width, height / image.height)
    : Math.max(width / image.width, height / image.height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  ctx.drawImage(
    image,
    x + (width - image.width * scale) / 2,
    y + (height - image.height * scale) / 2,
    image.width * scale,
    image.height * scale,
  );

  ctx.restore();
}

function line(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  font: string,
  colour: string,
) {
  ctx.font = font;
  ctx.fillStyle = colour;

  let fitted = text;

  while (
    fitted &&
    ctx.measureText(fitted).width > width
  ) {
    fitted = fitted.slice(0, -1);
  }

  if (fitted !== text) {
    while (
      fitted &&
      ctx.measureText(fitted + "…").width > width
    ) {
      fitted = fitted.slice(0, -1);
    }

    fitted += "…";
  }

  ctx.fillText(fitted, x, y);
}

function title(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  font: string,
  colour: string,
) {
  ctx.font = font;

  const words = text.trim().split(/\s+/);
  let first = "";

  while (
    words.length &&
    ctx.measureText(
      [first, words[0]].filter(Boolean).join(" "),
    ).width <= width
  ) {
    first = [first, words.shift()]
      .filter(Boolean)
      .join(" ");
  }

  if (!first) {
    first = words.shift() ?? "";
  }

  line(ctx, first, x, y, width, font, colour);

  if (words.length) {
    line(
      ctx,
      words.join(" "),
      x,
      y + 61,
      width,
      font,
      colour,
    );
  }
}

export async function renderMarketing(
  data: MarketingData,
  options: ExportOptions,
) {
  const property = data.property;

  if (!property.brand) {
    throw new Error("Save your Brand Kit first.");
  }

  const brand = property.brand;

  const selected = options.photoIds
    .map((id) =>
      property.photos.find((item) => item.id === id),
    )
    .filter((item) => !!item)
    .slice(0, 3);

  if (!selected.length) {
    throw new Error("Select at least one property photo.");
  }

  const loaded = await Promise.all(
    selected.map((item) => loadImage(item.src)),
  );

  const [logo, headshot] = await Promise.all([
    brand.logo ? loadImage(brand.logo) : null,
    brand.headshot ? loadImage(brand.headshot) : null,
  ]);

  const size = FORMATS[options.format];
  const canvas = document.createElement("canvas");

  canvas.width = size.width;
  canvas.height = size.height;

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error(
      "Your browser could not create the image.",
    );
  }

  ctx.scale(size.width / 1080, size.width / 1080);

  const height = (size.height * 1080) / size.width;
  const dark = options.design === "bold";

  const background = dark
    ? "#18251f"
    : options.design === "editorial"
      ? "#f5f0e7"
      : "#ffffff";

  const foreground = dark ? "#ffffff" : "#202723";
  const muted = dark ? "#d2dcd6" : "#626962";
  const accent = readableAccent(brand.brandColor);

  const serif =
    options.design === "editorial"
      ? "Georgia,serif"
      : "Arial,sans-serif";

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1080, height);

  ctx.fillStyle = brand.brandColor;
  ctx.fillRect(0, 0, 1080, 12);

  if (logo) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(52, 38, 230, 82);

    photo(ctx, logo, 64, 48, 206, 62, true);
  } else {
    line(
      ctx,
      brand.brokerage || brand.agentName,
      56,
      92,
      690,
      "bold 30px Arial",
      foreground,
    );
  }

  line(
    ctx,
    options.headline.toUpperCase(),
    56,
    172,
    968,
    "bold 25px Arial",
    dark ? "#ffffff" : accent,
  );

  title(
    ctx,
    property.title,
    56,
    236,
    968,
    `bold 52px ${serif}`,
    foreground,
  );

  line(
    ctx,
    property.location,
    56,
    329,
    968,
    "26px Arial",
    muted,
  );

  const top = 360;
  const bottom =
    height - (options.format === "flyer" ? 370 : 320);

  const total = bottom - top;

  const strip =
    loaded.length > 1
      ? Math.min(180, total * 0.3)
      : 0;

  photo(
    ctx,
    loaded[0],
    56,
    top,
    968,
    total - (strip ? strip + 12 : 0),
  );

  if (strip) {
    loaded.slice(1).forEach((image, index) => {
      const count = loaded.length - 1;
      const width = (968 - (count - 1) * 12) / count;

      photo(
        ctx,
        image,
        56 + index * (width + 12),
        bottom - strip,
        width,
        strip,
      );
    });
  }

  line(
    ctx,
    property.price,
    56,
    bottom + 61,
    968,
    "bold 42px Arial",
    foreground,
  );

  line(
    ctx,
    property.facts
      .map((fact) => `${fact.value} ${fact.label}`)
      .join("  ·  "),
    56,
    bottom + 108,
    968,
    "23px Arial",
    muted,
  );

  if (options.format === "flyer") {
    line(
      ctx,
      property.address,
      56,
      bottom + 157,
      968,
      "23px Arial",
      muted,
    );

    line(
      ctx,
      options.subheading ||
        "Explore the full photo gallery and property details online.",
      56,
      bottom + 200,
      968,
      "22px Arial",
      muted,
    );
  } else if (options.subheading) {
    line(
      ctx,
      options.subheading,
      56,
      bottom + 150,
      968,
      "22px Arial",
      muted,
    );
  }

  const footer = height - 123;

  ctx.fillStyle = dark ? "#47534a" : "#d9ddd8";
  ctx.fillRect(56, footer - 22, 968, 1);

  let contactX = 56;

  if (headshot) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(96, footer + 37, 40, 0, Math.PI * 2);
    ctx.clip();

    photo(ctx, headshot, 56, footer - 3, 80, 80);

    ctx.restore();
    contactX = 157;
  }

  const qrAllowed =
    options.includeQR &&
    data.canShare &&
    data.status === "PUBLISHED" &&
    !!data.publicUrl;

  const right = qrAllowed ? 860 : 1024;

  line(
    ctx,
    brand.agentName +
      (brand.brokerage ? ` · ${brand.brokerage}` : ""),
    contactX,
    footer + 15,
    right - contactX,
    "bold 24px Arial",
    foreground,
  );

  line(
    ctx,
    [brand.phone, brand.email]
      .filter(Boolean)
      .join("  |  "),
    contactX,
    footer + 50,
    right - contactX,
    "20px Arial",
    muted,
  );

  line(
    ctx,
    brand.website,
    contactX,
    footer + 82,
    right - contactX,
    "18px Arial",
    muted,
  );

  if (qrAllowed) {
    const qr = await QRCode.toDataURL(data.publicUrl, {
      width: 360,
      margin: 4,
      errorCorrectionLevel: "M",
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
    });

    photo(
      ctx,
      await loadImage(qr),
      884,
      footer - 10,
      116,
      116,
      true,
    );
  }

  return canvas;
}

export function downloadBlob(
  blob: Blob,
  filename: string,
) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    30000,
  );
}

export async function downloadArtwork(
  canvas: HTMLCanvasElement,
  filename: string,
  pdf: boolean,
) {
  if (pdf) {
    const document = await PDFDocument.create();

    const image = await document.embedPng(
      canvas.toDataURL("image/png"),
    );

    const page = document.addPage([595.28, 841.89]);

    page.drawImage(image, {
      x: 0,
      y: 0,
      width: 595.28,
      height: 841.89,
    });

    downloadBlob(
      new Blob(
        [new Uint8Array(await document.save())],
        { type: "application/pdf" },
      ),
      `${filename}.pdf`,
    );
  } else {
    const blob = await new Promise<Blob>(
      (resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) {
            resolve(result);
          } else {
            reject(
              new Error("Could not export this image."),
            );
          }
        }, "image/png");
      },
    );

    downloadBlob(blob, `${filename}.png`);
  }
}

export function buildCaption(
  data: MarketingData,
  options: ExportOptions,
) {
  const property = data.property;

  return [
    options.headline,
    `${property.title} — ${property.location}`,
    property.price,
    property.facts
      .map((fact) => `${fact.value} ${fact.label}`)
      .join(" · "),
    options.subheading,
    data.status === "PUBLISHED" && data.canShare
      ? `See photos and details: ${data.publicUrl}`
      : "",
    property.brand
      ? `Contact ${property.brand.agentName}: ${[
          property.brand.phone,
          property.brand.email,
        ].filter(Boolean).join(" | ")}`
      : "",
  ].filter(Boolean).join("\n\n");
}