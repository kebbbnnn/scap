#pragma once

#include "NativeModules.h"
#include "winrt/Microsoft.ReactNative.h"

namespace winrt::ReactNativeScap::implementation {

REACT_MODULE(RNScap, L"Scap")
struct RNScap {
  REACT_INIT(Initialize)
  void Initialize(
      winrt::Microsoft::ReactNative::ReactContext const &reactContext) noexcept;

  // Platform support
  REACT_METHOD(isSupported)
  void isSupported(
      winrt::Microsoft::ReactNative::ReactPromise<bool> promise) noexcept;

  REACT_METHOD(hasPermission)
  void hasPermission(
      winrt::Microsoft::ReactNative::ReactPromise<bool> promise) noexcept;

  REACT_METHOD(requestPermission)
  void requestPermission(
      winrt::Microsoft::ReactNative::ReactPromise<bool> promise) noexcept;

  // Target enumeration
  REACT_METHOD(getAllTargets)
  void getAllTargets(winrt::Microsoft::ReactNative::ReactPromise<
                     winrt::Microsoft::ReactNative::JSValueArray>
                         promise) noexcept;

  // Capturer management
  REACT_METHOD(createCapturer)
  void createCapturer(
      winrt::Microsoft::ReactNative::ReactPromise<bool> promise) noexcept;

  REACT_METHOD(startCapture)
  void startCapture(
      winrt::Microsoft::ReactNative::ReactPromise<bool> promise) noexcept;

  REACT_METHOD(stopCapture)
  void stopCapture(
      winrt::Microsoft::ReactNative::ReactPromise<bool> promise) noexcept;

  REACT_METHOD(destroyCapturer)
  void destroyCapturer(
      winrt::Microsoft::ReactNative::ReactPromise<bool> promise) noexcept;

private:
  winrt::Microsoft::ReactNative::ReactContext m_reactContext{nullptr};
  void *m_capturer = nullptr;
};

} // namespace winrt::ReactNativeScap::implementation
