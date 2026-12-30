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

Every push to `main` publishes the site through `.github/workflows/deploy.yml`. The address and name are in `astro-paper.config.ts`. The expertise, milestones, certifications and contact links on the home page are in `src/data/profile.ts`, the text of the About page is in `src/content/pages/about.md`, and the colours are in `src/styles/theme.css`.

The attack scenes in the posts and on the CVE page come from `src/data/scenarios.ts`, by CVE ID, or by the post's file name when there is no CVE yet. Project logos are 192 pixel squares in `src/assets/logos/`, named after the project; one without a logo gets a tile with its first two letters.

The wolf on the home page is `wolf-large.webp`, lit by `src/scripts/wolfScene.ts`. `wolf-depth.webp` is two pictures in one: the upper half says how near each part is, from black for the background to white for the tip of the nose, and the lower half is the wolf's outline. Another picture needs its own version of that file, and the position of its eyes set in the script.

## Credits

Built on [AstroPaper](https://github.com/satnaing/astro-paper) by Sat Naing, under the MIT licence in `LICENSE`.
