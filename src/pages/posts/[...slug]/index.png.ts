import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { getPostSlug } from "@/utils/getPostPaths";
import { anchorOf, subjectOf } from "@/utils/findings";
import { postFilter } from "@/utils/postFilter";
import { renderOgImage } from "@/utils/renderOgImage";
import config from "@/config";

export async function getStaticPaths() {
  if (!config.features.dynamicOgImage) {
    return [];
  }

  const posts = await getCollection("posts").then(p =>
    p.filter(post => postFilter(post) && !post.data.ogImage)
  );

  return posts.map(post => ({
    params: { slug: getPostSlug(post.id, post.filePath) },
    props: post,
  }));
}

export const GET: APIRoute = ({ props, url }) => {
  const { project } = subjectOf(props.id);
  return renderOgImage(props.data.title, props.data.author, url, {
    logo: project && anchorOf(project),
  });
};
