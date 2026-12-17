# react-native-nitro-argon2

Argon2 password hashing and verification for React Native, built with [Nitro Modules](https://nitro.margelo.com).

- `hash` and `verify` run off the JS thread, `hashSync` and `verifySync` are also available
- Same C reference implementation ([P-H-C/phc-winner-argon2](https://github.com/P-H-C/phc-winner-argon2)) on iOS and Android, so both platforms give identical results
- Random salt generated natively when none is given
- Safe defaults: argon2id, 19 MiB, 2 iterations, 1 lane ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#argon2id))
- Default export compatible with `react-native-argon2`
- New Architecture (Nitro Module)

## Installation

```sh
npm install react-native-nitro-argon2 react-native-nitro-modules
cd ios && pod install
```

## Usage

```ts
import { hash, verify } from 'react-native-nitro-argon2';

// Sign up: store encodedHash, it contains the salt and the parameters
const { encodedHash } = await hash('hunter2');

// Log in
const ok = await verify(encodedHash, 'hunter2'); // true
```

### `hash(password, options?)`

Hashes `password` on a background thread and resolves an `Argon2Hash`.

### `hashSync(password, options?)`

Same as `hash`, on the JS thread. It blocks the UI for the whole computation, so prefer `hash` unless the parameters are very small.

### `verify(encodedHash, password)`

Resolves `true` if `password` matches `encodedHash`, `false` otherwise. The Argon2 variant and parameters are read from `encodedHash`. The comparison runs in constant time.

### `verifySync(encodedHash, password)`

Same as `verify`, on the JS thread.

### `Argon2Options`

| Option         | Type                                   | Default      | Description                                                    |
| -------------- | -------------------------------------- | ------------ | -------------------------------------------------------------- |
| `mode`         | `'argon2d' \| 'argon2i' \| 'argon2id'` | `'argon2id'` | Argon2 variant                                                 |
| `iterations`   | `number`                               | `2`          | Time cost                                                      |
| `memory`       | `number`                               | `19456`      | Memory cost in KiB                                             |
| `parallelism`  | `number`                               | `1`          | Number of lanes, each one runs on its own thread               |
| `hashLength`   | `number`                               | `32`         | Length of the raw hash in bytes                                |
| `salt`         | `string`                               | random       | At least 8 bytes. 16 random bytes are generated when omitted   |
| `saltEncoding` | `'utf8' \| 'hex'`                      | `'utf8'`     | Encoding of `salt`                                             |

### `Argon2Hash`

| Field         | Description                                                       |
| ------------- | ----------------------------------------------------------------- |
| `rawHash`     | Raw hash, as lowercase hex                                        |
| `encodedHash` | PHC string, e.g. `$argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>`   |

### Errors

`hash` and `hashSync` throw when an option is invalid: salt shorter than 8 bytes, invalid hex salt, non-integer parameter, unknown mode, or parameters rejected by Argon2 (for example `memory` lower than `8 × parallelism`).

`verify` and `verifySync` throw when `encodedHash` is not a valid Argon2 hash. A wrong password is not an error: they return `false`.

### Migrating from `react-native-argon2`

The default export has the same signature and result:

```diff
- import argon2 from 'react-native-argon2';
+ import argon2 from 'react-native-nitro-argon2';

const { rawHash, encodedHash } = await argon2(password, salt, { mode: 'argon2id' });
```

Hashes from `react-native-argon2` are standard PHC strings, so they can be checked with `verify`.

## Contributing

- [Development workflow](CONTRIBUTING.md#development-workflow)
- [Sending a pull request](CONTRIBUTING.md#sending-a-pull-request)
- [Code of conduct](CODE_OF_CONDUCT.md)

## License

MIT

The Argon2 reference implementation vendored in `cpp/vendor/argon2` is dual licensed under CC0 1.0 and Apache 2.0.
