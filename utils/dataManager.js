const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');
const BACKUP_DIR = path.join(__dirname, '../backups');

function readData(filename) {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

function writeData(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function backupData(filename) {
  if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const source = path.join(DATA_DIR, filename);
  if (!fs.existsSync(source)) return;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dest = path.join(BACKUP_DIR, `${filename}.${timestamp}.bak`);
  fs.copyFileSync(source, dest);
  cleanOldBackups(filename);
}

function cleanOldBackups(filename) {
  const files = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.startsWith(filename))
    .map(f => ({ name: f, time: fs.statSync(path.join(BACKUP_DIR, f)).mtime }))
    .sort((a, b) => b.time - a.time);
  files.slice(10).forEach(f => fs.unlinkSync(path.join(BACKUP_DIR, f.name)));
}

module.exports = { readData, writeData, backupData };
