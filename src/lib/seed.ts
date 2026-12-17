import "server-only";
import type { Db } from "./db";
import { hashPassword } from "./password";

/** Creates the first Super Admin from the environment when there are no users. */
export async function seed(db: Db) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) return;
  const [{ count }] = await db.query<{ count: number }>("SELECT count(*)::int AS count FROM users");
  if (count > 0) return;
  await db.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'super_admin') ON CONFLICT (email) DO NOTHING",
    ["Super Admin", email, await hashPassword(password)],
  );
}
