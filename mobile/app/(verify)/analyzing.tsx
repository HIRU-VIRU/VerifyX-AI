import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { api } from '../../lib/api';

export default function AnalyzingScreen() {
  const params = useLocalSearchParams();
  const [frames, setFrames] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(true);

  useEffect(() => {
    if (params.frames) {
      try {
        const parsedFrames = JSON.parse(params.frames as string);
        setFrames(parsedFrames);
        analyzeFrames(parsedFrames);
      } catch (e) {
        console.error('Failed to parse frames', e);
        Alert.alert('Error', 'Failed to load frames.');
        router.back();
      }
    } else {
      router.back();
    }
  }, [params.frames]);

  const analyzeFrames = async (capturedFrames: string[]) => {
    try {
      const result = await api.analyzeLiveness(capturedFrames);
      
      router.replace({
        pathname: '/(verify)/result',
        params: {
          passed: result.passed.toString(),
          livenessScore: result.scores.liveness.toString(),
          authenticityScore: result.scores.authenticity.toString(),
          breakdown: JSON.stringify(result.breakdown),
          explanation: result.explanation || '',
          flags: JSON.stringify(result.flags || []),
        },
      });
    } catch (error) {
      console.error('Error analyzing frames:', error);
      Alert.alert('Error', 'Failed to analyze liveness. Please try again.');
      router.back();
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Analyzing Liveness</Text>
      <Text style={styles.subtitle}>Please wait while we verify your identity...</Text>
      
      <View style={styles.imageGrid}>
        {frames.map((uri, index) => (
          <View key={index} style={styles.imageContainer}>
            <Image source={{ uri }} style={styles.image} />
          </View>
        ))}
      </View>

      {isAnalyzing && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0066ff" />
          <Text style={styles.loadingText}>Running AI Models...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 10,
    marginTop: 40,
  },
  subtitle: {
    fontSize: 16,
    color: '#aaaaaa',
    marginBottom: 40,
    textAlign: 'center',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 40,
  },
  imageContainer: {
    width: 100,
    height: 100,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#333333',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  loadingText: {
    color: '#0066ff',
    fontSize: 18,
    marginTop: 15,
    fontWeight: '600',
  },
});
