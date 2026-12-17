#include "HybridArgon2.hpp"

#include "Argon2Core.hpp"

#include <stdexcept>

namespace margelo::nitro::nitroargon2 {

namespace a2 = ::nitroargon2::core;

namespace {

a2::Params toParams(double iterations, double memory, double parallelism, double hashLength,
                      double mode) {
  a2::Params params;
  params.iterations = a2::toUint32(iterations, "iterations");
  params.memoryKiB = a2::toUint32(memory, "memory");
  params.parallelism = a2::toUint32(parallelism, "parallelism");
  params.hashLength = a2::toUint32(hashLength, "hashLength");
  const uint32_t m = a2::toUint32(mode, "mode");
  if (m > 2) throw std::invalid_argument("mode must be 'argon2d', 'argon2i' or 'argon2id'");
  params.mode = static_cast<a2::Mode>(m);
  return params;
}

std::vector<uint8_t> toSalt(const std::optional<std::string>& salt, bool saltIsHex) {
  if (!salt.has_value()) return a2::randomBytes(a2::kDefaultSaltLength);
  if (saltIsHex) return a2::hexDecode(*salt);
  return std::vector<uint8_t>(salt->begin(), salt->end());
}

Argon2Hash doHash(const std::string& password, const std::optional<std::string>& salt,
                  bool saltIsHex, double iterations, double memory, double parallelism,
                  double hashLength, double mode) {
  const a2::Params params = toParams(iterations, memory, parallelism, hashLength, mode);
  const a2::Result result = a2::hash(password, toSalt(salt, saltIsHex), params);
  return Argon2Hash(result.rawHashHex, result.encodedHash);
}

} // namespace

std::shared_ptr<Promise<Argon2Hash>> HybridArgon2::hash(const std::string& password,
                                                        const std::optional<std::string>& salt,
                                                        bool saltIsHex, double iterations,
                                                        double memory, double parallelism,
                                                        double hashLength, double mode) {
  // Copy arguments: the lambda runs on Nitro's thread pool after this call returns.
  return Promise<Argon2Hash>::async(
      [password, salt, saltIsHex, iterations, memory, parallelism, hashLength, mode]() {
        return doHash(password, salt, saltIsHex, iterations, memory, parallelism, hashLength,
                      mode);
      });
}

Argon2Hash HybridArgon2::hashSync(const std::string& password,
                                  const std::optional<std::string>& salt, bool saltIsHex,
                                  double iterations, double memory, double parallelism,
                                  double hashLength, double mode) {
  return doHash(password, salt, saltIsHex, iterations, memory, parallelism, hashLength, mode);
}

std::shared_ptr<Promise<bool>> HybridArgon2::verify(const std::string& encodedHash,
                                                    const std::string& password) {
  return Promise<bool>::async(
      [encodedHash, password]() { return a2::verify(encodedHash, password); });
}

bool HybridArgon2::verifySync(const std::string& encodedHash, const std::string& password) {
  return a2::verify(encodedHash, password);
}

} // namespace margelo::nitro::nitroargon2
