//! C FFI bindings for the scap screen capture library
//! 
//! This module provides C-compatible functions that can be called from
//! Objective-C (macOS) or C++ (Windows) native modules in React Native.

use std::ffi::{CStr, CString};
use std::os::raw::{c_char, c_void};
use std::sync::{Arc, Mutex, atomic::{AtomicBool, Ordering}};
use std::thread::{self, JoinHandle};
use std::time::Duration;
use std::path::Path;

use scap::Target;
use scap::capturer::{Capturer, Options};
use scap::frame::BGRAFrame;
use serde::Serialize;
use image::{ImageBuffer, Rgba};

// Maximum number of frames to store (to prevent memory overflow)
// At 720p (1280x720x4 = 3.5MB per frame), 300 frames = ~1GB
const MAX_FRAMES: usize = 300;

// ============================================================================
// Serializable types for JSON export
// ============================================================================

#[derive(Serialize)]
struct SerializableWindow {
    id: u32,
    title: String,
}

#[derive(Serialize)]
struct SerializableDisplay {
    id: u32,
    title: String,
}

#[derive(Serialize)]
enum SerializableTarget {
    Window(SerializableWindow),
    Display(SerializableDisplay),
}

impl From<Target> for SerializableTarget {
    fn from(t: Target) -> Self {
        match t {
            Target::Window(w) => SerializableTarget::Window(SerializableWindow {
                id: w.id,
                title: w.title,
            }),
            Target::Display(d) => SerializableTarget::Display(SerializableDisplay {
                id: d.id,
                title: d.title,
            }),
        }
    }
}

// ============================================================================
// Platform support and permissions
// ============================================================================

/// Check if the current platform supports screen capture
#[no_mangle]
pub extern "C" fn scap_is_supported() -> bool {
    scap::is_supported()
}

/// Check if the app has screen recording permission
#[no_mangle]
pub extern "C" fn scap_has_permission() -> bool {
    scap::has_permission()
}

/// Request screen recording permission
/// Returns true if permission was granted
#[no_mangle]
pub extern "C" fn scap_request_permission() -> bool {
    scap::request_permission()
}

// ============================================================================
// Target enumeration
// ============================================================================

/// Get all available capture targets (displays and windows) as JSON
/// Returns a JSON string that must be freed with scap_free_string
#[no_mangle]
pub extern "C" fn scap_get_all_targets() -> *mut c_char {
    let targets = scap::get_all_targets();
    let serializable_targets: Vec<SerializableTarget> = 
        targets.into_iter().map(|t| t.into()).collect();
    let json = serde_json::to_string(&serializable_targets).unwrap_or_default();
    CString::new(json).unwrap().into_raw()
}

/// Free a string returned by scap functions
#[no_mangle]
pub extern "C" fn scap_free_string(s: *mut c_char) {
    if s.is_null() { return; }
    unsafe {
        let _ = CString::from_raw(s);
    }
}

// ============================================================================
// Capturer management
// ============================================================================

/// Wrapper to make Capturer Send + Sync for use across threads
struct CapturerWrapper(Capturer);
unsafe impl Send for CapturerWrapper {}
unsafe impl Sync for CapturerWrapper {}

/// Stored frame data for later saving
#[derive(Clone)]
struct StoredFrame {
    width: u32,
    height: u32,
    data: Vec<u8>,
}

/// Internal state for a capturer instance
struct SafeCapturer {
    capturer: Arc<Mutex<CapturerWrapper>>,
    running: Arc<AtomicBool>,
    thread_handle: Option<JoinHandle<()>>,
    frames: Arc<Mutex<Vec<StoredFrame>>>,
}

/// Create a new capturer with default options
/// Returns a handle that must be freed with scap_free_capturer
#[no_mangle]
pub extern "C" fn scap_create_capturer() -> *mut c_void {
    let options = Options {
        fps: 60,
        show_cursor: true,
        show_highlight: true,
        output_type: scap::frame::FrameType::BGRAFrame,
        output_resolution: scap::capturer::Resolution::_720p,
        ..Default::default()
    };
    
    match Capturer::build(options) {
        Ok(capturer) => {
            let safe = SafeCapturer {
                capturer: Arc::new(Mutex::new(CapturerWrapper(capturer))),
                running: Arc::new(AtomicBool::new(false)),
                thread_handle: None,
                frames: Arc::new(Mutex::new(Vec::new())),
            };
            Box::into_raw(Box::new(safe)) as *mut c_void
        },
        Err(_) => std::ptr::null_mut(),
    }
}

/// Callback type for frame notifications
/// Parameters: context, width, height
pub type CaptureCallback = extern "C" fn(*mut c_void, u32, u32);

