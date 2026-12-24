import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [rawProfile, nextCmd, ...restArgs] = process.argv.slice(2);
const profile = (rawProfile || 'dev').toLowerCase() === 'prod' ? 'prod' : 'dev';
const cwd = process.cwd();
const profileFile = path.join(cwd, `.env.${profile}`);

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

const fileVars = parseEnvFile(profileFile);
const childEnv = {
  ...process.env,
  ...fileVars,
  APP_PROFILE: profile,
  NEXT_PUBLIC_APP_ENV: profile,
};

console.log(`[AutoBot Website] Starting "${nextCmd}" with profile: ${profile.toUpperCase()} (${path.basename(profileFile)})`);

const child = spawn('npx', ['next', nextCmd, ...restArgs], {
  cwd,
  env: childEnv,
  stdio: 'inherit',
  shell: true,
});

child.on('exit', (code) => process.exit(code ?? 0));
