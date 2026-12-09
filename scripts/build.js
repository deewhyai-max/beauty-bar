'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const JS_FILES = [
  'server.js',
  'app.js',
  'site-config.js',
  'admin/admin.js',
  'admin/portfolio.js',
];

for (const rel of JS_FILES) {
  execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], {
    stdio: 'inherit',
  });
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

function copyFile(srcRel, destRel) {
  const src = path.join(ROOT, srcRel);
  const dest = path.join(DIST, destRel || srcRel);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required asset for build: ${srcRel}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

// Public web files only (never expose server.js, package.json, supabase/, or unused reference files)
const PUBLIC_FILES = [
  ['index.html', 'index.html'],
  ['404.html', '404.html'],
  ['styles.css', 'styles.css'],
  ['app.js', 'app.js'],
  ['admin/index.html', 'admin/index.html'],
  ['admin/admin.css', 'admin/admin.css'],
  ['admin/admin.js', 'admin/admin.js'],
  ['admin/portfolio.js', 'admin/portfolio.js'],
  ['assets/studio-chair.jpg', 'assets/studio-chair.jpg'],
  ['assets/studio-craft.jpg', 'assets/studio-craft.jpg'],
  ['public/assets/aistudio/IMG_0143_fc1fe289.jpeg', 'assets/aistudio/IMG_0143_fc1fe289.jpeg'],
];

for (const [srcRel, destRel] of PUBLIC_FILES) {
  copyFile(srcRel, destRel);
}

// Allow Vercel environment variable overrides for public Supabase client config
const envUrl = (process.env.SUPABASE_URL || '').trim();
const envKey = (process.env.SUPABASE_ANON_KEY || '').trim();
const configDest = path.join(DIST, 'site-config.js');

if (envUrl && envKey) {
  fs.writeFileSync(
    configDest,
    'window.BEAUTY_BAR = ' +
      JSON.stringify({ SUPABASE_URL: envUrl, SUPABASE_ANON_KEY: envKey }, null, 2) +
      ';\n',
    'utf8'
  );
} else {
  copyFile('site-config.js', 'site-config.js');
}

console.log(`Built ${PUBLIC_FILES.length + 1} files into dist/`);
