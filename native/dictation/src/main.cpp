#include <fcntl.h>
#include <io.h>

#include <cstdio>

#include "app/cli.hpp"
#include "app/engine.hpp"
#include "speech/gpu.hpp"

int main(int argc, char** argv) {
    load_backends();
    // Binary mode: the protocol is UTF-8 with plain \n, untouched by the C runtime.
    _setmode(_fileno(stdin), _O_BINARY);
    _setmode(_fileno(stdout), _O_BINARY);

    if (auto exit_code = run_cli(argc, argv)) return *exit_code;
    return Engine().run();
}
