cf_component(app SOURCES 
  engine/loop.cpp engine/settings.cpp engine/hotkey.cpp engine/tick.cpp engine/mic.cpp engine/session.cpp
  engine/output.cpp engine/wake.cpp engine/wake_check.cpp engine/match.cpp
  auto_stop.cpp auto_stop_check.cpp long_take.cpp long_check.cpp cli.cpp dev_checks.cpp selftest.cpp selftest_input.cpp
   LINKS cf_core cf_audio cf_speech cf_input cf_voice)
