import { hash, verify } from '@node-rs/argon2';

// 2 represents Algorithm.Argon2id in @node-rs/argon2 (numeric constant avoids ambient const enum issue in isolatedModules)
const ARGON2ID_ALGORITHM = 2;

export async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    algorithm: ARGON2ID_ALGORITHM,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });
}

export async function verifyPassword(hashStr: string, password: string): Promise<boolean> {
  try {
    return await verify(hashStr, password);
  } catch {
    return false;
  }
}
