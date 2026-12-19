#include "audio/devices.hpp"

#include <windows.h>

#include <mmsystem.h>

#include "core/text.hpp"

std::vector<Device> input_devices() {
    std::vector<Device> devices;
    for (UINT i = 0; i < waveInGetNumDevs(); ++i) {
        WAVEINCAPSW caps{};
        if (waveInGetDevCapsW(i, &caps, sizeof(caps)) == MMSYSERR_NOERROR) {
            // shortcut: MME truncates names to 31 characters; switch to WASAPI for full names.
            devices.push_back({i, to_utf8(caps.szPname)});
        }
    }
    return devices;
}

unsigned find_device(const std::string& name) {
    if (!name.empty()) {
        for (const Device& d : input_devices()) {
            if (d.name == name) return d.id;
        }
    }
    return WAVE_MAPPER;
}