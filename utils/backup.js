const cron = require('node-cron');
const { backupData } = require('./dataManager');

const FILES = ['services.json','appointments.json','contacts.json','works.json','testimonials.json','settings.json'];

function startBackupScheduler() {
  // Daily backup at 2am
  cron.schedule('0 2 * * *', () => {
    FILES.forEach(f => backupData(f));
    console.log('[Backup] Daily backup completed:', new Date().toISOString());
  });
}

module.exports = { startBackupScheduler };
