import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import pool from './db.js';

const terminal = createInterface({ input, output });

try {
  const name = (await terminal.question('Staff name: ')).trim();
  const username = (await terminal.question('Username: ')).trim();
  const password = await terminal.question('Password (at least 8 characters): ');

  if (!name || !username || password.length < 8) {
    throw new Error('Enter a name, username and a password with 8 or more characters.');
  }

  const hash = await bcrypt.hash(password, 12);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [user] = await connection.execute(
      "INSERT INTO users (name, role) VALUES (?, 'staff')", [name]
    );
    await connection.execute(
      'INSERT INTO staff_accounts (staff_id, username, password_hash) VALUES (?, ?, ?)',
      [user.insertId, username, hash]
    );
    await connection.commit();
    console.log('Staff account created.');
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
} catch (error) {
  console.error(error.code === 'ER_DUP_ENTRY'
    ? 'That username is already in use.' : error.message);
  process.exitCode = 1;
} finally {
  terminal.close();
  await pool.end();
}
