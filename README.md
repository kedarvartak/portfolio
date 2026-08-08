# kedarvartak.com

Static site. Plain HTML, CSS, and JavaScript — no framework, no runtime
dependencies, and nothing in `node_modules`.

```bash
npm run dev      # build + serve on http://localhost:4000, rebuilds on refresh
npm run build    # write dist/
```

Both scripts need only Node. There is nothing to install.

## Layout

```
build.js            static site generator (markdown → HTML, includes, assets)
serve.js            dev server with clean URLs; rebuilds on each page request
src/
  pages/            one file per route
  partials/         head, rail, footer, scripts — shared via {{> name}}
  templates/        writeup.html, used for every generated post
  assets/           site.css, site.js, analytics.js, mermaid-init.js
writeups/           post sources (markdown + frontmatter)
public/             images and diagrams, copied to dist/ as-is
dist/               build output (gitignored)
```

## Writing a post

Add a markdown file to `writeups/` with frontmatter:

```markdown
---
title: The title as it appears on the page
date: 2026-08-08
excerpt: One or two sentences for the index and the social preview.
---
```

`npm run build` turns it into `/writing/<filename>/`, adds it to the writing
index and the sitemap, and computes the reading time. Sorting is by `date`,
newest first.

Supported: headings, paragraphs, lists, tables, blockquotes, fenced code,
images, and ` ```mermaid ` blocks. Mermaid renders in the browser and only
loads on posts that use it. H2s become the post's section rail and its
context-strip cells.

## Templating

`{{> partial}}` pulls in `src/partials/<name>.html`. `{{variable}}` is filled
from the values `build.js` passes per page — `title`, `description`,
`canonical`, `nav`, `year`, and the writing lists. Adding a route means adding
a file to `src/pages/` and an entry to `pageConfig` in `build.js`.

## Design

Ground is a blue-leaning graphite. Two accents carry meaning rather than
decoration: amber marks what is live or current, cyan marks data and links.
Type is three families with three jobs — Archivo on its expanded width axis
sets headings, Newsreader reads long-form, IBM Plex Mono labels and holds code.

The context strip under the header is the one signature element. It maps the
page's own sections: cells you have read compact and dim, the cell you are in
burns amber, and clicking a cell jumps there. Its readout is scroll depth.

## Deploying

`vercel.json` sets the build command, clean URLs, and the `/ingest` rewrite that
proxies PostHog. Analytics is skipped on localhost. The PostHog project key is
public and lives in `src/assets/analytics.js`.
