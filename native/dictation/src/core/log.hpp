#pragma once
#include <string>

// Appends a timestamped line to %LOCALAPPDATA%\dev.claudefriend.app\engine.log (kept small).
// Diagnostics only: never put what the user said in here.
void log_line(const std::string& line);
