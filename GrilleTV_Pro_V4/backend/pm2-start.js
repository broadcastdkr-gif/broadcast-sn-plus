// Script wrapper pour PM2
const { spawn } = require('child_process');
const path = require('path');

const tsxPath = path.join(__dirname, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const serverPath = path.join(__dirname, 'src', 'server.ts');
const nodePath = '/snap/bin/node';

const child = spawn(nodePath, [tsxPath, 'watch', serverPath], {
  cwd: __dirname,
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PATH: '/snap/bin:/usr/bin:/usr/local/bin:' + process.env.PATH
  },
  stdio: 'inherit'
});

child.on('error', (err) => {
  console.error('Erreur démarrage:', err);
  process.exit(1);
});

child.on('exit', (code) => {
  console.log(`Processus terminé avec le code ${code}`);
  process.exit(code || 0);
});

process.on('SIGTERM', () => {
  child.kill('SIGTERM');
});

process.on('SIGINT', () => {
  child.kill('SIGINT');
});

