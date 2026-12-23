#pragma once
#include <mmdeviceapi.h>
#include <wrl/client.h>

#include <string>

// The capture device whose name starts with `name`; "" = the default one. Null if not found.
Microsoft::WRL::ComPtr<IMMDevice> find_endpoint(const std::string& name);
