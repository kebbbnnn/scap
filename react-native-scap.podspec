require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "react-native-scap"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["repository"]["url"]
  s.license      = package["license"]
  s.authors      = package["author"]

  s.platforms    = { :osx => "10.15" }
  s.source       = { :git => "https://github.com/capsoftware/scap.git", :tag => "#{s.version}" }

  s.source_files = "macos/**/*.{h,m,mm}"
  s.public_header_files = "macos/**/*.h"
  
  # Include the Rust static library
  s.vendored_libraries = "bridge/target/release/libscap_bridge.a"
  s.preserve_paths = "bridge/**/*"
  
  # Link against required system frameworks
  s.frameworks = "ScreenCaptureKit", "CoreMedia", "CoreVideo"
  s.libraries = "c++"
  
  # Build settings
  s.pod_target_xcconfig = {
    "HEADER_SEARCH_PATHS" => "$(PODS_TARGET_SRCROOT)/bridge/include",
    "OTHER_LDFLAGS" => "-lscap_bridge"
  }

  s.dependency "React-Core"
  
  # Run Rust build before pod install
  s.prepare_command = <<-CMD
    cd bridge && cargo build --release
  CMD
end
