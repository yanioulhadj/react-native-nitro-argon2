require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "NitroArgon2"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = package["license"]
  s.authors      = package["author"]

  s.platforms    = { :ios => min_ios_version_supported, :visionos => 1.0 }
  s.source       = { :git => "https://github.com/yanioulhadj/react-native-nitro-argon2.git", :tag => "#{s.version}" }

  s.source_files = [
    # C++ HybridObject + pure C++ core
    "cpp/*.{hpp,cpp}",
    # Vendored Argon2 reference implementation (portable, no SIMD)
    "cpp/vendor/argon2/include/*.h",
    "cpp/vendor/argon2/src/{argon2,core,encoding,ref,thread}.{c,h}",
    "cpp/vendor/argon2/src/blake2/*.{c,h}",
  ]
  s.private_header_files = ["cpp/**/*.h", "cpp/**/*.hpp"]

  s.pod_target_xcconfig = {
    "HEADER_SEARCH_PATHS" => "\"$(PODS_TARGET_SRCROOT)/cpp/vendor/argon2/include\"",
  }

  load 'nitrogen/generated/ios/NitroArgon2+autolinking.rb'
  add_nitrogen_files(s)

  s.dependency 'React-jsi'
  s.dependency 'React-callinvoker'
  install_modules_dependencies(s)
end
