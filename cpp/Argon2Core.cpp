#include "Argon2Core.hpp"

#include <cmath>
#include <stdexcept>

extern "C" {
#include "argon2.h"
}

#if defined(__APPLE__) || defined(__ANDROID__)
#include <stdlib.h> // arc4random_buf
#else
#include <sys/random.h> // getrandom
#include <sys/types.h>  // ssize_t
#endif

namespace nitroargon2::core {

namespace {

argon2_type toArgon2Type(Mode mode) {
  switch (mode) {
    case Mode::Argon2d:
      return Argon2_d;
    case Mode::Argon2i:
      return Argon2_i;
    case Mode::Argon2id:
      return Argon2_id;
  }
  throw std::invalid_argument("Unknown Argon2 mode");
}

void secureZero(void* data, size_t length) {
  volatile uint8_t* p = static_cast<volatile uint8_t*>(data);
  while (length--) *p++ = 0;
}

int hexValue(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

[[noreturn]] void throwArgon2Error(int code) {
  std::string message = std::string("Argon2 error: ") + argon2_error_message(code);
  switch (code) {
    case ARGON2_MEMORY_ALLOCATION_ERROR:
    case ARGON2_THREAD_FAIL:
      throw std::runtime_error(message);
    default:
      throw std::invalid_argument(message);
  }
}

} // namespace

std::vector<uint8_t> randomBytes(size_t length) {
  std::vector<uint8_t> bytes(length);
  if (length == 0) return bytes;
#if defined(__APPLE__) || defined(__ANDROID__)
  arc4random_buf(bytes.data(), length);
#else
  size_t filled = 0;
  while (filled < length) {
    ssize_t n = getrandom(bytes.data() + filled, length - filled, 0);
    if (n < 0) throw std::runtime_error("getrandom() failed");
    filled += static_cast<size_t>(n);
  }
#endif
  return bytes;
}

std::vector<uint8_t> hexDecode(const std::string& hex) {
  if (hex.size() % 2 != 0) throw std::invalid_argument("Hex salt must have an even number of characters");
  std::vector<uint8_t> out(hex.size() / 2);
  for (size_t i = 0; i < out.size(); i++) {
    int hi = hexValue(hex[2 * i]);
    int lo = hexValue(hex[2 * i + 1]);
    if (hi < 0 || lo < 0) throw std::invalid_argument("Hex salt contains non-hex characters");
    out[i] = static_cast<uint8_t>((hi << 4) | lo);
  }
  return out;
}

std::string hexEncode(const uint8_t* data, size_t length) {
  static const char* digits = "0123456789abcdef";
  std::string out(length * 2, '\0');
  for (size_t i = 0; i < length; i++) {
    out[2 * i] = digits[data[i] >> 4];
    out[2 * i + 1] = digits[data[i] & 0x0f];
  }
  return out;
}

uint32_t toUint32(double value, const char* name) {
  if (!std::isfinite(value) || value < 0 || value > 4294967295.0 || std::floor(value) != value) {
    throw std::invalid_argument(std::string(name) + " must be a non-negative integer");
  }
  return static_cast<uint32_t>(value);
}

Result hash(const std::string& password, const std::vector<uint8_t>& salt, const Params& params) {
  const argon2_type type = toArgon2Type(params.mode);
  const size_t encodedLength =
      argon2_encodedlen(params.iterations, params.memoryKiB, params.parallelism,
                        static_cast<uint32_t>(salt.size()), params.hashLength, type);

  std::vector<uint8_t> raw(params.hashLength);
  std::string encoded(encodedLength, '\0');

  const int rc = argon2_hash(params.iterations, params.memoryKiB, params.parallelism,
                             password.data(), password.size(), salt.data(), salt.size(),
                             raw.data(), raw.size(), encoded.data(), encoded.size(), type,
                             ARGON2_VERSION_13);
  if (rc != ARGON2_OK) {
    secureZero(raw.data(), raw.size());
    throwArgon2Error(rc);
  }

  // argon2_encodedlen() includes the trailing NUL; trim at the first NUL.
  encoded.resize(std::char_traits<char>::length(encoded.c_str()));

  Result result{hexEncode(raw.data(), raw.size()), std::move(encoded)};
  secureZero(raw.data(), raw.size());
  return result;
}

bool verify(const std::string& encodedHash, const std::string& password) {
  argon2_type type;
  // Check "argon2id" before "argon2i" since the latter is a prefix of the former.
  if (encodedHash.rfind("$argon2id$", 0) == 0) {
    type = Argon2_id;
  } else if (encodedHash.rfind("$argon2i$", 0) == 0) {
    type = Argon2_i;
  } else if (encodedHash.rfind("$argon2d$", 0) == 0) {
    type = Argon2_d;
  } else {
    throw std::invalid_argument("Not an Argon2 encoded hash");
  }

  const int rc = argon2_verify(encodedHash.c_str(), password.data(), password.size(), type);
  if (rc == ARGON2_OK) return true;
  if (rc == ARGON2_VERIFY_MISMATCH) return false;
  throwArgon2Error(rc);
}

} // namespace nitroargon2::core
