const fs = require('fs');
const path = require('path');

const srcDir = path.resolve(__dirname, '../dist/school-erp-client/browser');
const destDir = path.resolve(__dirname, '../../backend/frontend');

if (!fs.existsSync(srcDir)) {
  console.error(`[ERROR] Build directory not found: ${srcDir}`);
  console.error('Please run "npm run build" first.');
  process.exit(1);
}

// Ensure destination directory exists
if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

// Clean old files in backend/frontend before copying
try {
  const existingFiles = fs.readdirSync(destDir);
  for (const file of existingFiles) {
    if (file !== '.gitkeep') {
      fs.rmSync(path.join(destDir, file), { recursive: true, force: true });
    }
  }
} catch (e) {
  console.warn('[WARN] Could not clean old files:', e.message);
}

// Copy new bundle files
fs.cpSync(srcDir, destDir, { recursive: true });
console.log(`[SUCCESS] Copied Angular production bundle -> ${destDir}`);
