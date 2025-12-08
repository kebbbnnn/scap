#import "RNScap.h"
#import "scap_bridge.h"
#import <React/RCTLog.h>

@implementation RNScap {
  void *_capturer;
  BOOL _hasListeners;
}

RCT_EXPORT_MODULE(Scap);

- (NSArray<NSString *> *)supportedEvents {
  return @[ @"onFrame" ];
}

- (void)startObserving {
  _hasListeners = YES;
}

- (void)stopObserving {
  _hasListeners = NO;
}

+ (BOOL)requiresMainQueueSetup {
  return NO;
}

#pragma mark - Platform Support

RCT_EXPORT_METHOD(isSupported : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  BOOL supported = scap_is_supported();
  resolve(@(supported));
}

RCT_EXPORT_METHOD(hasPermission : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  BOOL hasPermission = scap_has_permission();
  resolve(@(hasPermission));
}

RCT_EXPORT_METHOD(requestPermission : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  BOOL granted = scap_request_permission();
  resolve(@(granted));
}

#pragma mark - Target Enumeration

RCT_EXPORT_METHOD(getAllTargets : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  char *json = scap_get_all_targets();
  if (json) {
    NSString *jsonString = [NSString stringWithUTF8String:json];
    scap_free_string(json);

    NSData *data = [jsonString dataUsingEncoding:NSUTF8StringEncoding];
    NSError *error;
    id result = [NSJSONSerialization JSONObjectWithData:data
                                                options:0
                                                  error:&error];

    if (error) {
      reject(@"parse_error", @"Failed to parse targets JSON", error);
    } else {
      resolve(result);
    }
  } else {
    resolve(@[]);
  }
}

#pragma mark - Capture Control

static void frameCallback(void *context, uint32_t width, uint32_t height) {
  RNScap *module = (__bridge RNScap *)context;
  if (module->_hasListeners) {
    [module sendEventWithName:@"onFrame"
                         body:@{
                           @"width" : @(width),
                           @"height" : @(height)
                         }];
  }
}

RCT_EXPORT_METHOD(createCapturer : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  RCTLogInfo(@"[RNScap] createCapturer called");
  if (_capturer) {
    scap_free_capturer(_capturer);
  }

  _capturer = scap_create_capturer();
  if (_capturer) {
    RCTLogInfo(@"[RNScap] createCapturer success");
    resolve(@(YES));
  } else {
    RCTLogInfo(@"[RNScap] createCapturer failed");
    reject(@"create_error", @"Failed to create capturer. Check permissions.",
           nil);
  }
}

RCT_EXPORT_METHOD(startCapture : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  RCTLogInfo(@"[RNScap] startCapture called");
  if (!_capturer) {
    RCTLogInfo(@"[RNScap] startCapture: No capturer");
    reject(@"no_capturer", @"Capturer not created. Call createCapturer first.",
           nil);
    return;
  }

  scap_start_capture(_capturer, (__bridge void *)self, frameCallback);
  RCTLogInfo(@"[RNScap] startCapture success");
  resolve(@(YES));
}

RCT_EXPORT_METHOD(stopCapture : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  RCTLogInfo(@"[RNScap] stopCapture called");
  if (!_capturer) {
    RCTLogInfo(@"[RNScap] stopCapture: No capturer");
    reject(@"no_capturer", @"Capturer not created.", nil);
    return;
  }

  scap_stop_capture(_capturer);
  RCTLogInfo(@"[RNScap] stopCapture finished");
  resolve(@(YES));
}

RCT_EXPORT_METHOD(destroyCapturer : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  if (_capturer) {
    scap_stop_capture(_capturer);
    scap_free_capturer(_capturer);
    _capturer = NULL;
  }
  resolve(@(YES));
}

#pragma mark - Frame Storage and Saving

RCT_EXPORT_METHOD(getFrameCount : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  if (!_capturer) {
    resolve(@(0));
    return;
  }

  unsigned int count = scap_get_frame_count(_capturer);
  resolve(@(count));
}

