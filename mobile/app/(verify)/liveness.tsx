import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../lib/api';

export default function LivenessScreen() {
  const params = useLocalSearchParams<{ session?: string; verifier?: string; flow?: string }>();
  const sessionId = (params.session as string) ?? '';
  const verifierUrl = (params.verifier as string) ?? '';

  const [permission, requestPermission] = useCameraPermissions();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const cameraRef = useRef<any>(null);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

  const pushStage = async (stage: string) => {
    if (!sessionId || !verifierUrl) return;
    try {
      await api.setVerifyStage({ verifierUrl, sessionId, stage });
    } catch (e) {
      console.warn('stage push failed', stage, e);
    }
  };

  const startCountdown = () => {
    setCountdown(3);
    let count = 3;

    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
      } else {
        clearInterval(interval);
        setCountdown(null);
        startCapture();
      }
    }, 1000);
  };

  const startCapture = async () => {
    setIsCapturing(true);
    pushStage('face_capturing');
    const capturedFrames: string[] = [];
    const frameCount = 3;
    const interval = 500;

    for (let i = 0; i < frameCount; i++) {
      if (cameraRef.current) {
        try {
          const photo = await cameraRef.current.takePictureAsync({
            quality: 0.8,
            skipProcessing: true,
          });
          capturedFrames.push(photo.uri);
        } catch (error) {
          console.error('Error capturing frame:', error);
        }
      }

      if (i < frameCount - 1) {
        await new Promise(resolve => setTimeout(resolve, interval));
      }
    }

    setIsCapturing(false);

    router.replace({
      pathname: '/(verify)/analyzing',
      params: {
        frames: JSON.stringify(capturedFrames),
        ...(sessionId ? { session: sessionId } : {}),
        ...(verifierUrl ? { verifier: verifierUrl } : {}),
      },
    });
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#0066ff" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Camera permission is required</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="front">
        <View style={styles.overlay}>
          {sessionId ? (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>STEP 1 OF 2 · LIVENESS</Text>
            </View>
          ) : null}
          {countdown !== null && (
            <View style={styles.countdownContainer}>
              <Text style={styles.countdown}>{countdown}</Text>
            </View>
          )}

          {isCapturing && (
            <View style={styles.capturingContainer}>
              <ActivityIndicator size="large" color="#0066ff" />
              <Text style={styles.capturingText}>Capturing frames...</Text>
            </View>
          )}

          {!isCapturing && countdown === null && (
            <View style={styles.controls}>
              <TouchableOpacity
                style={styles.captureButton}
                onPress={startCountdown}
              >
                <Text style={styles.captureButtonText}>Start Verification</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerBadge: {
    position: 'absolute',
    top: 60,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: 'rgba(0,102,255,0.85)',
  },
  headerBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  message: {
    color: '#ffffff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#0066ff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  countdownContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 100,
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countdown: {
    color: '#ffffff',
    fontSize: 64,
    fontWeight: 'bold',
  },
  capturingContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  capturingText: {
    color: '#ffffff',
    fontSize: 16,
    marginTop: 10,
  },
  controls: {
    position: 'absolute',
    bottom: 40,
    alignItems: 'center',
  },
  captureButton: {
    backgroundColor: '#0066ff',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  captureButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
