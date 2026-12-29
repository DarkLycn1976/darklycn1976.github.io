import type { APIContext } from "astro";
import { fontData, experimental_getFontFileURL } from "astro:assets";
import satori from "satori";
import sharp from "sharp";
import { getFontPathByWeight } from "./getFontPathByWeight";
import config from "@/config";

const EYES = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 16" width="100" height="40" fill="#dfe49a" fill-rule="evenodd"><path d="M1 1L17 9.5C14.5 14 3 14.5 1 1ZM9.3 7.2C8 8.8 8 10.6 9.3 12.1 10.6 10.8 10.7 9 9.3 7.2Z"/><path d="M39 1L23 9.5C25.5 14 37 14.5 39 1ZM30.7 7.2C32 8.8 32 10.6 30.7 12.1 29.4 10.8 29.3 9 30.7 7.2Z"/></svg>`;

async function loadFont(weight: 400 | 700, url: APIContext["url"]) {
  const path = getFontPathByWeight(fontData["--font-google-sans-code"], weight);
  if (path === undefined) throw new Error("Cannot find the font path.");
  const response = await fetch(experimental_getFontFileURL(path, url));
  return {
    name: "Google Sans Code",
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

/** Social card: the eyes, a heading, and one line of small text */
export async function renderOgImage(
  heading: string,
  caption: string,
  url: APIContext["url"]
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
        background: "#0c0c0c",
        color: "#e6e6e4",
        fontFamily: "Google Sans Code",
      },
      [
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
            fontSize: heading.length > 60 ? 54 : 68,
            fontWeight: 700,
            lineHeight: 1.2,
          },
          heading
        ),
        div(
          {
            justifyContent: "space-between",
            gap: 48,
            fontSize: 26,
            color: "#a6a6a4",
          },
          [
            div({ flex: 1 }, caption),
            div({ color: "#dfe49a" }, new URL(config.site.url).hostname),
          ]
        ),
      ]
    ),
    {
      width: 1200,
      height: 630,
      embedFont: true,
      fonts: await Promise.all([loadFont(400, url), loadFont(700, url)]),
    }
  );

  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
