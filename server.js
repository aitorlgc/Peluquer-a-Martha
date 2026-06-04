require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const session = require('express-session');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── SECURITY ─────────────────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      frameSrc: ["'self'", "https://www.google.com"],
      connectSrc: ["'self'"]
    }
  }
}));

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'aqua-default-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

const { sanitizeMiddleware } = require('./middleware/security');
app.use(sanitizeMiddleware);

// ─── STATIC FILES ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0,
  etag: true
}));

// ─── TEMPLATE ENGINE ─────────────────────────────────────────────────────────
app.set('view engine', 'html');
app.set('views', path.join(__dirname, 'views'));

const { readData } = require('./utils/dataManager');

app.engine('html', (filePath, options, callback) => {
  fs.readFile(filePath, 'utf-8', (err, content) => {
    if (err) return callback(err);
    try {
      const rendered = renderTemplate(content, options, filePath);
      callback(null, rendered);
    } catch (e) {
      callback(e);
    }
  });
});

function renderTemplate(content, data, filePath) {
  const settings = data.settings || readData('settings.json');

  // Load partials
  const partialsDir = path.join(__dirname, 'views/partials');
  const header = fs.existsSync(path.join(partialsDir, 'header.html'))
    ? fs.readFileSync(path.join(partialsDir, 'header.html'), 'utf-8') : '';
  const footer = fs.existsSync(path.join(partialsDir, 'footer.html'))
    ? fs.readFileSync(path.join(partialsDir, 'footer.html'), 'utf-8') : '';

  content = content.replace(/\{\{> header\}\}/g, header);
  content = content.replace(/\{\{> footer\}\}/g, footer);

  // Simple template engine: {{variable}}, {{#if}}, {{#each}}
  content = processTemplate(content, { ...data, settings });
  return content;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
}

function processTemplate(template, data) {
  // {{#each array}}...{{/each}}
  template = template.replace(/\{\{#each\s+([\w.]+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (_, key, block) => {
    const arr = getNestedValue(data, key);
    if (!Array.isArray(arr)) return '';
    return arr.map((item, index) => {
      let itemBlock = block;
      itemBlock = itemBlock.replace(/\{\{@index\}\}/g, index);
      itemBlock = processTemplate(itemBlock, { ...data, ...item, _item: item });
      return itemBlock;
    }).join('');
  });

  // {{#if condition}}...{{else}}...{{/if}}
  template = template.replace(/\{\{#if\s+([\w.!]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, key, block) => {
    const negate = key.startsWith('!');
    const realKey = negate ? key.slice(1) : key;
    const val = getNestedValue(data, realKey);
    const truthy = negate ? !val : !!val;
    const parts = block.split(/\{\{else\}\}/);
    return truthy ? processTemplate(parts[0], data) : processTemplate(parts[1] || '', data);
  });

  // {{{unescaped}}}
  template = template.replace(/\{\{\{([\w.\s\-]+)\}\}\}/g, (_, key) => {
    const val = getNestedValue(data, key.trim());
    return val !== undefined ? String(val) : '';
  });

  // {{variable}}
  template = template.replace(/\{\{([\w.\s\-]+)\}\}/g, (_, key) => {
    const val = getNestedValue(data, key.trim());
    return val !== undefined ? escapeHtml(String(val)) : '';
  });

  return template;
}

// ─── ROUTES ───────────────────────────────────────────────────────────────────
const indexRouter = require('./routes/index');
const apiRouter = require('./routes/api');
const adminRouter = require('./routes/admin');
const sitemapRouter = require('./routes/sitemap');

app.use('/', sitemapRouter);
app.use('/', indexRouter);
app.use('/api', apiRouter);
app.use('/admin', adminRouter);

// Schema.org JSON-LD endpoint
app.get('/schema.json', (req, res) => {
  const settings = readData('settings.json');
  const siteUrl = process.env.SITE_URL || 'https://aquasalon.es';
  res.json({
    "@context": "https://schema.org",
    "@type": "HairSalon",
    "name": settings.business.name,
    "description": settings.business.description,
    "url": siteUrl,
    "telephone": settings.business.phone,
    "email": settings.business.email,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": settings.business.address,
      "addressLocality": settings.business.city || "Madrid",
      "addressCountry": "ES"
    },
    "priceRange": "€€",
    "image": `${siteUrl}/images/og-image.jpg`,
    "sameAs": Object.values(settings.social || {}).filter(Boolean)
  });
});

// ─── 404 & ERROR ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  const settings = readData('settings.json');
  res.status(404).render('pages/404', { settings, page: '404' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🌊 Aqua Salón corriendo en http://localhost:${PORT}`);
  console.log(`📋 Panel Admin: http://localhost:${PORT}/admin/login\n`);
});

const { startBackupScheduler } = require('./utils/backup');
startBackupScheduler();

module.exports = app;
