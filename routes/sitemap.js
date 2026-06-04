const express = require('express');
const router = express.Router();
const { readData } = require('../utils/dataManager');

router.get('/sitemap.xml', (req, res) => {
  const siteUrl = process.env.SITE_URL || 'https://aquasalon.es';
  const works = readData('works.json').filter(w => w.published);
  const services = readData('services.json').filter(s => s.active);

  const staticPages = ['', '/servicios', '/trabajos', '/nosotros', '/contacto', '/reservar'];

  let urls = staticPages.map(p => `
  <url>
    <loc>${siteUrl}${p}</loc>
    <changefreq>${p === '' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${p === '' ? '1.0' : '0.8'}</priority>
  </url>`).join('');

  urls += services.map(s => `
  <url>
    <loc>${siteUrl}/servicios/${s.slug}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`).join('');

  urls += works.map(w => `
  <url>
    <loc>${siteUrl}/trabajos/${w.slug}</loc>
    <lastmod>${new Date(w.createdAt).toISOString().split('T')[0]}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`).join('');

  res.set('Content-Type', 'application/xml');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}
</urlset>`);
});

router.get('/robots.txt', (req, res) => {
  const siteUrl = process.env.SITE_URL || 'https://aquasalon.es';
  res.type('text/plain');
  res.send(`User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: ${siteUrl}/sitemap.xml`);
});

module.exports = router;
