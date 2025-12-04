/**
 * Represents a capture target (display or window)
 */
export interface CaptureTarget {
    Display?: {
        id: number;
        title: string;
    };
    Window?: {
        id: number;
        title: string;
    };
}

/**
 * Frame information passed to the capture callback
 */
export interface FrameInfo {
    width: number;
    height: number;
}

/**
 * Callback function for frame events
 */
export type FrameCallback = (frame: FrameInfo) => void;

/**
 * Check if the current platform supports screen capture
 */
export function isSupported(): Promise<boolean>;

/**
 * Check if the app has screen recording permission
 */
export function hasPermission(): Promise<boolean>;

/**
 * Request screen recording permission
 * On macOS, this will open System Preferences if permission is not granted
 */
export function requestPermission(): Promise<boolean>;

/**
 * Get all available capture targets (displays and windows)
 */
export function getAllTargets(): Promise<CaptureTarget[]>;

/**
 * Create a new capturer instance
 * Must be called before startCapture
 */
export function createCapturer(): Promise<boolean>;

/**
 * Start capturing frames
 * @param onFrame - Optional callback called for each captured frame
 */
export function startCapture(onFrame?: FrameCallback): Promise<boolean>;

/**
 * Stop capturing frames
 */
export function stopCapture(): Promise<boolean>;

/**
 * Destroy the capturer and free resources
 */
export function destroyCapturer(): Promise<boolean>;

/**
 * Get the number of stored frames
 */
export function getFrameCount(): Promise<number>;

/**
 * Result from saveRecording
 */
export interface SaveRecordingResult {
    path: string;
    frameCount: number;
}

/**
 * Save all captured frames to a folder
 * Opens a save dialog for the user to select a location
 */
export function saveRecording(): Promise<SaveRecordingResult>;

/**
 * Clear all stored frames to free memory
 */
export function clearFrames(): Promise<boolean>;

/**
 * Open a folder picker dialog
 * @returns The selected folder path
 */
export function selectFolder(): Promise<string>;

/**
 * Save frames to a specific path (without showing save dialog)
 * @param dirPath - Directory path to save frames
 */
export function saveFramesToPath(dirPath: string): Promise<SaveRecordingResult>;

declare const Scap: {
    isSupported: typeof isSupported;
    hasPermission: typeof hasPermission;
    requestPermission: typeof requestPermission;
    getAllTargets: typeof getAllTargets;
    createCapturer: typeof createCapturer;
    startCapture: typeof startCapture;
    stopCapture: typeof stopCapture;
    destroyCapturer: typeof destroyCapturer;
    getFrameCount: typeof getFrameCount;
    saveRecording: typeof saveRecording;
    clearFrames: typeof clearFrames;
    selectFolder: typeof selectFolder;
    saveFramesToPath: typeof saveFramesToPath;
};

export default Scap;
