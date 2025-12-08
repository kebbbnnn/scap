#include "RNScap.h"
#include "pch.h"
#include "scap_bridge.h"
#include <nlohmann/json.hpp>

namespace winrt::ReactNativeScap::implementation {

using namespace winrt::Microsoft::ReactNative;

void RNScap::Initialize(ReactContext const &reactContext) noexcept {
  m_reactContext = reactContext;
}

void RNScap::isSupported(ReactPromise<bool> promise) noexcept {
  bool supported = scap_is_supported();
  promise.Resolve(supported);
}

void RNScap::hasPermission(ReactPromise<bool> promise) noexcept {
  bool has = scap_has_permission();
  promise.Resolve(has);
}

void RNScap::requestPermission(ReactPromise<bool> promise) noexcept {
  bool granted = scap_request_permission();
  promise.Resolve(granted);
}

void RNScap::getAllTargets(ReactPromise<JSValueArray> promise) noexcept {
  char *json = scap_get_all_targets();
  if (json) {
    try {
      auto parsed = nlohmann::json::parse(json);
      JSValueArray result;

      for (const auto &target : parsed) {
        JSValueObject obj;
        if (target.contains("Display")) {
          JSValueObject display;
          display["id"] = target["Display"]["id"].get<int>();
          display["title"] = target["Display"]["title"].get<std::string>();
          obj["Display"] = std::move(display);
        } else if (target.contains("Window")) {
          JSValueObject window;
          window["id"] = target["Window"]["id"].get<int>();
          window["title"] = target["Window"]["title"].get<std::string>();
          obj["Window"] = std::move(window);
        }
        result.push_back(std::move(obj));
      }

      scap_free_string(json);
      promise.Resolve(std::move(result));
    } catch (...) {
      scap_free_string(json);
      promise.Resolve(JSValueArray{});
    }
  } else {
    promise.Resolve(JSValueArray{});
  }
}

static void frameCallback(void *context, uint32_t width, uint32_t height) {
  auto self = reinterpret_cast<RNScap *>(context);
  if (self && self->m_reactContext) {
    self->m_reactContext.EmitJSEvent(
        L"RCTDeviceEventEmitter", L"onFrame",
        JSValueObject{{"width", width}, {"height", height}});
  }
}

void RNScap::createCapturer(ReactPromise<bool> promise) noexcept {
  if (m_capturer) {
    scap_free_capturer(m_capturer);
  }

  m_capturer = scap_create_capturer();
  if (m_capturer) {
    promise.Resolve(true);
  } else {
    promise.Reject(ReactError{L"create_error", L"Failed to create capturer"});
  }
}

void RNScap::startCapture(ReactPromise<bool> promise) noexcept {
  if (!m_capturer) {
    promise.Reject(ReactError{L"no_capturer", L"Capturer not created"});
    return;
  }

  scap_start_capture(m_capturer, this, frameCallback);
  promise.Resolve(true);
}

void RNScap::stopCapture(ReactPromise<bool> promise) noexcept {
  if (!m_capturer) {
    promise.Reject(ReactError{L"no_capturer", L"Capturer not created"});
    return;
  }

  scap_stop_capture(m_capturer);
  promise.Resolve(true);
}

void RNScap::destroyCapturer(ReactPromise<bool> promise) noexcept {
  if (m_capturer) {
    scap_stop_capture(m_capturer);
    scap_free_capturer(m_capturer);
    m_capturer = nullptr;
  }
  promise.Resolve(true);
}

} // namespace winrt::ReactNativeScap::implementation
