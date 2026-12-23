#pragma once
#include <cmath>
#include <cstddef>

// A muted microphone sends zeros or next to nothing; a live one always carries some noise.
struct SilenceWatch {
    static constexpr size_t kSamples = 16000 / 2;  // 0.5 s at 16 kHz
    static constexpr float kFloor = 5e-5f;         // under 2 steps of 16-bit audio
    size_t run = 0;
    bool silent = false;

    // Feed newly captured audio; true when `silent` changed.
    bool feed(const float* from, const float* to) {
        for (const float* s = from; s != to; ++s) run = std::fabs(*s) < kFloor ? run + 1 : 0;
        return set(run >= kSamples);
    }

    // No audio arrives at all (device gone or it can't be opened).
    bool lost() { return set(true); }

private:
    bool set(bool now) {
        if (now == silent) return false;
        silent = now;
        return true;
    }
};
