import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockNative = {
  hash: jest.fn(),
  hashSync: jest.fn(),
  verify: jest.fn(),
  verifySync: jest.fn(),
};

jest.mock('react-native-nitro-modules', () => ({
  NitroModules: {
    createHybridObject: jest.fn(() => mockNative),
  },
}));

import argon2, {
  DEFAULT_OPTIONS,
  hash,
  hashSync,
  verify,
  verifySync,
} from '../index';

const result = { rawHash: 'ab', encodedHash: '$argon2id$...' };

beforeEach(() => {
  mockNative.hash.mockReset().mockReturnValue(Promise.resolve(result));
  mockNative.hashSync.mockReset().mockReturnValue(result);
  mockNative.verify.mockReset().mockReturnValue(Promise.resolve(true));
  mockNative.verifySync.mockReset().mockReturnValue(false);
});

describe('hash', () => {
  it('uses OWASP defaults and a native random salt', async () => {
    await expect(hash('pw')).resolves.toEqual(result);
    expect(mockNative.hash).toHaveBeenCalledWith(
      'pw',
      undefined,
      false,
      DEFAULT_OPTIONS.iterations,
      DEFAULT_OPTIONS.memory,
      DEFAULT_OPTIONS.parallelism,
      DEFAULT_OPTIONS.hashLength,
      2
    );
  });

  it('forwards custom options', async () => {
    await hash('pw', {
      mode: 'argon2i',
      iterations: 3,
      memory: 65536,
      parallelism: 4,
      hashLength: 16,
      salt: '0011223344556677',
      saltEncoding: 'hex',
    });
    expect(mockNative.hash).toHaveBeenCalledWith(
      'pw',
      '0011223344556677',
      true,
      3,
      65536,
      4,
      16,
      1
    );
  });

  it('maps argon2d to 0', async () => {
    await hash('pw', { mode: 'argon2d' });
    expect(mockNative.hash.mock.calls[0]?.[7]).toBe(0);
  });

  it('rejects unknown modes before calling native code', () => {
    expect(() => hash('pw', { mode: 'argon3' as never })).toThrow(
      'Unknown Argon2 mode "argon3"'
    );
    expect(mockNative.hash).not.toHaveBeenCalled();
  });
});

describe('hashSync', () => {
  it('calls the synchronous native method', () => {
    expect(hashSync('pw', { salt: 'somesalt' })).toEqual(result);
    expect(mockNative.hashSync.mock.calls[0]?.slice(0, 3)).toEqual([
      'pw',
      'somesalt',
      false,
    ]);
  });
});

describe('verify', () => {
  it('forwards the encoded hash and password', async () => {
    await expect(verify('$argon2id$x', 'pw')).resolves.toBe(true);
    expect(mockNative.verify).toHaveBeenCalledWith('$argon2id$x', 'pw');
  });

  it('has a synchronous variant', () => {
    expect(verifySync('$argon2id$x', 'pw')).toBe(false);
    expect(mockNative.verifySync).toHaveBeenCalledWith('$argon2id$x', 'pw');
  });
});

describe('default export', () => {
  it('matches the react-native-argon2 signature', async () => {
    await argon2('pw', 'somesalt', { mode: 'argon2id', iterations: 2 });
    expect(mockNative.hash.mock.calls[0]?.slice(0, 4)).toEqual([
      'pw',
      'somesalt',
      false,
      2,
    ]);
  });
});
