'use strict';

const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;

app.disable('x-powered-by');

// Block direct HTTP access to server/project metadata, build scripts, and SQL schema files
const BLOCKED = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/metadata.json',
  '/vercel.json',
  '/.gitignore',
  '/.env',
  '/.env.example',
]);

app.use((req, res, next) => {
  let cleanPath = '/';
  try {
    cleanPath = decodeURIComponent(req.path || '/');
  } catch {
    return res.status(400).send('Bad request');
  }
  const lower = cleanPath.toLowerCase();
  if (
    BLOCKED.has(lower) ||
    lower.startsWith('/node_modules') ||
    lower.startsWith('/supabase') ||
    lower.startsWith('/scripts') ||
    lower.startsWith('/dist') ||
    /\/\./.test(lower)
  ) {
    return res.status(404).send('Not found');
  }
  next();
});

// Mirror vercel.json canonical redirects & section shortcuts locally
const PERMANENT_REDIRECTS = new Map([
  ['/index.html', '/'],
  ['/admin', '/admin/'],
  ['/admin/index.html', '/admin/'],
  ['/studio', '/admin/'],
]);

const SECTION_REDIRECTS = new Map([
  ['/book', '/#book'],
  ['/booking', '/#book'],
  ['/services', '/#services'],
  ['/works', '/#works-anchor'],
  ['/about', '/#approach'],
  ['/visit', '/#visit'],
  ['/faq', '/#faq'],
]);

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (PERMANENT_REDIRECTS.has(req.path)) {
    return res.redirect(308, PERMANENT_REDIRECTS.get(req.path));
  }
  if (SECTION_REDIRECTS.has(req.path)) {
    return res.redirect(307, SECTION_REDIRECTS.get(req.path));
  }
  next();
});

// Allow optional environment variable overrides for public Supabase client config
app.get('/site-config.js', (req, res, next) => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    res.type('application/javascript');
    res.set('Cache-Control', 'no-cache');
    return res.send(
      'window.BEAUTY_BAR = ' +
        JSON.stringify({ SUPABASE_URL: url, SUPABASE_ANON_KEY: key }) +
        ';\n'
    );
  }
  next();
});

app.use(
  express.static(path.join(ROOT, 'public'), {
    dotfiles: 'ignore',
    index: false,
  })
);

app.use(
  express.static(ROOT, {
    dotfiles: 'ignore',
    index: 'index.html',
    redirect: true,
  })
);

// Non-file routes under /admin/ render the admin studio page (matches vercel.json rewrite)
app.get(/^\/admin\/(?!.*\.[a-zA-Z0-9]+$).*/, (req, res) => {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  res.sendFile(path.join(ROOT, 'admin', 'index.html'));
});

// Branded 404 fallback matching Vercel's static 404.html behavior
app.use((req, res) => {
  if (req.accepts('html')) {
    return res.status(404).sendFile(path.join(ROOT, '404.html'));
  }
  res.status(404).send('Not found');
});

app.listen(PORT, HOST, () => {
  console.log(`Beauty Bar listening on http://${HOST}:${PORT}`);
});
