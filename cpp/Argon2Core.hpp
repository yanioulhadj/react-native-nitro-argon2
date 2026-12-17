#pragma once

// Pure C++ wrapper around the Argon2 reference implementation.
// Has no dependency on Nitro/JSI so it can be unit-tested on the host (see test/).

#include <cstdint>
#include <string>
#include <vector>

namespace nitroargon2::core {

enum class Mode : int { Argon2d = 0, Argon2i = 1, Argon2id = 2 };

struct Params {
  uint32_t iterations = 2;     // t_cost
  uint32_t memoryKiB = 19456;  // m_cost, in KiB (OWASP 2023 minimum for argon2id)
  uint32_t parallelism = 1;    // lanes / threads
  uint32_t hashLength = 32;    // bytes
  Mode mode = Mode::Argon2id;
};

struct Result {
  std::string rawHashHex;  // lowercase hex of the raw hash
  std::string encodedHash; // PHC string: $argon2id$v=19$m=...,t=...,p=...$salt$hash
};

constexpr size_t kDefaultSaltLength = 16;

/** Cryptographically secure random bytes (arc4random_buf / getrandom). */
std::vector<uint8_t> randomBytes(size_t length);

/** Decodes a hex string (case-insensitive). Throws std::invalid_argument on bad input. */
std::vector<uint8_t> hexDecode(const std::string& hex);

/** Encodes bytes as lowercase hex. */
std::string hexEncode(const uint8_t* data, size_t length);

/** Converts a JS number to uint32, throwing std::invalid_argument if it is not a non-negative integer. */
uint32_t toUint32(double value, const char* name);

/** Hashes `password` with `salt`. Throws std::runtime_error / std::invalid_argument on failure. */
Result hash(const std::string& password, const std::vector<uint8_t>& salt, const Params& params);

/**
 * Verifies `password` against a PHC-encoded hash. The Argon2 variant is read from the prefix.
 * Returns false on mismatch, throws std::invalid_argument if the encoded hash is malformed.
 */
bool verify(const std::string& encodedHash, const std::string& password);

} // namespace nitroargon2::core
