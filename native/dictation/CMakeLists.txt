cmake_minimum_required(VERSION 3.20)
project(claudefriend_dictation CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Compute backends are separate DLLs next to the exe, loaded at startup (ggml_backend_load_all):
# the CPU one picks the best instruction set for the machine, and the Vulkan (any GPU vendor) one
# only loads when the graphics driver has Vulkan. Users need no SDK; only building the Vulkan
# DLL needs the Vulkan SDK, and without it the build is CPU only.
set(BUILD_SHARED_LIBS ON CACHE BOOL "" FORCE)
set(GGML_BACKEND_DL ON CACHE BOOL "" FORCE)
set(GGML_CPU_ALL_VARIANTS ON CACHE BOOL "" FORCE)
find_package(Vulkan QUIET COMPONENTS glslc)
# Vulkan's nested shader build adds ~200 characters of path; Windows stops at 260.
string(LENGTH "${CMAKE_BINARY_DIR}" build_path_length)
if(Vulkan_FOUND AND Vulkan_GLSLC_EXECUTABLE AND build_path_length GREATER 60)
  message(WARNING "GPU: the build folder path is too long for the Vulkan shaders (${build_path_length} > 60 characters). Move the project to a shorter path to get GPU support; building CPU only.")
elseif(Vulkan_FOUND AND Vulkan_GLSLC_EXECUTABLE)
  set(GGML_VULKAN ON CACHE BOOL "" FORCE)
  message(STATUS "GPU: Vulkan SDK found, building the GPU backend")
else()
  message(STATUS "GPU: Vulkan SDK not found, building without the GPU backend")
endif()
# Short name for the fetched sources/build (see the path-length note above).
set(FETCHCONTENT_BASE_DIR "${CMAKE_BINARY_DIR}/d" CACHE PATH "" FORCE)
# Everything (exe and DLLs) lands in build/Release.
set(CMAKE_RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}")

# Local Whisper. Pinned so builds are reproducible.
include(FetchContent)
set(WHISPER_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_TESTS OFF CACHE BOOL "" FORCE)
set(WHISPER_BUILD_SERVER OFF CACHE BOOL "" FORCE)
FetchContent_Declare(whisper
  GIT_REPOSITORY https://github.com/ggml-org/whisper.cpp.git
  GIT_TAG v1.9.6
  GIT_SHALLOW TRUE)
FetchContent_MakeAvailable(whisper)

# Components, lowest layer first: core <- audio, speech, input, voice <- app.
set(CF_SRC_DIR "${CMAKE_CURRENT_SOURCE_DIR}/src")
list(APPEND CMAKE_MODULE_PATH "${CMAKE_CURRENT_SOURCE_DIR}/cmake")
include(component)
foreach(component core audio speech input voice app)
  add_subdirectory(src/${component})
endforeach()

add_executable(claudefriend-dictation src/main.cpp)
target_link_libraries(claudefriend-dictation PRIVATE cf_app)