RCT_EXPORT_METHOD(saveRecording : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  if (!_capturer) {
    reject(@"no_capturer", @"Capturer not created.", nil);
    return;
  }

  unsigned int frameCount = scap_get_frame_count(_capturer);
  if (frameCount == 0) {
    reject(@"no_frames", @"No frames to save.", nil);
    return;
  }

  // Must run on main thread for NSSavePanel
  dispatch_async(dispatch_get_main_queue(), ^{
    NSSavePanel *savePanel = [NSSavePanel savePanel];
    savePanel.title = @"Save Captured Frames";
    savePanel.message = [NSString
        stringWithFormat:@"Choose a location to save %u frames as PNG images.",
                         frameCount];
    savePanel.nameFieldStringValue = @"capture";
    savePanel.canCreateDirectories = YES;

    // We're saving to a directory, not a single file
    // Use the name field as directory name

    [savePanel beginWithCompletionHandler:^(NSModalResponse result) {
      if (result == NSModalResponseOK) {
        NSURL *selectedURL = savePanel.URL;
        NSString *dirPath = [selectedURL path];

        // Create directory
        NSError *error;
        [[NSFileManager defaultManager] createDirectoryAtPath:dirPath
                                  withIntermediateDirectories:YES
                                                   attributes:nil
                                                        error:&error];
        if (error) {
          reject(@"dir_error", @"Failed to create directory.", error);
          return;
        }

        // Save frames
        int savedCount =
            scap_save_frames(self->_capturer, [dirPath UTF8String]);

        if (savedCount >= 0) {
          resolve(@{@"path" : dirPath, @"frameCount" : @(savedCount)});
        } else {
          reject(@"save_error", @"Failed to save frames.", nil);
        }
      } else {
        reject(@"cancelled", @"User cancelled save dialog.", nil);
      }
    }];
  });
}

RCT_EXPORT_METHOD(selectFolder : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  // Must run on main thread for NSOpenPanel
  dispatch_async(dispatch_get_main_queue(), ^{
    NSOpenPanel *openPanel = [NSOpenPanel openPanel];
    openPanel.title = @"Select Folder for Screenshots";
    openPanel.message =
        @"Screenshots will be saved to this folder automatically.";
    openPanel.canChooseFiles = NO;
    openPanel.canChooseDirectories = YES;
    openPanel.canCreateDirectories = YES;
    openPanel.allowsMultipleSelection = NO;

    [openPanel beginWithCompletionHandler:^(NSModalResponse result) {
      if (result == NSModalResponseOK) {
        NSURL *selectedURL = openPanel.URL;
        NSString *dirPath = [selectedURL path];
        resolve(dirPath);
      } else {
        reject(@"cancelled", @"User cancelled folder selection.", nil);
      }
    }];
  });
}

RCT_EXPORT_METHOD(saveFramesToPath : (NSString *)dirPath resolver : (
    RCTPromiseResolveBlock)resolve rejecter : (RCTPromiseRejectBlock)reject) {
  if (!_capturer) {
    reject(@"no_capturer", @"Capturer not created.", nil);
    return;
  }

  unsigned int frameCount = scap_get_frame_count(_capturer);
  if (frameCount == 0) {
    reject(@"no_frames", @"No frames to save.", nil);
    return;
  }

  // Create directory if needed
  NSError *error;
  [[NSFileManager defaultManager] createDirectoryAtPath:dirPath
                            withIntermediateDirectories:YES
                                             attributes:nil
                                                  error:&error];
  if (error) {
    reject(@"dir_error", @"Failed to create directory.", error);
    return;
  }

  // Save frames
  int savedCount = scap_save_frames(_capturer, [dirPath UTF8String]);

  if (savedCount >= 0) {
    resolve(@{@"path" : dirPath, @"frameCount" : @(savedCount)});
  } else {
    reject(@"save_error", @"Failed to save frames.", nil);
  }
}

RCT_EXPORT_METHOD(clearFrames : (RCTPromiseResolveBlock)
                      resolve rejecter : (RCTPromiseRejectBlock)reject) {
  if (_capturer) {
    scap_clear_frames(_capturer);
  }
  resolve(@(YES));
}

- (void)dealloc {
  if (_capturer) {
    scap_stop_capture(_capturer);
    scap_free_capturer(_capturer);
    _capturer = NULL;
  }
}

@end
