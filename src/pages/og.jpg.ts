import type { APIRoute } from "astro";
import { renderOgImage } from "@/utils/renderOgImage";
import config from "@/config";

export const GET: APIRoute = ({ url }) =>
  renderOgImage(
    "I read source code until it breaks.",
    config.site.author,
    url,
    { withWolf: true }
  );
