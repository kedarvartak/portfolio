# Kedar Vartak — Portfolio

The source for [kedarvartak.com](https://www.kedarvartak.com): my personal portfolio for practical AI systems, coding-agent tooling, and engineering writeups.

Plain HTML, CSS, and JavaScript. No framework, and nothing to install.

## Run locally

```bash
npm run dev      # http://localhost:4000, rebuilds on refresh
npm run build    # writes dist/
```

## Layout

```
build.js          fills in partials, turns writeups into pages, writes dist/
serve.js          dev server with clean URLs
src/pages/        one file per page
src/templates/    writeup.html, used for every writeup
src/partials/     head and scripts, included with {{> name}}
src/assets/       globals.css, pager.css, ocean.css, easy-sanity.css, fonts, and scripts
writeups/         posts as Markdown
public/           images and diagrams, copied as they are
```

The navigation and page titles live in `build.js`.

## No scrolling

Every page is exactly one screen. `pager.js` splits taller content into pages, turned with the prev and next buttons, arrow keys, mouse wheel, or a swipe.

## Ocean

On screens wider than 1024px, the page floats on a painted anime sea. `ocean-paint.js` holds the WebGL shaders: rocks and sea bed are painted once per window size, and the water over them every frame. `ocean.js` runs them, and `sea-life.js` draws the fish and seagulls. Behind the text the water turns calm and keeps to a narrow range of tone, so it stays easy to read; the matching text colours are in `ocean.css`. Everything holds still for visitors who ask for reduced motion and on machines too slow to animate it, and pauses in hidden tabs. Narrow screens, and browsers without WebGL, get a plain colour.

## Writeups

Add a Markdown file to `writeups/` with `title`, `date`, and `excerpt` frontmatter. It becomes `/writeups/<filename>` and appears in the list, newest first. Mermaid code blocks render as diagrams in the browser.

## Analytics

PostHog and Vercel Analytics run in production and are skipped on localhost. PostHog requests go through the `/ingest` rewrites in `vercel.json`.

## Contact

[Website](https://www.kedarvartak.com) · [GitHub](https://github.com/kedarvartak) · [LinkedIn](https://linkedin.com/in/kedar-vartak20) · [Email](mailto:kedarvartak01@gmail.com)
