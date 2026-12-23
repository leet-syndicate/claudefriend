#include "speech/gpu.hpp"

#include <windows.h>

#include <cstdlib>

#include "ggml-backend.h"

void load_backends() {
    // The protocol owns stdout; ggml's device chatter has no place there.
    ggml_log_set([](ggml_log_level, const char*, void*) {}, nullptr);
    // shortcut: cooperative-matrix kernels make Whisper return empty text on an AMD RX 9070 XT
    // (checked on ggml 1.9.6); off everywhere until a newer ggml/driver is verified.
    if (!GetEnvironmentVariableA("GGML_VK_DISABLE_COOPMAT", nullptr, 0)) _putenv_s("GGML_VK_DISABLE_COOPMAT", "1");
    ggml_backend_load_all();
}

std::optional<GpuInfo> best_gpu() {
    std::optional<GpuInfo> best;
    size_t best_memory = 0;
    int gpu_index = 0;
    for (size_t i = 0; i < ggml_backend_dev_count(); ++i) {
        ggml_backend_dev_t device = ggml_backend_dev_get(i);
        if (ggml_backend_dev_type(device) != GGML_BACKEND_DEVICE_TYPE_GPU) continue;
        size_t free_memory = 0, total_memory = 0;
        ggml_backend_dev_memory(device, &free_memory, &total_memory);
        if (!best || total_memory > best_memory) {
            best = GpuInfo{gpu_index, ggml_backend_dev_description(device), total_memory / (1024 * 1024)};
            best_memory = total_memory;
        }
        ++gpu_index;
    }
    return best;
}