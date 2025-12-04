/**
 * Scap Demo - React Native macOS Screen Capture Demo
 */

import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  useColorScheme,
} from 'react-native';

import Scap from 'react-native-scap';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [targets, setTargets] = useState<any[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [frameCount, setFrameCount] = useState(0);
  const [lastFrameSize, setLastFrameSize] = useState<{ width: number, height: number } | null>(null);
  const [status, setStatus] = useState('Initializing...');

  // Random capture mode
  const [isRandomCapturing, setIsRandomCapturing] = useState(false);
  const [randomCaptureCount, setRandomCaptureCount] = useState(0);
  const randomTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    checkSupport();

    // Cleanup timer on unmount
    return () => {
      if (randomTimerRef.current) {
        clearTimeout(randomTimerRef.current);
      }
    };
  }, []);

  const checkSupport = async () => {
    try {
      const supported = await Scap.isSupported();
      setIsSupported(supported);
      setStatus(supported ? 'Platform supported' : 'Platform not supported');

      if (supported) {
        const permission = await Scap.hasPermission();
        setHasPermission(permission);
        setStatus(permission ? 'Permission granted' : 'Permission not granted');
      }
    } catch (error) {
      setStatus(`Error: ${error}`);
    }
  };

  const handleRequestPermission = async () => {
    try {
      setStatus('Requesting permission...');
      const granted = await Scap.requestPermission();
      setHasPermission(granted);
      setStatus(granted ? 'Permission granted' : 'Permission denied');
    } catch (error) {
      setStatus(`Error: ${error}`);
    }
  };

  const handleGetTargets = async () => {
    try {
      setStatus('Getting targets...');
      const allTargets = await Scap.getAllTargets();
      setTargets(allTargets);
      setStatus(`Found ${allTargets.length} targets`);
    } catch (error) {
      setStatus(`Error: ${error}`);
    }
  };

  const handleStartCapture = async () => {
    try {
      setStatus('Creating capturer...');
      await Scap.createCapturer();

      setStatus('Starting capture...');
      setFrameCount(0);

      let localFrameCount = 0;
      let lastUpdateTime = Date.now();

      await Scap.startCapture((frame) => {
        localFrameCount++;
        // Only update UI every 500ms to prevent flooding
        const now = Date.now();
        if (now - lastUpdateTime > 500) {
          setFrameCount(localFrameCount);
          setLastFrameSize({ width: frame.width, height: frame.height });
          lastUpdateTime = now;
        }
      });

      setIsCapturing(true);
      setStatus('Capturing...');
      console.log('Capture started, isCapturing set to true');
    } catch (error) {
      console.error('Error starting capture:', error);
      setStatus(`Error: ${error}`);
    }
  };

  const handleStopCapture = async () => {
    console.log('handleStopCapture called');
    try {
      setStatus('Stopping capture...');
      console.log('Calling Scap.stopCapture()');
      await Scap.stopCapture();
      console.log('Scap.stopCapture() returned');

      // Get frame count and prompt to save
      const frameCount = await Scap.getFrameCount();
      console.log('Captured', frameCount, 'frames');

      if (frameCount > 0) {
        setStatus(`Captured ${frameCount} frames. Saving...`);
        try {
          const result = await Scap.saveRecording();
          console.log('Saved', result.frameCount, 'frames to', result.path);
          setStatus(`Saved ${result.frameCount} frames to ${result.path}`);
        } catch (saveError: any) {
          if (saveError?.message?.includes('cancelled')) {
            setStatus('Save cancelled');
          } else {
            console.error('Error saving recording:', saveError);
            setStatus(`Failed to save: ${saveError}`);
          }
        }
      } else {
        setStatus('No frames captured');
      }

      console.log('Calling Scap.destroyCapturer()');
      await Scap.destroyCapturer();
      console.log('Scap.destroyCapturer() returned');
      setIsCapturing(false);
      setStatus('Capture stopped');
    } catch (error) {
      console.error('Error stopping capture:', error);
      setStatus(`Error: ${error}`);
    }
  };

  // Random capture: take a single screenshot and save to folder
  const takeRandomScreenshot = async (folderPath: string) => {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const screenshotPath = `${folderPath}/screenshot_${timestamp}.png`;

      console.log('Taking random screenshot...');
      setStatus('Taking screenshot...');

      // Create capturer
      await Scap.createCapturer();

      // Use a promise that resolves when first frame is received
      let gotFrame = false;
      await new Promise<void>((resolve) => {
        Scap.startCapture(() => {
          if (!gotFrame) {
            gotFrame = true;
            // Stop immediately after first frame
            Scap.stopCapture().then(() => resolve());
          }
        });
        // Timeout fallback in case no frame arrives
        setTimeout(() => {
          if (!gotFrame) {
            Scap.stopCapture().then(() => resolve());
          }
        }, 1000);
      });

      // Save the single frame directly to the folder (save as single file)
      const frameCount = await (Scap as any).getFrameCount();
      console.log(`Captured ${frameCount} frame(s)`);

      if (frameCount > 0) {
        // Save to a directory named after timestamp, image will be frame_00000.png
        const result = await (Scap as any).saveFramesToPath(screenshotPath);
        setRandomCaptureCount(prev => prev + 1);
        setStatus(`Screenshot ${randomCaptureCount + 1} saved`);
        console.log('Random screenshot saved:', result.path);
      } else {
        setStatus('No frame captured');
      }

      await Scap.destroyCapturer();
    } catch (error: any) {
      console.error('Error taking random screenshot:', error);
      setStatus(`Screenshot error: ${error?.message || error}`);
    }
  };

  // Schedule next random screenshot
  const scheduleNextRandomCapture = (folderPath: string) => {
    // Random interval between 1-3 minutes (60000 - 180000 ms)
    const minInterval = 60000; // 1 minute
    const maxInterval = 180000; // 3 minutes
    const interval = Math.floor(Math.random() * (maxInterval - minInterval + 1)) + minInterval;

    console.log(`Next random screenshot in ${(interval / 1000 / 60).toFixed(1)} minutes`);
    setStatus(`Next screenshot in ${(interval / 1000 / 60).toFixed(1)} min (${randomCaptureCount} taken)`);

    randomTimerRef.current = setTimeout(async () => {
      await takeRandomScreenshot(folderPath);
      // Schedule next one if still in random mode
      if (randomTimerRef.current) {
        scheduleNextRandomCapture(folderPath);
      }
    }, interval);
  };

  const handleStartRandomCapture = async () => {
    try {
      // First, ask user to select a folder
      setStatus('Select a folder to save screenshots...');
      const folderPath = await (Scap as any).selectFolder();

      setIsRandomCapturing(true);
      setRandomCaptureCount(0);
      setStatus(`Saving screenshots to: ${folderPath}`);

      // Take first screenshot after a short delay (5 seconds for testing)
      randomTimerRef.current = setTimeout(async () => {
        await takeRandomScreenshot(folderPath);
        scheduleNextRandomCapture(folderPath);
      }, 5000); // First screenshot after 5 seconds for quick testing
    } catch (error: any) {
      if (error?.message?.includes('cancelled')) {
        setStatus('Folder selection cancelled');
      } else {
        console.error('Error starting random capture:', error);
        setStatus(`Error: ${error?.message || error}`);
      }
    }
  };

  const handleStopRandomCapture = () => {
    if (randomTimerRef.current) {
      clearTimeout(randomTimerRef.current);
      randomTimerRef.current = null;
    }
    setIsRandomCapturing(false);
    setStatus(`Random capture stopped. Took ${randomCaptureCount} screenshots.`);
  };

  const backgroundColor = isDarkMode ? '#1a1a2e' : '#f0f4f8';
  const textColor = isDarkMode ? '#ffffff' : '#1a1a2e';
  const cardBackground = isDarkMode ? '#16213e' : '#ffffff';
  const accentColor = '#6c63ff';
  const successColor = '#00c853';
  const warningColor = '#ff9800';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>Scap Demo</Text>
          <Text style={[styles.subtitle, { color: textColor, opacity: 0.7 }]}>
            React Native + Rust Screen Capture
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: cardBackground }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Status</Text>
          <Text style={[styles.statusText, { color: accentColor }]}>{status}</Text>

          <View style={styles.statusRow}>
            <View style={styles.statusItem}>
              <Text style={[styles.statusLabel, { color: textColor, opacity: 0.7 }]}>Platform</Text>
              <View style={[styles.statusBadge, {
                backgroundColor: isSupported ? successColor : warningColor
              }]}>
                <Text style={styles.statusBadgeText}>
                  {isSupported === null ? '...' : isSupported ? 'Supported' : 'Not Supported'}
                </Text>
              </View>
            </View>

            <View style={styles.statusItem}>
              <Text style={[styles.statusLabel, { color: textColor, opacity: 0.7 }]}>Permission</Text>
              <View style={[styles.statusBadge, {
                backgroundColor: hasPermission ? successColor : warningColor
              }]}>
                <Text style={styles.statusBadgeText}>
                  {hasPermission === null ? '...' : hasPermission ? 'Granted' : 'Not Granted'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: cardBackground }]}>
          <Text style={[styles.cardTitle, { color: textColor }]}>Actions</Text>

          <Pressable
            style={[styles.button, { backgroundColor: accentColor }]}
            onPress={handleRequestPermission}
            disabled={hasPermission === true}
          >
            <Text style={styles.buttonText}>Request Permission</Text>
          </Pressable>

          <Pressable
            style={[styles.button, { backgroundColor: accentColor }]}
            onPress={handleGetTargets}
          >
            <Text style={styles.buttonText}>Get Capture Targets</Text>
          </Pressable>

          {!isCapturing ? (
            <Pressable
              style={[styles.button, { backgroundColor: successColor }]}
              onPress={handleStartCapture}
              disabled={!hasPermission}
            >
              <Text style={styles.buttonText}>Start Capture</Text>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.button, { backgroundColor: '#f44336' }]}
              onPress={handleStopCapture}
            >
              <Text style={styles.buttonText}>Stop Capture</Text>
            </Pressable>
          )}

          {/* Random Capture Button */}
          {!isRandomCapturing ? (
            <Pressable
              style={[styles.button, { backgroundColor: warningColor }]}
              onPress={handleStartRandomCapture}
              disabled={!hasPermission || isCapturing}
            >
              <Text style={styles.buttonText}>Random Capture (1-3 min)</Text>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.button, { backgroundColor: '#f44336' }]}
              onPress={handleStopRandomCapture}
            >
              <Text style={styles.buttonText}>Stop Random ({randomCaptureCount} taken)</Text>
            </Pressable>
          )}
        </View>

        {isCapturing && (
          <View style={[styles.card, { backgroundColor: cardBackground }]}>
            <Text style={[styles.cardTitle, { color: textColor }]}>Capture Stats</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: accentColor }]}>{frameCount}</Text>
                <Text style={[styles.statLabel, { color: textColor, opacity: 0.7 }]}>Frames</Text>
              </View>
              {lastFrameSize && (
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: accentColor }]}>
                    {lastFrameSize.width}x{lastFrameSize.height}
                  </Text>
                  <Text style={[styles.statLabel, { color: textColor, opacity: 0.7 }]}>Resolution</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {targets.length > 0 && (
          <View style={[styles.card, { backgroundColor: cardBackground }]}>
            <Text style={[styles.cardTitle, { color: textColor }]}>
              Capture Targets ({targets.length})
            </Text>
            {targets.map((target, index) => (
              <View key={index} style={styles.targetItem}>
                <Text style={[styles.targetType, { color: accentColor }]}>
                  {target.Display ? 'Display' : 'Window'}
                </Text>
                <Text style={[styles.targetTitle, { color: textColor }]}>
                  {target.Display?.title || target.Window?.title || 'Unknown'}
                </Text>
                <Text style={[styles.targetId, { color: textColor, opacity: 0.5 }]}>
                  ID: {target.Display?.id || target.Window?.id}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  statusText: {
    fontSize: 16,
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statusItem: {
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  button: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  targetItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  targetType: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  targetTitle: {
    fontSize: 16,
    marginBottom: 2,
  },
  targetId: {
    fontSize: 12,
  },
});

export default App;