/// Start capturing frames
/// The callback will be called for each captured frame with the frame dimensions
#[no_mangle]
pub extern "C" fn scap_start_capture(
    ptr: *mut c_void, 
    context: *mut c_void, 
    callback: CaptureCallback
) {
    if ptr.is_null() { return; }
    
    unsafe {
        let safe = &mut *(ptr as *mut SafeCapturer);
        if safe.running.load(Ordering::SeqCst) {
            return;
        }
        
        // Clear any previous frames
        {
            let mut frames = safe.frames.lock().unwrap();
            frames.clear();
        }
        
        // Start the capturer
        {
            let mut lock = safe.capturer.lock().unwrap();
            lock.0.start_capture();
        }
        
        safe.running.store(true, Ordering::SeqCst);
        let running = safe.running.clone();
        let capturer = safe.capturer.clone();
        let frames = safe.frames.clone();
        
        // Convert context pointer to usize for thread safety
        let context_addr = context as usize;
        
        // Spawn a thread to poll for frames
        safe.thread_handle = Some(thread::spawn(move || {
            println!("Rust: capture thread started");
            while running.load(Ordering::SeqCst) {
                let frame_opt = {
                    let lock = capturer.lock().unwrap();
                    lock.0.try_get_next_frame()
                };
                
                match frame_opt {
                    Ok(Some(frame)) => {
                        if let scap::frame::Frame::Video(v) = frame {
                            if let scap::frame::VideoFrame::BGRA(f) = v {
                                let width = f.width as u32;
                                let height = f.height as u32;
                                
                                // Store the frame (if under limit)
                                {
                                    let mut frame_vec = frames.lock().unwrap();
                                    if frame_vec.len() < MAX_FRAMES {
                                        frame_vec.push(StoredFrame {
                                            width,
                                            height,
                                            data: f.data.clone(),
                                        });
                                    }
                                }
                                
                                // Notify callback
                                callback(
                                    context_addr as *mut c_void, 
                                    width, 
                                    height
                                );
                            }
                        }
                    },
                    Ok(None) => {
                        thread::sleep(Duration::from_millis(10));
                    },
                    Err(_) => {
                        break;
                    }
                }
            }
            println!("Rust: capture thread exiting");
        }));
    }
}

/// Stop capturing frames
#[no_mangle]
pub extern "C" fn scap_stop_capture(ptr: *mut c_void) {
    if ptr.is_null() { return; }
    
    unsafe {
        let safe = &mut *(ptr as *mut SafeCapturer);
        
        if !safe.running.load(Ordering::SeqCst) {
            return;
        }
        
        // Signal the thread to stop
        safe.running.store(false, Ordering::SeqCst);
        
        // Detach the thread (don't wait for it to finish)
        safe.thread_handle.take();
        
        // Stop the capturer in a separate thread to avoid blocking
        let capturer = safe.capturer.clone();
        thread::spawn(move || {
            let mut lock = capturer.lock().unwrap();
            lock.0.stop_capture();
        });
    }
}

/// Get the number of stored frames
#[no_mangle]
pub extern "C" fn scap_get_frame_count(ptr: *mut c_void) -> u32 {
    if ptr.is_null() { return 0; }
    
    unsafe {
        let safe = &*(ptr as *mut SafeCapturer);
        let frames = safe.frames.lock().unwrap();
        frames.len() as u32
    }
}

/// Save stored frames as PNG images to the specified directory
/// Returns the number of frames saved, or -1 on error
#[no_mangle]
pub extern "C" fn scap_save_frames(ptr: *mut c_void, dir_path: *const c_char) -> i32 {
    if ptr.is_null() || dir_path.is_null() { 
        return -1; 
    }
    
    unsafe {
        let safe = &*(ptr as *mut SafeCapturer);
        let path_str = match CStr::from_ptr(dir_path).to_str() {
            Ok(s) => s,
            Err(_) => return -1,
        };
        
        let dir = Path::new(path_str);
        
        // Create directory if it doesn't exist
        if !dir.exists() {
            if std::fs::create_dir_all(dir).is_err() {
                return -1;
            }
        }
        
        let frames = safe.frames.lock().unwrap();
        let mut saved_count = 0;
        
        for (i, frame) in frames.iter().enumerate() {
            // Convert BGRA to RGBA
            let mut rgba_data = frame.data.clone();
            for chunk in rgba_data.chunks_mut(4) {
                chunk.swap(0, 2); // Swap B and R
            }
            
            // Create image buffer
            if let Some(img) = ImageBuffer::<Rgba<u8>, _>::from_raw(
                frame.width,
                frame.height,
                rgba_data,
            ) {
                let file_path = dir.join(format!("frame_{:05}.png", i));
                if img.save(&file_path).is_ok() {
                    saved_count += 1;
                }
            }
        }
        
        saved_count
    }
}

/// Clear stored frames to free memory
#[no_mangle]
pub extern "C" fn scap_clear_frames(ptr: *mut c_void) {
    if ptr.is_null() { return; }
    
    unsafe {
        let safe = &*(ptr as *mut SafeCapturer);
        let mut frames = safe.frames.lock().unwrap();
        frames.clear();
    }
}

/// Free a capturer instance
#[no_mangle]
pub extern "C" fn scap_free_capturer(ptr: *mut c_void) {
    if ptr.is_null() { return; }
    unsafe {
        let _ = Box::from_raw(ptr as *mut SafeCapturer);
    }
}
