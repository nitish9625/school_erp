const fs = require('fs');
const path = require('path');

const frontendRoot = path.resolve(__dirname, '..');
const backendFrontendRoot = path.resolve(__dirname, '../../backend/frontend');

const targets = [
  {
    name: 'Admin ERP',
    src: path.join(frontendRoot, 'dist/school-erp-client/browser'),
    dest: backendFrontendRoot,
    preserveSubdirs: new Set(['.gitkeep', 'student', 'teacher']),
  },
  {
    name: 'Student Portal',
    src: path.join(frontendRoot, 'dist/student-portal/browser'),
    dest: path.join(backendFrontendRoot, 'student'),
    preserveSubdirs: new Set(['.gitkeep']),
    optional: true,
  },
  {
    name: 'Teacher Portal',
    src: path.join(frontendRoot, 'dist/teacher-portal/browser'),
    dest: path.join(backendFrontendRoot, 'teacher'),
    preserveSubdirs: new Set(['.gitkeep']),
    optional: true,
  },
];

for (const target of targets) {
  if (!fs.existsSync(target.src)) {
    if (target.optional) {
      console.warn(`[SKIP] ${target.name} bundle not found: ${target.src}`);
      continue;
    }
    console.error(`[ERROR] Build directory not found: ${target.src}`);
    console.error('Please run "npm run build" first.');
    process.exit(1);
  }

  if (!fs.existsSync(target.dest)) {
    fs.mkdirSync(target.dest, { recursive: true });
  }

  try {
    const existingFiles = fs.readdirSync(target.dest);
    for (const file of existingFiles) {
      if (!target.preserveSubdirs.has(file)) {
        fs.rmSync(path.join(target.dest, file), { recursive: true, force: true });
      }
    }
  } catch (e) {
    console.warn(`[WARN] Could not clean old files in ${target.dest}:`, e.message);
  }

  fs.cpSync(target.src, target.dest, { recursive: true });
  console.log(`[SUCCESS] Synced ${target.name} -> ${target.dest}`);
}
