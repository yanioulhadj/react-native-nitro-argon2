# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-17

### Added

- `hash(password, options?)` hashes a password on a background thread and resolves `{ rawHash, encodedHash }`: the raw hash as lowercase hex and the PHC string, e.g. `$argon2id$v=19$m=19456,t=2,p=1$...`.
- `hashSync(password, options?)` does the same on the JS thread.
- `verify(encodedHash, password)` checks a password against a PHC string in constant time, on a background thread. The Argon2 variant and parameters are read from the string. It resolves `false` on a wrong password.
- `verifySync(encodedHash, password)` does the same on the JS thread.
- Options: `mode` (`argon2d`, `argon2i` or `argon2id`), `iterations`, `memory` in KiB, `parallelism`, `hashLength`, `salt` and `saltEncoding` (`utf8` or `hex`).
- Defaults follow the OWASP recommendation: argon2id, 19 MiB, 2 iterations, 1 lane, 32-byte hash.
- When no salt is given, 16 random bytes are generated natively with `arc4random_buf`.
- Default export `argon2(password, salt, options)` with the same signature and result as `react-native-argon2`, to switch libraries without changing call sites.
- Validation before hashing: salt shorter than 8 bytes, invalid hex salt, non-integer parameters, unknown mode and parameters rejected by Argon2 throw an error.
- iOS and Android share the Argon2 reference implementation (P-H-C/phc-winner-argon2, release 20190702), so both platforms produce the same hashes. Only the portable code is included, without SIMD.

### Requirements

- New Architecture and `react-native-nitro-modules` 0.37 or later.

[0.1.0]: https://github.com/yanioulhadj/react-native-nitro-argon2/releases/tag/v0.1.0
