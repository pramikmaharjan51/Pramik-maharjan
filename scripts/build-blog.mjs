import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const origin = 'https://www.pramikmaharjan.com.np';
const articles = JSON.parse(readFileSync('content/blog.json', 'utf8'));
const html = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

function dateLabel(date) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));
}

function dateMarkup(date) {
  return `<time datetime="${html(date)}">${dateLabel(date)}</time>`;
}

function page({ title, description, path, body, article = false, structuredData }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0b0d0c">
  <title>${html(title)}</title>
  <meta name="description" content="${html(description)}">
  <link rel="canonical" href="${origin}${path}">
  <meta property="og:type" content="${article ? 'article' : 'website'}">
  <meta property="og:title" content="${html(title)}">
  <meta property="og:description" content="${html(description)}">
  <meta property="og:url" content="${origin}${path}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400..800&amp;display=swap" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400..800&amp;display=swap"></noscript>
  <link rel="stylesheet" href="/assets/blog.css">
  ${structuredData ? `<script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, '\\u003c')}</script>` : ''}
  <script src="/assets/analytics.js" defer></script>
</head>
<body>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="/"><img src="/favicon.svg" width="36" height="36" alt=""> Digital Pramik</a>
      <nav aria-label="Main navigation">
        <a href="/#services">Services</a>
        <a href="/#work">Work</a>
        <a href="/blog"${article ? '' : ' aria-current="page"'}>Blog</a>
        <a href="/#contact">Contact</a>
      </nav>
    </div>
  </header>
  <main class="wrap">${body}</main>
  <footer class="site-footer"><div class="wrap footer-inner">
    <a href="/">Digital Pramik</a>
    <button type="button" data-analytics-consent hidden>Allow Google Analytics</button>
  </div></footer>
</body>
</html>
`;
}

function image(article, className, lazy = false) {
  if (!article.image) return '';
  return `<img class="${className}" src="${html(article.image.src)}" alt="${html(article.image.alt)}"
    width="${article.image.width}" height="${article.image.height}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
}

function inline(value) {
  const text = String(value);
  let result = '';
  let end = 0;
  for (const match of text.matchAll(/\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g)) {
    const [syntax, emphasis, label, href] = match;
    result += html(text.slice(end, match.index));
    if (emphasis) {
      result += `<strong>${html(emphasis)}</strong>`;
    } else if (validUrl(href)) {
      result += `<a href="${html(href)}">${html(label)}</a>`;
    } else {
      result += html(syntax);
    }
    end = match.index + syntax.length;
  }
  return result + html(text.slice(end));
}

function textBlock(block) {
  if (block.heading) {
    const tag = block.level === 3 ? 'h3' : 'h2';
    return `<${tag}>${inline(block.heading)}</${tag}>`;
  }
  if (block.items) return `<ul>${block.items.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`;
  if (block.link) return `<p><a href="${html(block.link.href)}">${html(block.link.label)}</a></p>`;
  if (block.table) {
    const { headers, rows } = block.table;
    const headings = headers.map((cell) => `<th scope="col">${inline(cell)}</th>`).join('');
    const records = rows.map((row) => `<tr>${row.map((cell, index) => index === 0
      ? `<th scope="row">${inline(cell)}</th>`
      : `<td>${inline(cell)}</td>`).join('')}</tr>`).join('');
    return `<div class="table-scroll" tabindex="0" role="region" aria-label="${html(headers[0])} comparison">
      <table><thead><tr>${headings}</tr></thead><tbody>${records}</tbody></table>
    </div>`;
  }
  return `<p>${inline(block.text)}</p>`;
}

function validTable(table) {
  return Array.isArray(table?.headers) && table.headers.length > 0 &&
    table.headers.every((value) => typeof value === 'string' && value.trim()) &&
    Array.isArray(table.rows) && table.rows.length > 0 &&
    table.rows.every((row) => Array.isArray(row) && row.length === table.headers.length &&
      row.every((value) => typeof value === 'string'));
}

