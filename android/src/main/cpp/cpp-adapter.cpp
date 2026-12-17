#include <jni.h>
#include <fbjni/fbjni.h>
#include "NitroArgon2OnLoad.hpp"

JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void*) {
  return facebook::jni::initialize(vm, []() {
    margelo::nitro::nitroargon2::registerAllNatives();
  });
}
