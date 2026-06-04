const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { requireAdmin, redirectIfAdmin } = require('../middleware/auth');
const { adminLimiter } = require('../middleware/security');
const { readData, writeData, backupData } = require('../utils/dataManager');
const upload = require('../middleware/upload');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

// ─── AUTH ─────────────────────────────────────────────────────────────────────

router.get('/login', redirectIfAdmin, (req, res) => {
  res.render('admin/login', { error: null, page: 'login' });
});

router.post('/login', adminLimiter, (req, res) => {
  const { username, password } = req.body;
  const adminUser = process.env.ADMIN_USERNAME || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin';
  if (username === adminUser && password === adminPass) {
    req.session.isAdmin = true;
    req.session.adminUser = username;
    const returnTo = req.session.returnTo || '/admin/dashboard';
    delete req.session.returnTo;
    return res.redirect(returnTo);
  }
  res.render('admin/login', { error: 'Usuario o contraseña incorrectos', page: 'login' });
});

router.post('/logout', requireAdmin, (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

router.get('/dashboard', requireAdmin, (req, res) => {
  const appointments = readData('appointments.json');
  const contacts = readData('contacts.json');
  const works = readData('works.json');
  const services = readData('services.json');

  const stats = {
    totalContacts: contacts.length,
    unreadContacts: contacts.filter(c => !c.read).length,
    totalAppointments: appointments.length,
    pendingAppointments: appointments.filter(a => a.status === 'pending').length,
    confirmedAppointments: appointments.filter(a => a.status === 'confirmed').length,
    totalWorks: works.filter(w => w.published).length,
    totalServices: services.filter(s => s.active).length,
    recentContacts: contacts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
    recentAppointments: appointments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
  };
  res.render('admin/dashboard', { stats, page: 'dashboard' });
});

// ─── WORKS ────────────────────────────────────────────────────────────────────

router.get('/trabajos', requireAdmin, (req, res) => {
  const works = readData('works.json').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.render('admin/works', { works, page: 'works' });
});

router.get('/trabajos/nuevo', requireAdmin, (req, res) => {
  res.render('admin/work-form', { work: null, page: 'works' });
});

router.get('/trabajos/:id/editar', requireAdmin, (req, res) => {
  const works = readData('works.json');
  const work = works.find(w => w.id === req.params.id);
  if (!work) return res.redirect('/admin/trabajos');
  res.render('admin/work-form', { work, page: 'works' });
});

router.post('/trabajos', requireAdmin, upload.array('images', 10), (req, res) => {
  const works = readData('works.json');
  const { title, description, longDescription, category, date, tags, hasBeforeAfter, published } = req.body;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const images = req.files ? req.files.map(f => `/images/uploads/${f.filename}`) : [];
  const newWork = {
    id: uuidv4(), title, slug, description, longDescription: longDescription || description,
    category: category || 'general', images,
    beforeImage: req.body.beforeImage || '', afterImage: images[0] || '',
    hasBeforeAfter: hasBeforeAfter === 'on',
    featured: req.body.featured === 'on',
    published: published === 'on',
    date: date || new Date().toISOString().split('T')[0],
    tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    createdAt: new Date().toISOString()
  };
  works.push(newWork);
  backupData('works.json');
  writeData('works.json', works);
  res.redirect('/admin/trabajos');
});

router.post('/trabajos/:id', requireAdmin, upload.array('images', 10), (req, res) => {
  const works = readData('works.json');
  const idx = works.findIndex(w => w.id === req.params.id);
  if (idx === -1) return res.redirect('/admin/trabajos');
  const { title, description, longDescription, category, date, tags, published } = req.body;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const newImages = req.files ? req.files.map(f => `/images/uploads/${f.filename}`) : [];
  const keepImages = Array.isArray(req.body.keepImages) ? req.body.keepImages : (req.body.keepImages ? [req.body.keepImages] : []);
  const images = [...keepImages, ...newImages];
  works[idx] = {
    ...works[idx], title, slug, description, longDescription: longDescription || description,
    category, images, afterImage: images[0] || works[idx].afterImage,
    hasBeforeAfter: req.body.hasBeforeAfter === 'on',
    featured: req.body.featured === 'on',
    published: published === 'on', date,
    tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    updatedAt: new Date().toISOString()
  };
  backupData('works.json');
  writeData('works.json', works);
  res.redirect('/admin/trabajos');
});

router.post('/trabajos/:id/eliminar', requireAdmin, (req, res) => {
  let works = readData('works.json');
  works = works.filter(w => w.id !== req.params.id);
  backupData('works.json');
  writeData('works.json', works);
  res.redirect('/admin/trabajos');
});

// ─── SERVICES ─────────────────────────────────────────────────────────────────

router.get('/servicios', requireAdmin, (req, res) => {
  const services = readData('services.json').sort((a, b) => a.order - b.order);
  res.render('admin/services', { services, page: 'services' });
});

router.get('/servicios/nuevo', requireAdmin, (req, res) => {
  res.render('admin/service-form', { service: null, page: 'services' });
});

router.get('/servicios/:id/editar', requireAdmin, (req, res) => {
  const services = readData('services.json');
  const service = services.find(s => s.id === req.params.id);
  if (!service) return res.redirect('/admin/servicios');
  res.render('admin/service-form', { service, page: 'services' });
});

router.post('/servicios', requireAdmin, upload.single('image'), (req, res) => {
  const services = readData('services.json');
  const { name, description, category, benefits } = req.body;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const image = req.file ? `/images/uploads/${req.file.filename}` : req.body.imageUrl || '';
  const newService = {
    id: slug, name, slug, category: category || 'general', description,
    benefits: benefits ? benefits.split('\n').map(b => b.trim()).filter(Boolean) : [],
    image, featured: req.body.featured === 'on', active: req.body.active !== 'off',
    order: services.length + 1, createdAt: new Date().toISOString()
  };
  services.push(newService);
  backupData('services.json');
  writeData('services.json', services);
  res.redirect('/admin/servicios');
});

router.post('/servicios/:id', requireAdmin, upload.single('image'), (req, res) => {
  const services = readData('services.json');
  const idx = services.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.redirect('/admin/servicios');
  const { name, description, category, benefits } = req.body;
  const image = req.file ? `/images/uploads/${req.file.filename}` : (req.body.imageUrl || services[idx].image);
  services[idx] = {
    ...services[idx], name, description, category,
    benefits: benefits ? benefits.split('\n').map(b => b.trim()).filter(Boolean) : [],
    image, featured: req.body.featured === 'on',
    active: req.body.active !== 'off', updatedAt: new Date().toISOString()
  };
  backupData('services.json');
  writeData('services.json', services);
  res.redirect('/admin/servicios');
});

router.post('/servicios/:id/eliminar', requireAdmin, (req, res) => {
  let services = readData('services.json');
  services = services.filter(s => s.id !== req.params.id);
  backupData('services.json');
  writeData('services.json', services);
  res.redirect('/admin/servicios');
});

// ─── APPOINTMENTS ─────────────────────────────────────────────────────────────

router.get('/citas', requireAdmin, (req, res) => {
  const appointments = readData('appointments.json').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const services = readData('services.json').filter(s => s.active);
  const { status } = req.query;
  const filtered = status ? appointments.filter(a => a.status === status) : appointments;
  res.render('admin/appointments', { appointments: filtered, services, activeStatus: status || 'all', page: 'appointments' });
});

router.get('/citas/nueva', requireAdmin, (req, res) => {
  const services = readData('services.json').filter(s => s.active);
  res.render('admin/appointment-form', { appointment: null, services, page: 'appointments' });
});

router.get('/citas/:id/editar', requireAdmin, (req, res) => {
  const appointments = readData('appointments.json');
  const appointment = appointments.find(a => a.id === req.params.id);
  if (!appointment) return res.redirect('/admin/citas');
  const services = readData('services.json').filter(s => s.active);
  res.render('admin/appointment-form', { appointment, services, page: 'appointments' });
});

router.post('/citas', requireAdmin, (req, res) => {
  const appointments = readData('appointments.json');
  const { name, email, phone, service, scheduledDate, scheduledTime, comments, status } = req.body;
  const newAppt = {
    id: uuidv4(), name, email: email || '', phone, service,
    preferredDate: scheduledDate || '', preferredTime: scheduledTime || '',
    scheduledDate: scheduledDate || null, scheduledTime: scheduledTime || null,
    comments: comments || '', status: status || 'pending',
    createdAt: new Date().toISOString()
  };
  appointments.push(newAppt);
  backupData('appointments.json');
  writeData('appointments.json', appointments);
  res.redirect('/admin/citas');
});

router.post('/citas/:id', requireAdmin, (req, res) => {
  const appointments = readData('appointments.json');
  const idx = appointments.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.redirect('/admin/citas');
  const { name, email, phone, service, scheduledDate, scheduledTime, comments, status } = req.body;
  appointments[idx] = {
    ...appointments[idx], name, email, phone, service,
    scheduledDate: scheduledDate || null, scheduledTime: scheduledTime || null,
    comments, status, updatedAt: new Date().toISOString()
  };
  backupData('appointments.json');
  writeData('appointments.json', appointments);
  res.redirect('/admin/citas');
});

router.post('/citas/:id/eliminar', requireAdmin, (req, res) => {
  let appointments = readData('appointments.json');
  appointments = appointments.filter(a => a.id !== req.params.id);
  backupData('appointments.json');
  writeData('appointments.json', appointments);
  res.redirect('/admin/citas');
});

// ─── CONTACTS ─────────────────────────────────────────────────────────────────

router.get('/contactos', requireAdmin, (req, res) => {
  const contacts = readData('contacts.json').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.render('admin/contacts', { contacts, page: 'contacts' });
});

router.post('/contactos/:id/leer', requireAdmin, (req, res) => {
  const contacts = readData('contacts.json');
  const idx = contacts.findIndex(c => c.id === req.params.id);
  if (idx !== -1) contacts[idx].read = true;
  writeData('contacts.json', contacts);
  res.redirect('/admin/contactos');
});

router.post('/contactos/:id/eliminar', requireAdmin, (req, res) => {
  let contacts = readData('contacts.json');
  contacts = contacts.filter(c => c.id !== req.params.id);
  backupData('contacts.json');
  writeData('contacts.json', contacts);
  res.redirect('/admin/contactos');
});

// ─── TESTIMONIALS ─────────────────────────────────────────────────────────────

router.get('/testimonios', requireAdmin, (req, res) => {
  const testimonials = readData('testimonials.json');
  res.render('admin/testimonials', { testimonials, page: 'testimonials' });
});

router.get('/testimonios/nuevo', requireAdmin, (req, res) => {
  res.render('admin/testimonial-form', { testimonial: null, page: 'testimonials' });
});

router.get('/testimonios/:id/editar', requireAdmin, (req, res) => {
  const testimonials = readData('testimonials.json');
  const testimonial = testimonials.find(t => t.id === req.params.id);
  if (!testimonial) return res.redirect('/admin/testimonios');
  res.render('admin/testimonial-form', { testimonial, page: 'testimonials' });
});

router.post('/testimonios', requireAdmin, upload.single('avatar'), (req, res) => {
  const testimonials = readData('testimonials.json');
  const { name, text, service, rating, date } = req.body;
  const avatar = req.file ? `/images/uploads/${req.file.filename}` : '';
  testimonials.push({
    id: uuidv4(), name, text, service: service || '', rating: parseInt(rating) || 5,
    date: date || new Date().toISOString().split('T')[0], avatar,
    featured: req.body.featured === 'on', active: req.body.active !== 'off',
    createdAt: new Date().toISOString()
  });
  backupData('testimonials.json');
  writeData('testimonials.json', testimonials);
  res.redirect('/admin/testimonios');
});

router.post('/testimonios/:id', requireAdmin, upload.single('avatar'), (req, res) => {
  const testimonials = readData('testimonials.json');
  const idx = testimonials.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.redirect('/admin/testimonios');
  const { name, text, service, rating, date } = req.body;
  const avatar = req.file ? `/images/uploads/${req.file.filename}` : testimonials[idx].avatar;
  testimonials[idx] = {
    ...testimonials[idx], name, text, service, rating: parseInt(rating) || 5,
    date, avatar, featured: req.body.featured === 'on',
    active: req.body.active !== 'off', updatedAt: new Date().toISOString()
  };
  backupData('testimonials.json');
  writeData('testimonials.json', testimonials);
  res.redirect('/admin/testimonios');
});

router.post('/testimonios/:id/eliminar', requireAdmin, (req, res) => {
  let testimonials = readData('testimonials.json');
  testimonials = testimonials.filter(t => t.id !== req.params.id);
  backupData('testimonials.json');
  writeData('testimonials.json', testimonials);
  res.redirect('/admin/testimonios');
});

// ─── SETTINGS ─────────────────────────────────────────────────────────────────

router.get('/configuracion', requireAdmin, (req, res) => {
  const settings = readData('settings.json');
  res.render('admin/settings', { settings, page: 'settings' });
});

router.post('/configuracion', requireAdmin, (req, res) => {
  const settings = readData('settings.json');
  const { businessName, tagline, description, phone, whatsapp, email, address,
    instagram, facebook, tiktok, pinterest,
    seoTitle, seoDescription, seoKeywords,
    clientsServed, yearsExperience, satisfactionRate, awardsWon } = req.body;

  settings.business = { ...settings.business, name: businessName, tagline, description, phone, whatsapp, email, address };
  settings.social = { instagram, facebook, tiktok, pinterest };
  settings.seo = { ...settings.seo, title: seoTitle, description: seoDescription, keywords: seoKeywords };
  settings.stats = {
    clientsServed: parseInt(clientsServed) || settings.stats.clientsServed,
    yearsExperience: parseInt(yearsExperience) || settings.stats.yearsExperience,
    satisfactionRate: parseInt(satisfactionRate) || settings.stats.satisfactionRate,
    awardsWon: parseInt(awardsWon) || settings.stats.awardsWon
  };

  if (req.body.hours) {
    const days = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
    days.forEach(day => {
      settings.hours[day] = {
        open: req.body[`hours_${day}_open`] || '',
        close: req.body[`hours_${day}_close`] || '',
        closed: req.body[`hours_${day}_closed`] === 'on'
      };
    });
  }
  backupData('settings.json');
  writeData('settings.json', settings);
  res.redirect('/admin/configuracion');
});

module.exports = router;
