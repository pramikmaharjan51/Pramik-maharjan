import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const origin = 'https://www.pramikmaharjan.com.np';

// Keep the portfolio pages explicit. Only published HTML under blog/ is discovered.
const portfolio = [
  ['index.html', ['/']],
  ['cv.html', ['/cv.html']],
  ['resume.html', ['/resume.html']],
];

function blogPages(directory) {
  if (!existsSync(directory)) return [];

  return readdirSync(directory, { withFileTypes: true })
    .sort((first, second) => first.name.localeCompare(second.name))
    .flatMap((entry) => {
      if (!/^[a-z0-9][a-z0-9-]*(?:\.html)?$/.test(entry.name)) return [];
      if (['draft', 'drafts', 'private', 'admin', 'internal'].includes(entry.name)) return [];
      const file = directory + '/' + entry.name;
      if (entry.isDirectory()) return blogPages(file);
      if (!entry.isFile() || !file.endsWith('.html')) return [];
      if (entry.name !== 'index.html') return [[file, ['/' + file]]];
      return [[file, ['/' + directory, '/' + directory + '/']]];
    });
}

function attributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([^\s=<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
      .map(([, name, doubleQuoted, singleQuoted, unquoted]) => [
        name.toLowerCase(), doubleQuoted ?? singleQuoted ?? unquoted,
      ]),
  );
}

function indexableCanonical(file, paths) {
  const html = readFileSync(file, 'utf8');
  const head = (html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i)?.[1] ?? '')
    .replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');

  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const meta = attributes(tag);
    if (meta['http-equiv']?.toLowerCase() === 'refresh') return;
    if (/^(robots|googlebot|bingbot)$/i.test(meta.name ?? '') &&
        /(?:^|[\s,])(?:noindex|none)(?:$|[\s,])/i.test(meta.content ?? '')) return;
  }

  const canonicals = (head.match(/<link\b[^>]*>/gi) ?? [])
    .map(attributes)
    .filter((link) => /(?:^|\s)canonical(?:$|\s)/i.test(link.rel ?? ''));
  if (canonicals.length !== 1) return;
  const canonical = canonicals[0].href;
  if (paths.some((path) => canonical === origin + path)) return canonical;
}

const urls = new Set();
for (const [file, paths] of [...portfolio, ...blogPages('blog')]) {
  const url = indexableCanonical(file, paths);
  if (url) urls.add(url);
}

const entries = [...urls].map((url) => '  <url><loc>' + url + '</loc></url>');
writeFileSync('sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries,
  '</urlset>',
  '',
].join('\n'));
