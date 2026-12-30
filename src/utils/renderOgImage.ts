import { existsSync } from "node:fs";
import type { APIContext } from "astro";
import { fontData, experimental_getFontFileURL } from "astro:assets";
import satori from "satori";
import sharp from "sharp";
import { getFontPathByWeight } from "./getFontPathByWeight";
import config from "@/config";

const EYES = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 16" width="100" height="40" fill="#eaefb8" fill-rule="evenodd"><path d="M1 1L17 9.5C14.5 14 3 14.5 1 1ZM9.3 7.2C8 8.8 8 10.6 9.3 12.1 10.6 10.8 10.7 9 9.3 7.2Z"/><path d="M39 1L23 9.5C25.5 14 37 14.5 39 1ZM30.7 7.2C32 8.8 32 10.6 30.7 12.1 29.4 10.8 29.3 9 30.7 7.2Z"/></svg>`;

async function loadFont(
  name: "Google Sans Code" | "Barlow Condensed",
  variable: "--font-google-sans-code" | "--font-barlow-condensed",
  weight: 400 | 700,
  url: APIContext["url"]
) {
  const path = getFontPathByWeight(fontData[variable], weight);
  if (path === undefined) throw new Error("Cannot find the font path.");
  const response = await fetch(experimental_getFontFileURL(path, url));
  return {
    name,
    data: await response.arrayBuffer(),
    weight,
    style: "normal" as const,
  };
}

const div = (style: Record<string, unknown>, children: unknown) => ({
  key: null,
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

/** The card is 1200 by 630, drawn at the width of a 4K screen */
const SCALE = 3840 / 1200;

/** The wolf, fading into the card on every side but the right */
async function wolf() {
  const size = 630 * SCALE;
  const fade = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><linearGradient id="x"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop offset=".55" stop-color="#fff"/><stop offset=".92" stop-color="#000"/></linearGradient><mask id="m"><rect width="100%" height="100%" fill="url(#y)"/></mask></defs><rect width="100%" height="100%" fill="url(#x)" mask="url(#m)"/></svg>`;
  const glow = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><radialGradient id="g"><stop stop-color="#f1f4d0"/><stop offset=".3" stop-color="#eaefb8" stop-opacity=".55"/><stop offset="1" stop-color="#eaefb8" stop-opacity="0"/></radialGradient></defs><g fill="url(#g)"><ellipse cx="${size * 0.279}" cy="${size * 0.414}" rx="${size * 0.073}" ry="${size * 0.048}"/><ellipse cx="${size * 0.421}" cy="${size * 0.398}" rx="${size * 0.079}" ry="${size * 0.051}"/></g></svg>`;
  const lit = await sharp("src/assets/images/wolf-large.webp")
    .resize(size)
    .composite([{ input: Buffer.from(glow), blend: "screen" }])
    .png()
    .toBuffer();
  return sharp(lit)
    .ensureAlpha()
    .composite([{ input: Buffer.from(fade), blend: "dest-in" }])
    .png()
    .toBuffer();
}

/** A project logo from src/assets/logos, if there is one */
async function logoImage(name: string) {
  const file = `src/assets/logos/${name}.webp`;
  if (!existsSync(file)) return [];
  const png = await sharp(file).png().toBuffer();
  return [
    {
      key: null,
      type: "img",
      props: {
        src: `data:image/png;base64,${png.toString("base64")}`,
        width: 112,
        height: 112,
        style: { position: "absolute", top: 56, right: 80, borderRadius: 24 },
      },
    },
  ];
}

/** Social card: the eyes, a heading, and one line of small text */
export async function renderOgImage(
  heading: string,
  caption: string,
  url: APIContext["url"],
  { withWolf = false, logo }: { withWolf?: boolean; logo?: string } = {}
) {
  const svg = await satori(
    div(
      {
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        padding: "72px 80px",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#0b0a0a",
        color: "#d4d5d4",
        fontFamily: "Google Sans Code",
      },
      [
        ...(logo ? await logoImage(logo) : []),
        ...(withWolf
          ? [
              {
                key: null,
                type: "img",
                props: {
                  src: `data:image/png;base64,${(await wolf()).toString("base64")}`,
                  width: 630,
                  height: 630,
                  style: { position: "absolute", top: 0, right: 0 },
                },
              },
            ]
          : []),
        {
          key: null,
          type: "img",
          props: {
            src: `data:image/svg+xml;base64,${Buffer.from(EYES).toString("base64")}`,
            width: 100,
            height: 40,
          },
        },
        div(
          {
            fontFamily: "Barlow Condensed",
            position: "relative",
            fontSize: withWolf ? 116 : heading.length > 60 ? 88 : 104,
            fontWeight: 700,
            lineHeight: 0.98,
            letterSpacing: "-0.02em",
            maxWidth: withWolf ? 560 : logo ? 900 : "100%",
          },
          heading
        ),
        div(
          {
            position: "relative",
            justifyContent: "space-between",
            gap: 48,
            fontSize: 26,
            color: "#a0a1a0",
          },
          [
            div({ flex: 1 }, caption),
            div({ color: "#eaefb8" }, new URL(config.site.url).hostname),
          ]
        ),
      ]
    ),
    {
      width: 1200,
      height: 630,
      embedFont: true,
      fonts: await Promise.all([
        loadFont("Google Sans Code", "--font-google-sans-code", 400, url),
        loadFont("Barlow Condensed", "--font-barlow-condensed", 700, url),
      ]),
    }
  );

  const card = sharp(Buffer.from(svg), { density: 72 * SCALE });
  // As a PNG the wolf would be too heavy for a preview in a chat
  const image = await (
    withWolf
      ? card.jpeg({ quality: 82, mozjpeg: true })
      : card.png({ palette: true, effort: 8 })
  ).toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": withWolf ? "image/jpeg" : "image/png" },
  });
}
