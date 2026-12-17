import type { HybridObject } from 'react-native-nitro-modules';

/**
 * Same shape as `react-native-argon2`'s result, to make migrating easy.
 */
export interface Argon2Hash {
  /** Lowercase hex of the raw hash bytes. */
  rawHash: string;
  /** PHC string, e.g. `$argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>`. */
  encodedHash: string;
}

/**
 * Low-level native interface. Use the functions exported from `index.ts` instead.
 *
 * `mode`: 0 = argon2d, 1 = argon2i, 2 = argon2id.
 * `salt`: when undefined, 16 random bytes are generated natively.
 */
export interface Argon2 extends HybridObject<{ ios: 'c++'; android: 'c++' }> {
  hash(
    password: string,
    salt: string | undefined,
    saltIsHex: boolean,
    iterations: number,
    memory: number,
    parallelism: number,
    hashLength: number,
    mode: number
  ): Promise<Argon2Hash>;

  hashSync(
    password: string,
    salt: string | undefined,
    saltIsHex: boolean,
    iterations: number,
    memory: number,
    parallelism: number,
    hashLength: number,
    mode: number
  ): Argon2Hash;

  verify(encodedHash: string, password: string): Promise<boolean>;

  verifySync(encodedHash: string, password: string): boolean;
}
