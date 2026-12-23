#pragma once
#include <optional>
#include <string>

struct GpuInfo {
    int index;         // among GPU devices, which is what whisper's gpu_device expects
    std::string name;
    size_t memory_mb;  // dedicated graphics memory; integrated GPUs are not listed
};

// Loads the compute backend DLLs next to the exe. Call once at startup, before any model use.
void load_backends();

// The GPU with the most memory (so a discrete card wins over an integrated one),
// or nothing when this build has no GPU backend.
std::optional<GpuInfo> best_gpu();