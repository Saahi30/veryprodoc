import bcrypt from "bcryptjs";

export type User = { id: string; email: string; name: string; passwordHash: string };

const users = new Map<string, User>();

export async function createUser(email: string, name: string, password: string) {
  const key = email.toLowerCase();
  if (users.has(key)) throw new Error("User already exists");
  const passwordHash = await bcrypt.hash(password, 10);
  const user: User = { id: crypto.randomUUID(), email: key, name, passwordHash };
  users.set(key, user);
  return user;
}

export async function verifyUser(email: string, password: string) {
  const user = users.get(email.toLowerCase());
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  return ok ? user : null;
}
