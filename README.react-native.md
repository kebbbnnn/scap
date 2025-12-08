# react-native-scap

React Native bindings for [scap](https://github.com/capsoftware/scap) - a high-performance cross-platform screen capture library written in Rust.

## Platforms

| Platform | Status |
|----------|--------|
| macOS    | ✅ Supported |
| Windows  | ✅ Supported |
| iOS      | ❌ Not Supported |
| Android  | ❌ Not Supported |

## Installation

```bash
npm install react-native-scap
# or
yarn add react-native-scap
```

### macOS Setup

1. **Build the Rust library:**
   ```bash
   cd node_modules/react-native-scap/rust
   cargo build --release
   ```

2. **Install pods:**
   ```bash
   cd macos && pod install
   ```

3. **Disable App Sandbox** in your entitlements:
   ```xml
   <key>com.apple.security.app-sandbox</key>
   <false/>
   ```

### Windows Setup

1. **Build the Rust library:**
   ```bash
   cd node_modules/react-native-scap/rust
   cargo build --release --target x86_64-pc-windows-msvc
   ```

2. **Add to your solution:**
   - Open your React Native Windows solution
   - Add the `ReactNativeScap.vcxproj` project
   - Add a reference from your app to ReactNativeScap

3. **Register the package** in your `App.cpp`:
   ```cpp
   #include <winrt/ReactNativeScap.h>
   
   // In PackageProviders()
   PackageProviders().Append(winrt::ReactNativeScap::ReactPackageProvider());
   ```

## Usage

```javascript
import Scap from 'react-native-scap';

// Check platform support
const supported = await Scap.isSupported();

// Check/request permission
if (!await Scap.hasPermission()) {
  await Scap.requestPermission();
}

// Get available targets
const targets = await Scap.getAllTargets();
console.log(targets);
// [
//   { Display: { id: 1, title: "Built-in Display" } },
//   { Window: { id: 1234, title: "Safari" } },
// ]

// Start capturing
await Scap.createCapturer();
await Scap.startCapture((frame) => {
  console.log(`Frame: ${frame.width}x${frame.height}`);
});

// Stop
await Scap.stopCapture();
await Scap.destroyCapturer();
```

## API

| Method | Description |
|--------|-------------|
| `isSupported()` | Check platform support |
| `hasPermission()` | Check screen recording permission |
| `requestPermission()` | Request permission |
| `getAllTargets()` | Get displays and windows |
| `createCapturer()` | Create capturer instance |
| `startCapture(callback?)` | Start capturing |
| `stopCapture()` | Stop capturing |
| `destroyCapturer()` | Free resources |

## Types

```typescript
interface CaptureTarget {
  Display?: { id: number; title: string };
  Window?: { id: number; title: string };
}

interface FrameInfo {
  width: number;
  height: number;
}
```

## Requirements

- **macOS**: 10.15+ (Catalina)
- **Windows**: 10 1903+
- **Rust**: 1.70+
- **React Native**: 0.70+

## License

MIT
