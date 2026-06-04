const express = require('express');
const router = express.Router();
const { readData, writeData, backupData } = require('../utils/dataManager');
const { formLimiter } = require('../middleware/security');
const { v4: uuidv4 } = require('uuid');

router.post('/contact', formLimiter, (req, res) => {
  const { name, email, phone, message, service } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Por favor, completa todos los campos obligatorios.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Por favor, introduce un email válido.' });
  }

  const contacts = readData('contacts.json');
  const newContact = {
    id: uuidv4(),
    name, email,
    phone: phone || '',
    message,
    service: service || '',
    read: false,
    createdAt: new Date().toISOString()
  };
  contacts.push(newContact);
  backupData('contacts.json');
  writeData('contacts.json', contacts);
  res.json({ success: true, message: '¡Mensaje recibido! Te contactaremos en breve.' });
});

router.post('/appointment', formLimiter, (req, res) => {
  const { name, email, phone, service, preferredDate, preferredTime, comments } = req.body;
  if (!name || !phone || !service) {
    return res.status(400).json({ error: 'Por favor, completa todos los campos obligatorios.' });
  }

  const appointments = readData('appointments.json');
  const newAppt = {
    id: uuidv4(),
    name, email: email || '',
    phone, service, preferredDate: preferredDate || '',
    preferredTime: preferredTime || '',
    comments: comments || '',
    status: 'pending',
    scheduledDate: null,
    scheduledTime: null,
    createdAt: new Date().toISOString()
  };
  appointments.push(newAppt);
  backupData('appointments.json');
  writeData('appointments.json', appointments);
  res.json({ success: true, message: '¡Solicitud recibida! Te confirmaremos la cita en breve.' });
});

router.get('/services', (req, res) => {
  const services = readData('services.json').filter(s => s.active).sort((a, b) => a.order - b.order);
  res.json(services);
});

router.get('/works', (req, res) => {
  const works = readData('works.json').filter(w => w.published).sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json(works);
});

router.get('/testimonials', (req, res) => {
  const testimonials = readData('testimonials.json').filter(t => t.active);
  res.json(testimonials);
});

module.exports = router;
