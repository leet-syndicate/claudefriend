#include "audio/endpoint.hpp"

#include <initguid.h>
#include <propsys.h>
#include <propkeydef.h>
#include <functiondiscoverykeys_devpkey.h>

#include "core/text.hpp"

using Microsoft::WRL::ComPtr;

// The MME name is cut at 31 characters, so it only has to be a prefix of the endpoint's name.
ComPtr<IMMDevice> find_endpoint(const std::string& name) {
    ComPtr<IMMDeviceEnumerator> enumerator;
    if (FAILED(CoCreateInstance(__uuidof(MMDeviceEnumerator), nullptr, CLSCTX_ALL, IID_PPV_ARGS(&enumerator)))) return {};
    ComPtr<IMMDevice> device;
    if (name.empty()) {
        enumerator->GetDefaultAudioEndpoint(eCapture, eConsole, &device);
        return device;
    }
    ComPtr<IMMDeviceCollection> all;
    UINT n = 0;
    if (FAILED(enumerator->EnumAudioEndpoints(eCapture, DEVICE_STATE_ACTIVE, &all)) || FAILED(all->GetCount(&n))) return {};
    for (UINT i = 0; i < n; ++i) {
        ComPtr<IMMDevice> candidate;
        ComPtr<IPropertyStore> props;
        PROPVARIANT friendly;
        PropVariantInit(&friendly);
        if (FAILED(all->Item(i, &candidate)) || FAILED(candidate->OpenPropertyStore(STGM_READ, &props))) continue;
        bool match = SUCCEEDED(props->GetValue(PKEY_Device_FriendlyName, &friendly)) && friendly.vt == VT_LPWSTR &&
                     to_utf8(friendly.pwszVal).compare(0, name.size(), name) == 0;
        PropVariantClear(&friendly);
        if (match) return candidate;
    }
    return {};
}
