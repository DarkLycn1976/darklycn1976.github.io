# darklycn1976.github.io

My site: vulnerability write-ups and the CVE ledger. Live at <https://darklycn1976.github.io/>.

## Add a write-up

Create `src/content/posts/my-post.md`:

```md
---
title: "Title"
description: "One or two sentences for the list and for search engines."
pubDatetime: 2026-12-30T00:00:00Z
featured: false
draft: true
tags:
  - cve
---

Text in Markdown.
```

The file name becomes the address: `/posts/my-post/`. Remove `draft: true` when it is ready.

## Add a finding

Add an entry to `src/data/findings.json`. Severity, counts and order are worked out from it. Use the GHSA ID until a CVE is assigned, and set `post` to a write-up's file name (without `.md`) to link it.

## Run it

```sh
pnpm install
pnpm dev      # http://localhost:4321
pnpm build    # type check, build and search index
```

Every push to `main` publishes the site through `.github/workflows/deploy.yml`. The address, name and social links are in `astro-paper.config.ts`, and the colours are in `src/styles/theme.css`.

## Credits

Built on [AstroPaper](https://github.com/satnaing/astro-paper) by Sat Naing, under the MIT licence in `LICENSE`. The HackerOne icon is from [Simple Icons](https://simpleicons.org/).
