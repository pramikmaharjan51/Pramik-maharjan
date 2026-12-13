# Publish a Digital Pramik article

Give Codex the approved article, author, publication date, and optional featured image. Ask it to add one entry to `content/blog.json`, then run the Vercel build command and deploy. This file contains the published article list, so keep drafts outside it.

Each entry uses these fields:

| Field | Value |
| --- | --- |
| `slug` | Unique lowercase, hyphenated URL ending such as `your-article-title`. Keep it stable once published. |
| `title`, `description` | Article title and short summary for the listing card and article. |
| `author`, `published` | Author name and real publication date in `YYYY-MM-DD` format. |
| `seoTitle`, `seoDescription` | Optional search metadata. Defaults use the article title and summary. |
| `image` | Optional `src`, `alt`, `width`, and `height`. Put site images in `assets/` and use an absolute site path such as `/assets/article-image.webp`. |
| `body` | Ordered blocks using `{"text":"…"}`, `{"heading":"…","level":2}` (or level 3), `{"items":["…"]}`, `{"link":{"href":"/#contact","label":"…"}}`, or `{"table":{"headers":["…"],"rows":[["…"]]}}`. Text supports `**bold**` and `[label](/path)`. |

Run `node scripts/build-blog.mjs && node scripts/generate-sitemap.mjs` to preview the generated pages and sitemap. Vercel runs these steps automatically. The listing links to `/blog/<slug>`, which is also the article's canonical and sitemap URL. Commit the content source and featured images. The site build produces the HTML.
