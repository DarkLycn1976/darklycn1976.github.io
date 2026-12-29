import { defineAstroPaperConfig } from "./src/types/config";

export default defineAstroPaperConfig({
  site: {
    url: "https://darklycn1976.github.io/",
    title: "darklycn1976",
    description:
      "Vulnerability research by Krithik Babu P: published CVEs, root causes, proofs and fixes.",
    author: "Krithik Babu P",
    profile: "https://github.com/DarkLycn1976",
    lang: "en",
    timezone: "Asia/Kolkata",
    dir: "ltr",
  },
  posts: {
    perPage: 10,
    perIndex: 6,
  },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: true,
    showArchives: true,
    showBackButton: true,
    editPost: { enabled: false },
    search: "pagefind",
    toc: true,
  },
  socials: [
    { name: "github", url: "https://github.com/DarkLycn1976" },
    {
      name: "linkedin",
      url: "https://www.linkedin.com/in/krithik-babu-p",
      linkTitle: "Krithik Babu P on LinkedIn",
    },
    {
      name: "hackerone",
      url: "https://hackerone.com/darklycn1976",
      linkTitle: "darklycn1976 on HackerOne",
    },
  ],
  shareLinks: [
    { name: "x", url: "https://x.com/intent/post?url=" },
    {
      name: "linkedin",
      url: "https://www.linkedin.com/sharing/share-offsite/?url=",
      linkTitle: "Share this post on LinkedIn",
    },
    { name: "telegram", url: "https://t.me/share/url?url=" },
    { name: "mail", url: "mailto:?subject=See%20this%20post&body=" },
  ],
});
