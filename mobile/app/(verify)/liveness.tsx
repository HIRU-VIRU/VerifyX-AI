import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { api } from '../../lib/api';

export default function LivenessScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [frames, setFrames] = useState<Blob[]>([]);
  const cameraRef = useRef<any>(null);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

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
    const capturedFrames: Blob[] = [];
    const frameCount = 6;
    const interval = 500;
    
    for (let i = 0; i < frameCount; i++) {
      if (cameraRef.current) {
        try {
          const photo = await cameraRef.current.takePictureAsync({
            quality: 0.8,
            skipProcessing: true,
          });
          
          const response = await fetch(photo.uri);
          const blob = await response.blob();
          capturedFrames.push(blob);
        } catch (error) {
          console.error('Error capturing frame:', error);
        }
      }
      
      if (i < frameCount - 1) {
        await new Promise(resolve => setTimeout(resolve, interval));
      }
    }
    
    setFrames(capturedFrames);
    setIsCapturing(false);
    await analyzeFrames(capturedFrames);
  };

  const analyzeFrames = async (capturedFrames: Blob[]) => {
    setIsAnalyzing(true);
    
    try {
      const result = await api.analyzeLiveness(capturedFrames);
      
      router.push({
        pathname: '/(verify)/result',
        params: {
          passed: result.passed.toString(),
          silentFaceScore: result.scores.silent_face.toString(),
          deepfakeScore: result.scores.deepfake_hf.toString(),
          breakdown: JSON.stringify(result.breakdown),
        },
      });
    } catch (error) {
      console.error('Error analyzing frames:', error);
      Alert.alert('Error', 'Failed to analyze liveness. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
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
          
          {isAnalyzing && (
            <View style={styles.analyzingContainer}>
              <ActivityIndicator size="large" color="#0066ff" />
              <Text style={styles.analyzingText}>Analyzing...</Text>
            </View>
          )}
          
          {!isCapturing && !isAnalyzing && countdown === null && (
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
  analyzingContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  analyzingText: {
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
