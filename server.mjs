import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { buildCardUrl, readConfigFromLocation } from './assets/js/codec.js';
import { DEFAULT_PUBLIC_ORIGIN } from './assets/js/holidays.js';

const preview = {
  ru: {
    locale: 'ru_RU',
    title: 'Новогоднее поздравление для вас · 2027',
    description: 'Нажмите, чтобы прочитать поздравление. Внутри — ёлка с музыкой и подарки с предсказаниями.',
    alt: 'Новогоднее поздравление 2027. Нажмите, чтобы открыть.',
  },
  ua: {
    locale: 'uk_UA',
    title: 'Новорічне привітання для вас · 2027',
    description: 'Натисніть, щоб прочитати привітання. Усередині — ялинка з музикою та подарунки з передбаченнями.',
    alt: 'Новорічне привітання 2027. Натисніть, щоб відкрити.',
  },
  en: {
    locale: 'en_US',
    title: 'A New Year’s greeting for you · 2027',
    description: 'Tap to open your card. Light up the tree, read your greeting and unwrap the gifts!',
    alt: 'A New Year’s greeting for 2027. Tap to open.',
  },
};

const template = readFileSync(new URL('index.html', import.meta.url), 'utf8');

function cardHtml(url) {
  const card = readConfigFromLocation(url);
  const { locale, title, description, alt } = preview[card.lang];
  const image = `${DEFAULT_PUBLIC_ORIGIN}/assets/img/open-${card.setting}-${card.lang}.jpg`;
  // В адресе только доверенный домен и код base64url. Имена и пожелания
  // не подставляем в HTML и не используем в подписях к обложкам.
  const meta = `<title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="image_src" href="${image}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${buildCardUrl(card)}" />
  <meta property="og:locale" content="${locale}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${alt}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />
  <meta name="twitter:image:alt" content="${alt}" />`;
  return template.replace('<html lang="ru">', `<html lang="${locale.slice(0, 2)}">`)
    .replace(/<!-- preview:start -->[\s\S]*?<!-- preview:end -->/, meta);
}

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8',
};

// Публикуем только конструктор и файлы assets. URL запроса не становится путём на диске.
const files = new Map();
function addFile(path) {
  const type = types[extname(path)];
  if (!type) return;
  const data = readFileSync(new URL(path, import.meta.url));
  const gzip = type.startsWith('text/') ? gzipSync(data) : null;
  files.set('/' + path, { type, data, gzip });
}
addFile('create/index.html');
files.set('/create/', files.get('/create/index.html'));
for (const file of readdirSync(new URL('assets/', import.meta.url), { recursive: true })) {
  addFile('assets/' + file);
}

export function createCardServer() {
  return createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'");
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    }
    let url;
    try {
      url = new URL(req.url, DEFAULT_PUBLIC_ORIGIN);
    } catch {
      return res.writeHead(400).end();
    }
    if (url.pathname === '/create') return res.writeHead(308, { Location: '/create/' + url.search }).end();
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const html = cardHtml(url);
      res.writeHead(200, { 'Content-Type': types['.html'], 'Cache-Control': 'private, no-store',
        'Content-Length': Buffer.byteLength(html) });
      return res.end(html);
    }
    const file = files.get(url.pathname);
    if (!file) return res.writeHead(404).end();
    let body = file.data;
    if (file.gzip) {
      res.setHeader('Vary', 'Accept-Encoding');
      if (req.headers['accept-encoding']?.split(/,\s*/).includes('gzip')) {
        res.setHeader('Content-Encoding', 'gzip');
        body = file.gzip;
      }
    }
    res.writeHead(200, { 'Content-Type': file.type, 'Content-Length': body.length,
      'Cache-Control': file.gzip ? 'no-cache' : 'public, max-age=86400' });
    res.end(body);
  });
}

if (process.argv[1] === import.meta.filename) {
  const host = process.env.PORT ? '0.0.0.0' : '127.0.0.1';
  createCardServer().listen(Number(process.env.PORT || 8080), host);
}