function validUrl(value) {
  return typeof value === 'string' && (/^\/(?![/\\])/.test(value) || /^https:\/\//i.test(value));
}

const slugs = new Set();
if (!Array.isArray(articles)) throw new Error('Blog content must be an array');
for (const article of articles) {
  const { slug, published, body, image: featured } = article;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? '') ||
      slugs.has(slug) || /^(admin|drafts?|private|internal|index)$/.test(slug)) {
    throw new Error(`Invalid or duplicate blog slug: ${slug}`);
  }
  for (const key of ['title', 'description', 'author']) {
    if (typeof article[key] !== 'string' || !article[key].trim()) throw new Error(`${slug}: missing ${key}`);
  }
  const date = new Date(published);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(published ?? '') ||
      Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== published) {
    throw new Error(`${slug}: publication date must be a valid YYYY-MM-DD date`);
  }
  if (!Array.isArray(body) || !body.length || body.some((block) =>
    !block || !(block.heading || block.text ||
      (Array.isArray(block.items) && block.items.length) || validTable(block.table) ||
      (block.link?.label && validUrl(block.link.href))))) {
    throw new Error(`${slug}: provide valid article content blocks`);
  }
  if (featured && (!validUrl(featured.src) || !featured.alt ||
      !Number.isInteger(featured.width) || featured.width < 1 ||
      !Number.isInteger(featured.height) || featured.height < 1)) {
    throw new Error(`${slug}: provide a featured image URL, alt text, width and height`);
  }
  slugs.add(slug);
}

articles.sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));
mkdirSync('blog', { recursive: true });
for (const article of articles) {
  const path = `/blog/${article.slug}`;
  const body = `
  <article class="article">
    <header>
      <a class="back" href="/blog">← All articles</a>
      <h1>${html(article.title)}</h1>
      <p class="byline">By ${html(article.author)} <span aria-hidden="true">·</span> ${dateMarkup(article.published)}</p>
      <p class="intro">${html(article.description)}</p>
    </header>
    ${image(article, 'article-image')}
    <div class="prose">${article.body.map(textBlock).join('\n')}</div>
  </article>`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.seoDescription || article.description,
    datePublished: article.published,
    mainEntityOfPage: origin + path,
    author: { '@type': 'Person', name: article.author },
    inLanguage: 'en',
  };
  if (article.author === 'Pramik Maharjan') structuredData.author.url = origin + '/#about';
  if (article.image) structuredData.image = new URL(article.image.src, origin).href;

  mkdirSync(`blog/${article.slug}`, { recursive: true });
  writeFileSync(`blog/${article.slug}/index.html`, page({
    title: article.seoTitle || `${article.title} | Digital Pramik`,
    description: article.seoDescription || article.description,
    path, body, article: true, structuredData,
  }));
}

const body = `
  <header class="listing-header">
    <h1>Blog</h1>
    <p>Practical guides on AI marketing and web development for small businesses.</p>
  </header>
  ${articles.length ? `<div class="cards">${articles.map((article) => `
    <article class="card">
      ${image(article, 'card-image', true)}
      <div class="card-content">
        ${dateMarkup(article.published)}
        <h2><a href="/blog/${article.slug}">${html(article.title)}</a></h2>
        <p>${html(article.description)}</p>
      </div>
    </article>`).join('')}</div>` : `
  <section class="empty">
    <h2>No articles yet</h2>
    <p>Browse the portfolio while the first articles are being prepared.</p>
    <a href="/#work">Explore my work <span aria-hidden="true">↗</span></a>
  </section>`}`;

writeFileSync('blog/index.html', page({
  title: 'AI Marketing & Web Development Blog | Digital Pramik',
  description: 'Read practical guides from Digital Pramik on AI marketing, web development and growing a small business online.',
  path: '/blog', body,
}));
