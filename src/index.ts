import { NitroModules } from 'react-native-nitro-modules';
import type { Argon2 as Argon2Spec, Argon2Hash } from './specs/Argon2.nitro';

export type { Argon2Hash };

export type Argon2Mode = 'argon2d' | 'argon2i' | 'argon2id';

export interface Argon2Options {
  /** Time cost (number of passes). Default: 2 */
  iterations?: number;
  /** Memory cost in KiB. Default: 19456 (19 MiB, OWASP recommendation for argon2id) */
  memory?: number;
  /** Degree of parallelism (lanes / threads). Default: 1 */
  parallelism?: number;
  /** Length of the raw hash in bytes. Default: 32 */
  hashLength?: number;
  /** Argon2 variant. Default: 'argon2id' */
  mode?: Argon2Mode;
  /**
   * Salt. When omitted, 16 cryptographically random bytes are generated natively
   * (recommended for password storage). Must be at least 8 bytes.
   */
  salt?: string;
  /** How `salt` is encoded. Default: 'utf8' */
  saltEncoding?: 'utf8' | 'hex';
}

export const DEFAULT_OPTIONS = {
  iterations: 2,
  memory: 19456,
  parallelism: 1,
  hashLength: 32,
  mode: 'argon2id',
} as const satisfies Omit<Argon2Options, 'salt' | 'saltEncoding'>;

const MODES: Record<Argon2Mode, number> = {
  argon2d: 0,
  argon2i: 1,
  argon2id: 2,
};

let native: Argon2Spec | undefined;
function getNative(): Argon2Spec {
  native ??= NitroModules.createHybridObject<Argon2Spec>('Argon2');
  return native;
}

function toArgs(password: string, options: Argon2Options = {}) {
  const mode = options.mode ?? DEFAULT_OPTIONS.mode;
  const modeId = MODES[mode];
  if (modeId === undefined) {
    throw new Error(`Unknown Argon2 mode "${mode}"`);
  }
  return [
    password,
    options.salt,
    options.saltEncoding === 'hex',
    options.iterations ?? DEFAULT_OPTIONS.iterations,
    options.memory ?? DEFAULT_OPTIONS.memory,
    options.parallelism ?? DEFAULT_OPTIONS.parallelism,
    options.hashLength ?? DEFAULT_OPTIONS.hashLength,
    modeId,
  ] as const;
}

/**
 * Hashes a password off the JS thread.
 *
 * @example
 * const { encodedHash } = await hash('hunter2')
 * // store encodedHash, it contains the salt and parameters
 */
export function hash(
  password: string,
  options?: Argon2Options
): Promise<Argon2Hash> {
  return getNative().hash(...toArgs(password, options));
}

/**
 * Hashes a password synchronously on the JS thread.
 * Blocks the UI for the whole computation: prefer `hash()` unless you are already off the JS thread
 * (e.g. inside a worklet) or using very small parameters.
 */
export function hashSync(
  password: string,
  options?: Argon2Options
): Argon2Hash {
  return getNative().hashSync(...toArgs(password, options));
}

/**
 * Checks a password against an encoded hash (`$argon2id$v=19$...`), in constant time.
 * Resolves `false` on mismatch, rejects if `encodedHash` is malformed.
 */
export function verify(
  encodedHash: string,
  password: string
): Promise<boolean> {
  return getNative().verify(encodedHash, password);
}

/** Synchronous version of `verify()`. Blocks the JS thread. */
export function verifySync(encodedHash: string, password: string): boolean {
  return getNative().verifySync(encodedHash, password);
}

/**
 * Drop-in replacement for `react-native-argon2`'s default export:
 * `argon2(password, salt, options)`.
 */
export default function argon2(
  password: string,
  salt: string,
  options: Omit<Argon2Options, 'salt'> = {}
): Promise<Argon2Hash> {
  return hash(password, { ...options, salt });
}
