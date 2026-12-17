#pragma once

#include "HybridArgon2Spec.hpp"

namespace margelo::nitro::nitroargon2 {

class HybridArgon2 : public HybridArgon2Spec {
public:
  HybridArgon2() : HybridObject(TAG), HybridArgon2Spec() {}

  std::shared_ptr<Promise<Argon2Hash>> hash(const std::string& password,
                                            const std::optional<std::string>& salt,
                                            bool saltIsHex, double iterations, double memory,
                                            double parallelism, double hashLength,
                                            double mode) override;

  Argon2Hash hashSync(const std::string& password, const std::optional<std::string>& salt,
                      bool saltIsHex, double iterations, double memory, double parallelism,
                      double hashLength, double mode) override;

  std::shared_ptr<Promise<bool>> verify(const std::string& encodedHash,
                                        const std::string& password) override;

  bool verifySync(const std::string& encodedHash, const std::string& password) override;
};

} // namespace margelo::nitro::nitroargon2
