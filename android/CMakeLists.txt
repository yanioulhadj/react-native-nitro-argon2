project(NitroArgon2)
cmake_minimum_required(VERSION 3.9.0)

set (PACKAGE_NAME NitroArgon2)
set (CMAKE_VERBOSE_MAKEFILE ON)
set (CMAKE_CXX_STANDARD 20)

set (ARGON2_DIR ${CMAKE_SOURCE_DIR}/../cpp/vendor/argon2)

# Vendored Argon2 reference implementation (portable C, no SIMD)
add_library(argon2_ref STATIC
        ${ARGON2_DIR}/src/argon2.c
        ${ARGON2_DIR}/src/core.c
        ${ARGON2_DIR}/src/encoding.c
        ${ARGON2_DIR}/src/ref.c
        ${ARGON2_DIR}/src/thread.c
        ${ARGON2_DIR}/src/blake2/blake2b.c
)
target_include_directories(argon2_ref PUBLIC ${ARGON2_DIR}/include PRIVATE ${ARGON2_DIR}/src)
set_target_properties(argon2_ref PROPERTIES POSITION_INDEPENDENT_CODE ON)

# Define C++ library and add all sources
add_library(${PACKAGE_NAME} SHARED
        src/main/cpp/cpp-adapter.cpp
        ../cpp/HybridArgon2.cpp
        ../cpp/Argon2Core.cpp
)

# Add Nitrogen specs :)
include(${CMAKE_SOURCE_DIR}/../nitrogen/generated/android/NitroArgon2+autolinking.cmake)

# Set up local includes
include_directories(
        "src/main/cpp"
        "../cpp"
)

find_library(LOG_LIB log)

# Link all libraries together
target_link_libraries(
        ${PACKAGE_NAME}
        argon2_ref
        ${LOG_LIB}
        android                                   # <-- Android core
)
