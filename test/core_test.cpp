// Host-side tests for cpp/Argon2Core (no React Native needed).
// Run with: ./test/run-native-tests.sh
// Vectors come from the reference implementation's src/test.c (version 0x13).

#include "Argon2Core.hpp"

#include <cstdio>
#include <stdexcept>
#include <string>

using namespace nitroargon2::core;

static int failures = 0;

#define CHECK(cond)                                                     \
  do {                                                                  \
    if (!(cond)) {                                                      \
      std::fprintf(stderr, "FAIL %s:%d: %s\n", __FILE__, __LINE__, #cond); \
      failures++;                                                       \
    }                                                                   \
  } while (0)

template <typename F>
static bool throws(F&& f) {
  try {
    f();
  } catch (const std::exception&) {
    return true;
  }
  return false;
}

static std::vector<uint8_t> bytes(const std::string& s) { return {s.begin(), s.end()}; }

static void vector_test(Mode mode, uint32_t t, uint32_t mLog2, uint32_t p, const char* pwd,
                        const char* salt, const char* hex, const char* encoded) {
  Params params{t, 1u << mLog2, p, 32, mode};
  Result r = hash(pwd, bytes(salt), params);
  CHECK(r.rawHashHex == hex);
  CHECK(r.encodedHash == encoded);
  CHECK(verify(encoded, pwd));
  CHECK(!verify(encoded, std::string(pwd) + "x"));
}

int main() {
  // Argon2i v1.3
  vector_test(Mode::Argon2i, 2, 16, 1, "password", "somesalt",
              "c1628832147d9720c5bd1cfd61367078729f6dfb6f8fea9ff98158e0d7816ed0",
              "$argon2i$v=19$m=65536,t=2,p=1$c29tZXNhbHQ$wWKIMhR9lyDFvRz9YTZweHKfbftvj+qf+YFY4NeBbtA");
  // Argon2id v1.3
  vector_test(Mode::Argon2id, 2, 16, 1, "password", "somesalt",
              "09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7",
              "$argon2id$v=19$m=65536,t=2,p=1$c29tZXNhbHQ$CTFhFdXPJO1aFaMaO6Mm5c8y7cJHAph8ArZWb2GRPPc");

  // Round trip with random salt, default params, all modes.
  for (Mode mode : {Mode::Argon2d, Mode::Argon2i, Mode::Argon2id}) {
    Params params;
    params.mode = mode;
    Result r = hash("correct horse", randomBytes(kDefaultSaltLength), params);
    CHECK(r.rawHashHex.size() == 64);
    CHECK(verify(r.encodedHash, "correct horse"));
    CHECK(!verify(r.encodedHash, "battery staple"));
  }

  // Parallelism > 1 uses threads.
  {
    Params params;
    params.parallelism = 4;
    params.memoryKiB = 4096;
    Result r = hash("pw", randomBytes(16), params);
    CHECK(r.encodedHash.find("p=4") != std::string::npos);
    CHECK(verify(r.encodedHash, "pw"));
  }

  // Random salts differ.
  CHECK(randomBytes(16) != randomBytes(16));

  // Hex helpers.
  CHECK(hexDecode("00ffAB") == (std::vector<uint8_t>{0x00, 0xff, 0xab}));
  CHECK(throws([] { hexDecode("abc"); }));
  CHECK(throws([] { hexDecode("zz"); }));

  // Errors.
  CHECK(throws([] { hash("pw", bytes("short"), Params{}); }));        // salt < 8 bytes
  CHECK(throws([] { Params p; p.hashLength = 2; hash("pw", randomBytes(16), p); }));
  CHECK(throws([] { verify("not-a-hash", "pw"); }));
  CHECK(throws([] { verify("$argon2id$garbage", "pw"); }));
  CHECK(throws([] { toUint32(-1, "x"); }));
  CHECK(throws([] { toUint32(1.5, "x"); }));
  CHECK(toUint32(3, "x") == 3);

  if (failures == 0) std::printf("All native tests passed\n");
  return failures == 0 ? 0 : 1;
}
