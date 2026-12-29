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

New CVEs arrive by themselves. My [profile repository](https://github.com/DarkLycn1976/DarkLycn1976) looks for them every morning, and `.github/workflows/ledger.yml` copies its list into `src/data/findings.json` two hours later and republishes the site.

To add one by hand, add it to `src/findings.json` in the profile repository, not here: a finding that is missing there is removed here. The profile decides the ID, title, score, date and credit. Two fields belong to this site and are never overwritten:

- `affected`: product and versions, filled in from the CVE record or advisory for a new finding
- `post`: a write-up's file name without `.md`, to link it from its row

`pnpm sync:findings` does the same copy on your machine.

## Run it

```sh
pnpm install
pnpm dev      # http://localhost:4321
pnpm build    # type check, build and search index
```

Every push to `main` publishes the site through `.github/workflows/deploy.yml`. The address, name and social links are in `astro-paper.config.ts`, and the colours are in `src/styles/theme.css`.

## Credits

Built on [AstroPaper](https://github.com/satnaing/astro-paper) by Sat Naing, under the MIT licence in `LICENSE`. The HackerOne icon is from [Simple Icons](https://simpleicons.org/).
