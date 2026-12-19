#include "speech/wav.hpp"

#include <cstdint>
#include <cstring>
#include <fstream>

bool load_wav(const std::string& path, std::vector<float>& samples, std::string& error) {
    std::ifstream file(path, std::ios::binary);
    char tag[4];
    uint32_t size = 0;
    uint16_t channels = 0, bits = 0;
    uint32_t rate = 0;
    if (!file.read(tag, 4) || std::memcmp(tag, "RIFF", 4) != 0) return error = "Not a WAV file", false;
    file.ignore(8);  // file size + "WAVE"

    while (file.read(tag, 4) && file.read(reinterpret_cast<char*>(&size), 4)) {
        if (std::memcmp(tag, "fmt ", 4) == 0) {
            file.ignore(2);  // format tag
            file.read(reinterpret_cast<char*>(&channels), 2);
            file.read(reinterpret_cast<char*>(&rate), 4);
            file.ignore(6);  // byte rate + block align
            file.read(reinterpret_cast<char*>(&bits), 2);
            file.ignore(size - 16);
        } else if (std::memcmp(tag, "data", 4) == 0) {
            if (channels != 1 || rate != 16000 || bits != 16) return error = "Need 16 kHz mono 16-bit WAV", false;
            std::vector<short> pcm(size / 2);
            file.read(reinterpret_cast<char*>(pcm.data()), size);
            for (short s : pcm) samples.push_back(s / 32768.0f);
            return true;
        } else {
            file.ignore(size);
        }
    }
    return error = "No audio data in WAV", false;
}