import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { loadEnvironment } from './config/env.js';
import {
  appendToCollection,
  connectDatabase,
  disconnectDatabase,
  nextId,
  readCollection,
} from './db.js';

function promptPassword(label) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    return Promise.reject(
      new Error('Run this command in an interactive terminal to enter the password securely.'),
    );
  }

  return new Promise((resolve, reject) => {
    let password = '';
    stdout.write(label);
    stdin.setRawMode(true);
    stdin.resume();

    const finish = (error) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
      stdout.write('\n');
      if (error) reject(error);
      else resolve(password);
    };

    const onData = (chunk) => {
      for (const character of chunk.toString()) {
        if (character === '\u0003') return finish(new Error('Admin creation cancelled.'));
        if (character === '\r' || character === '\n') return finish();
        if (character === '\u0008' || character === '\u007f') {
          password = password.slice(0, -1);
        } else if (character >= ' ') {
          password += character;
        }
      }
    };

    stdin.on('data', onData);
  });
}

async function createFirstAdmin() {
  const config = loadEnvironment();
  await connectDatabase(config);

  try {
    const terminal = createInterface({ input: stdin, output: stdout });
    const email = (await terminal.question('Admin email: ')).trim().toLowerCase();
    terminal.close();

    const parsedEmail = z.string().email().max(254).safeParse(email);
    if (!parsedEmail.success) throw new Error('Enter a valid email address.');

    const password = await promptPassword('Admin password (minimum 12 characters): ');
    const passwordBytes = Buffer.byteLength(password, 'utf8');
    if (password.length < 12 || passwordBytes > 72) {
      throw new Error('Password must be at least 12 characters and no more than 72 UTF-8 bytes.');
    }

    const admins = await readCollection('admins');
    if (admins.some((admin) => admin.email.toLowerCase() === email)) {
      throw new Error('An admin account with that email already exists.');
    }

    await appendToCollection('admins', {
      id: nextId(),
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'admin',
      active: true,
      createdAt: new Date().toISOString(),
    });
    console.log(`Administrator created for ${email}.`);
  } finally {
    await disconnectDatabase();
  }
}

createFirstAdmin().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
