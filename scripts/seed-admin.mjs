import { randomBytes, scryptSync } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const ADMIN_FILE_PATH = path.join(process.cwd(), 'src', 'data', 'admin.json');

function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString('hex');
}

async function resolveCredentials() {
  const argUser = process.argv[2];
  const argPass = process.argv[3];

  if (argUser && argPass) {
    return { username: argUser.trim(), password: argPass };
  }

  const rl = readline.createInterface({ input, output });
  try {
    const username = (await rl.question('Username admin (min. 3 karakter): ')).trim();
    const password = await rl.question('Password admin (min. 6 karakter): ');
    return { username, password };
  } finally {
    rl.close();
  }
}

async function main() {
  const { username, password } = await resolveCredentials();

  if (username.length < 3) {
    console.error('Error: Username minimal 3 karakter.');
    process.exit(1);
  }

  if (password.length < 6) {
    console.error('Error: Password minimal 6 karakter.');
    process.exit(1);
  }

  const salt = randomBytes(16).toString('hex');
  const account = {
    username,
    passwordSalt: salt,
    passwordHash: hashPassword(password, salt),
    sessionSecret: randomBytes(32).toString('hex'),
    createdAt: new Date().toISOString(),
  };

  await mkdir(path.dirname(ADMIN_FILE_PATH), { recursive: true });
  const tmpPath = `${ADMIN_FILE_PATH}.tmp`;
  await writeFile(tmpPath, `${JSON.stringify(account, null, 2)}\n`, 'utf8');
  await rename(tmpPath, ADMIN_FILE_PATH);

  console.log(`Admin account "${username}" seeded to src/data/admin.json`);
}

main().catch((err) => {
  console.error('Failed to seed admin account:', err);
  process.exit(1);
});
