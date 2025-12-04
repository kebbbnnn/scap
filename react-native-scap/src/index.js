import { NativeModules, NativeEventEmitter } from 'react-native';

const { Scap } = NativeModules;

if (!Scap) {
    throw new Error(
        'react-native-scap: Native module not found. Make sure you have properly linked the library.'
    );
}

const eventEmitter = new NativeEventEmitter(Scap);

let frameSubscription = null;

/**
 * Check if the current platform supports screen capture
 * @returns {Promise<boolean>}
 */
export async function isSupported() {
    return Scap.isSupported();
}

/**
 * Check if the app has screen recording permission
 * @returns {Promise<boolean>}
 */
export async function hasPermission() {
    return Scap.hasPermission();
}

/**
 * Request screen recording permission
 * On macOS, this will open System Preferences if permission is not granted
 * @returns {Promise<boolean>}
 */
export async function requestPermission() {
    return Scap.requestPermission();
}

/**
 * Get all available capture targets (displays and windows)
 * @returns {Promise<Array<{Display?: {id: number, title: string}, Window?: {id: number, title: string}}>>}
 */
export async function getAllTargets() {
    return Scap.getAllTargets();
}

/**
 * Create a new capturer instance
 * Must be called before startCapture
 * @returns {Promise<boolean>}
 */
export async function createCapturer() {
    return Scap.createCapturer();
}

/**
 * Start capturing frames
 * @param {function({width: number, height: number}): void} [onFrame] - Optional callback called for each captured frame
 * @returns {Promise<boolean>}
 */
export async function startCapture(onFrame) {
    // Remove existing subscription if any
    if (frameSubscription) {
        frameSubscription.remove();
        frameSubscription = null;
    }

    // Set up new subscription if callback provided
    if (onFrame) {
        frameSubscription = eventEmitter.addListener('onFrame', onFrame);
    }

    return Scap.startCapture();
}

/**
 * Stop capturing frames
 * @returns {Promise<boolean>}
 */
export async function stopCapture() {
    if (frameSubscription) {
        frameSubscription.remove();
        frameSubscription = null;
    }
    return Scap.stopCapture();
}

/**
 * Destroy the capturer and free resources
 * @returns {Promise<boolean>}
 */
export async function destroyCapturer() {
    if (frameSubscription) {
        frameSubscription.remove();
        frameSubscription = null;
    }
    return Scap.destroyCapturer();
}

/**
 * Get the number of stored frames
 * @returns {Promise<number>}
 */
export async function getFrameCount() {
    return Scap.getFrameCount();
}

/**
 * Save all captured frames to a folder
 * Opens a save dialog for the user to select a location
 * @returns {Promise<{path: string, frameCount: number}>}
 */
export async function saveRecording() {
    return Scap.saveRecording();
}

/**
 * Clear all stored frames to free memory
 * @returns {Promise<boolean>}
 */
export async function clearFrames() {
    return Scap.clearFrames();
}

/**
 * Open a folder picker dialog
 * @returns {Promise<string>} The selected folder path
 */
export async function selectFolder() {
    return Scap.selectFolder();
}

/**
 * Save frames to a specific path (without showing save dialog)
 * @param {string} dirPath - Directory path to save frames
 * @returns {Promise<{path: string, frameCount: number}>}
 */
export async function saveFramesToPath(dirPath) {
    return Scap.saveFramesToPath(dirPath);
}

export default {
    isSupported,
    hasPermission,
    requestPermission,
    getAllTargets,
    createCapturer,
    startCapture,
    stopCapture,
    destroyCapturer,
    getFrameCount,
    saveRecording,
    clearFrames,
    selectFolder,
    saveFramesToPath,
};
