import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

// Ensure Python dependencies for GR Translation Engine are installed on cloud builders
try {
  if (fs.existsSync('requirements.txt')) {
    console.log('📦 Installing Python dependencies from requirements.txt...');
    execSync('pip3 install --break-system-packages -r requirements.txt || pip install -r requirements.txt', {
      stdio: 'inherit',
    });
    console.log('✓ Python dependencies installed successfully.');
  }
} catch (pyErr) {
  console.warn('Notice: Python dependencies will also be self-verified at runtime:', pyErr.message);
}

const distDir = path.resolve('dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Read index.html, style.css, app.js
let html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('style.css', 'utf8');
const js = fs.readFileSync('app.js', 'utf8');

function sanitizeEnv(val, fallback = '') {
  if (!val) return fallback;
  let clean = String(val).trim();
  clean = clean.replace(/^['"]+|['"]+$/g, '').trim();
  return clean || fallback;
}

// Inject environment variables from Render into index.html
let supabaseUrl = sanitizeEnv(process.env.VITE_SUPABASE_URL, 'https://uhlncqrevycxtxtdydav.supabase.co');
if (!supabaseUrl.startsWith('http://') && !supabaseUrl.startsWith('https://')) {
  supabaseUrl = 'https://' + supabaseUrl;
}
supabaseUrl = supabaseUrl.replace(/\/+$/, '');

const supabaseAnonKey = sanitizeEnv(process.env.VITE_SUPABASE_ANON_KEY, '');

const envScript = `  <script>
    window.__SUPABASE_URL__ = ${JSON.stringify(supabaseUrl)};
    window.__SUPABASE_ANON_KEY__ = ${JSON.stringify(supabaseAnonKey)};
  </script>`;

html = html.replace('</head>', `${envScript}\n</head>`);

// Write files to dist
fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(distDir, 'style.css'), css, 'utf8');
fs.writeFileSync(path.join(distDir, 'app.js'), js, 'utf8');

// Copy public directory to dist if it exists
if (fs.existsSync('public')) {
  fs.cpSync('public', distDir, { recursive: true });
}

// Copy vector glossary data directory to dist if it exists
if (fs.existsSync('data')) {
  fs.cpSync('data', path.join(distDir, 'data'), { recursive: true });
}

// Ensure key logo assets and admin portal in root are copied to dist
const rootAssets = [
  'mitra-emblem-clean.png',
  'mitra-logo.png',
  'mitra-banner.png',
  'admin.html',
  'admin.css',
  'admin.js',
  'algorithm.html',
  'gr_matching_diagram.jpg'
];
rootAssets.forEach((file) => {
  if (fs.existsSync(file)) {
    fs.copyFileSync(file, path.join(distDir, file));
  }
});

console.log('✓ Successfully built Maharashtra GR Portal into dist/');

