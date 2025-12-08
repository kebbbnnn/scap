#pragma once

#include "ReactPackageProvider.g.h"

namespace winrt::ReactNativeScap::implementation {

struct ReactPackageProvider : ReactPackageProviderT<ReactPackageProvider> {
  ReactPackageProvider() = default;
  void CreatePackage(winrt::Microsoft::ReactNative::IReactPackageBuilder const
                         &packageBuilder) noexcept;
};

} // namespace winrt::ReactNativeScap::implementation

namespace winrt::ReactNativeScap::factory_implementation {

struct ReactPackageProvider
    : ReactPackageProviderT<ReactPackageProvider,
                            implementation::ReactPackageProvider> {};

} // namespace winrt::ReactNativeScap::factory_implementation
