#include "ReactPackageProvider.h"
#include "RNScap.h"
#include "ReactPackageProvider.g.cpp"
#include "pch.h"

using namespace winrt::Microsoft::ReactNative;

namespace winrt::ReactNativeScap::implementation {

void ReactPackageProvider::CreatePackage(
    IReactPackageBuilder const &packageBuilder) noexcept {
  AddAttributedModules(packageBuilder);
}

} // namespace winrt::ReactNativeScap::implementation
