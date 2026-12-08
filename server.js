'use strict';

const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;

app.disable('x-powered-by');

// Block direct HTTP access to server/project metadata and SQL schema files
const BLOCKED = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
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
    /\/\./.test(lower)
  ) {
    return res.status(404).send('Not found');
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

app.listen(PORT, HOST, () => {
  console.log(`Beauty Bar listening on http://${HOST}:${PORT}`);
});
