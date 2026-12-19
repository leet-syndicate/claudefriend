#pragma once
#include <string>
#include <vector>

struct Device {
    unsigned id;
    std::string name;  // UTF-8
};

std::vector<Device> input_devices();

// Device id for a saved name; the system default (WAVE_MAPPER) if empty or not plugged in.
unsigned find_device(const std::string& name);