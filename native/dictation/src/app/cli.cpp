#include "app/cli.hpp"

#include <cstring>
#include <iostream>

#include "app/dev_checks.hpp"
#include "app/selftest.hpp"
#include "audio/devices.hpp"
#include "core/protocol.hpp"
#include "core/system.hpp"
#include "speech/gpu.hpp"

namespace {

bool is(int argc, char** argv, const char* flag, int min_args = 0) {
    return argc > 1 && argc > min_args && std::strcmp(argv[1], flag) == 0;
}

}  // namespace

std::optional<int> run_cli(int argc, char** argv) {
    if (is(argc, argv, "--selftest")) return run_selftest();
    if (is(argc, argv, "--capabilities")) {
        if (auto gpu = best_gpu()) {
            proto::send("gpu\t" + gpu->name);
            proto::send("vram\t" + std::to_string(gpu->memory_mb));
        }
        proto::send("ram\t" + std::to_string(sys::total_memory_mb()));
        return 0;
    }
    if (is(argc, argv, "--list-devices")) {
        for (const Device& device : input_devices()) proto::send("device\t" + device.name);
        return 0;
    }
    if (is(argc, argv, "--simulate-long", 3)) return simulate_long(argc, argv);
    if (is(argc, argv, "--simulate-auto-stop", 3)) return simulate_auto_stop(argv);
    if (is(argc, argv, "--transcribe", 3)) return transcribe_file(argc, argv);
    return std::nullopt;
}
