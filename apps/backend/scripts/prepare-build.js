/* eslint-disable @typescript-eslint/no-var-requires */
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const backendDir = path.resolve(__dirname, '..');
const apiContractDir = path.resolve(backendDir, '../../packages/api-contract');
const apiContractDist = path.join(apiContractDir, 'dist', 'index.js');
const prismaOnly = process.argv.includes('--prisma-only');

function run(cmd, cwd) {
  console.log(`[prepare-build] Running: ${cmd} (cwd: ${cwd})`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

if (!prismaOnly && fs.existsSync(apiContractDir) && !fs.existsSync(apiContractDist)) {
  run('pnpm build', apiContractDir);
}

try {
  run('npx prisma generate', backendDir);
} catch (err) {
  let hasGeneratedClient = false;
  try {
    const prismaClientDir = path.dirname(
      require.resolve('@prisma/client/package.json', { paths: [backendDir] }),
    );
    require.resolve('.prisma/client', { paths: [prismaClientDir, backendDir] });
    hasGeneratedClient = true;
  } catch {
    hasGeneratedClient = false;
  }

  if (process.platform === 'win32' && hasGeneratedClient) {
    console.warn(
      '[prepare-build] Prisma engine DLL locked on Windows (likely running dev server); using existing generated @prisma/client.',
    );
  } else {
    throw err;
  }
}

if (
  !prismaOnly &&
  process.env.DATABASE_URL &&
  !process.env.DATABASE_URL.includes('localhost') &&
  fs.existsSync(path.join(backendDir, 'prisma', 'migrations'))
) {
  try {
    run('npx prisma migrate deploy', backendDir);
  } catch (err) {
    console.warn(`[prepare-build] Skipping automatic prisma migrate deploy (${err?.message}).`);
  }
}
