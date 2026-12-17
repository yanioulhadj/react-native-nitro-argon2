# react-native-nitro-argon2

Argon2 password hashing and verification for React Native, built with [Nitro Modules](https://nitro.margelo.com).

- `hash` and `verify` run off the JS thread, `hashSync` and `verifySync` are also available
- Same C reference implementation ([P-H-C/phc-winner-argon2](https://github.com/P-H-C/phc-winner-argon2)) on iOS and Android, so both platforms give identical results
- Random salt generated natively when none is given
- Safe defaults: argon2id, 19 MiB, 2 iterations, 1 lane ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#argon2id))
- Default export compatible with `react-native-argon2`
- New Architecture (Nitro Module)

## Contributing

- [Development workflow](CONTRIBUTING.md#development-workflow)
- [Sending a pull request](CONTRIBUTING.md#sending-a-pull-request)
- [Code of conduct](CODE_OF_CONDUCT.md)

## License

MIT

The Argon2 reference implementation vendored in `cpp/vendor/argon2` is dual licensed under CC0 1.0 and Apache 2.0.
