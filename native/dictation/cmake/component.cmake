# One static library per component folder under src/. Includes use the component path
# ("audio/recorder.hpp"), and a component only sees the components it links.
function(cf_component name)
  cmake_parse_arguments(PARSE_ARGV 1 C "" "" "SOURCES;LINKS")
  add_library(cf_${name} STATIC ${C_SOURCES})
  target_include_directories(cf_${name} PUBLIC ${CF_SRC_DIR})
  target_compile_features(cf_${name} PUBLIC cxx_std_20)
  target_compile_definitions(cf_${name} PUBLIC WIN32_LEAN_AND_MEAN NOMINMAX UNICODE _UNICODE)
  target_compile_options(cf_${name} PRIVATE /W4 /utf-8)
  target_link_libraries(cf_${name} PUBLIC ${C_LINKS})
endfunction()
