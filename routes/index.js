const express = require('express');
const router = express.Router();
const { readData } = require('../utils/dataManager');

function getSettings() { return readData('settings.json'); }

router.get('/', (req, res) => {
  const settings = getSettings();
  const services = readData('services.json').filter(s => s.active && s.featured);
  const testimonials = readData('testimonials.json').filter(t => t.active && t.featured);
  const works = readData('works.json').filter(w => w.published && w.featured).slice(0, 6);
  res.render('pages/index', { settings, services, testimonials, works, page: 'home' });
});

router.get('/servicios', (req, res) => {
  const settings = getSettings();
  const services = readData('services.json').filter(s => s.active).sort((a, b) => a.order - b.order);
  const categories = [...new Set(services.map(s => s.category))];
  res.render('pages/services', { settings, services, categories, page: 'services' });
});

router.get('/servicios/:slug', (req, res) => {
  const settings = getSettings();
  const services = readData('services.json').filter(s => s.active);
  const service = services.find(s => s.slug === req.params.slug);
  if (!service) return res.redirect('/servicios');
  const related = services.filter(s => s.category === service.category && s.id !== service.id).slice(0, 3);
  res.render('pages/service-detail', { settings, service, related, page: 'services' });
});

router.get('/trabajos', (req, res) => {
  const settings = getSettings();
  const works = readData('works.json').filter(w => w.published).sort((a, b) => new Date(b.date) - new Date(a.date));
  const categories = [...new Set(works.map(w => w.category))];
  const { cat } = req.query;
  const filtered = cat ? works.filter(w => w.category === cat) : works;
  res.render('pages/works', { settings, works: filtered, categories, activeCategory: cat || 'all', page: 'works' });
});

router.get('/trabajos/:slug', (req, res) => {
  const settings = getSettings();
  const works = readData('works.json').filter(w => w.published);
  const work = works.find(w => w.slug === req.params.slug);
  if (!work) return res.redirect('/trabajos');
  const related = works.filter(w => w.category === work.category && w.id !== work.id).slice(0, 3);
  res.render('pages/work-detail', { settings, work, related, page: 'works' });
});

router.get('/nosotros', (req, res) => {
  const settings = getSettings();
  res.render('pages/about', { settings, page: 'about' });
});

router.get('/contacto', (req, res) => {
  const settings = getSettings();
  res.render('pages/contact', { settings, page: 'contact' });
});

router.get('/reservar', (req, res) => {
  const settings = getSettings();
  const services = readData('services.json').filter(s => s.active).sort((a, b) => a.order - b.order);
  res.render('pages/appointment', { settings, services, page: 'appointment' });
});

module.exports = router;
