#!/usr/bin/env bash
# Builds and runs the host-side C++ tests for cpp/Argon2Core.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
V="$ROOT/cpp/vendor/argon2"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT

CC="${CC:-cc}"
CXX="${CXX:-c++}"

for f in argon2.c core.c encoding.c ref.c thread.c blake2/blake2b.c; do
  "$CC" -std=c89 -O2 -Wall -I"$V/include" -I"$V/src" -c "$V/src/$f" -o "$OUT/$(basename "$f" .c).o"
done

"$CXX" -std=c++20 -O2 -Wall -Wextra -Werror -I"$ROOT/cpp" -I"$V/include" \
  "$ROOT/cpp/Argon2Core.cpp" "$ROOT/test/core_test.cpp" "$OUT"/*.o -lpthread -o "$OUT/core_test"

"$OUT/core_test"
