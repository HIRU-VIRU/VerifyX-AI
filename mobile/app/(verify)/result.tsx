import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { api } from '../../lib/api';
import { saveVC } from '../../lib/vc';

export default function ResultScreen() {
  const params = useLocalSearchParams();
  const [isIssuing, setIsIssuing] = useState(false);
  
  const passed = params.passed === 'true';
  const livenessScore = parseFloat((Array.isArray(params.livenessScore) ? params.livenessScore[0] : params.livenessScore) || '0');
  const authenticityScore = parseFloat((Array.isArray(params.authenticityScore) ? params.authenticityScore[0] : params.authenticityScore) || '0');
  const breakdown = params.breakdown ? JSON.parse(params.breakdown as string) : null;
  const explanation = params.explanation ? (Array.isArray(params.explanation) ? params.explanation[0] : params.explanation) : null;
  const flags = params.flags ? JSON.parse(params.flags as string) : [];

  const handleIssueCredential = async () => {
    setIsIssuing(true);
    
    try {
      const vcResponse = await api.issueVC({
        sessionId: `session-${Date.now()}`,
        userDetails: {
          name: 'User Name',
          dob: '1990-01-01',
          email: 'user@example.com',
        },
      });
      
      await saveVC(vcResponse.vc);
      
      Alert.alert('Success', 'Credential issued successfully!');
      router.push('/(wallet)/vault');
    } catch (error) {
      console.error('Error issuing credential:', error);
      Alert.alert('Error', 'Failed to issue credential. Please try again.');
    } finally {
      setIsIssuing(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={[styles.badge, { backgroundColor: passed ? '#00cc66' : '#ff4444' }]}>
          <Text style={styles.badgeText}>{passed ? 'PASSED' : 'FAILED'}</Text>
        </View>

        <Text style={styles.title}>
          {passed ? 'Liveness Verified' : 'Liveness Check Failed'}
        </Text>
        <Text style={styles.subtitle}>
          {passed 
            ? 'Your identity has been verified successfully' 
            : 'We could not verify your identity. Please try again.'}
        </Text>

        <View style={styles.scoresContainer}>
          <View style={styles.scoreCard}>
            <Text style={styles.scoreLabel}>Liveness Score</Text>
            <Text style={[styles.scoreValue, { color: livenessScore > 0.85 ? '#00cc66' : '#ff4444' }]}>
              {(livenessScore * 100).toFixed(1)}%
            </Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${livenessScore * 100}%`, backgroundColor: livenessScore > 0.85 ? '#00cc66' : '#ff4444' }
                ]} 
              />
            </View>
          </View>

          <View style={styles.scoreCard}>
            <Text style={styles.scoreLabel}>Authenticity Score</Text>
            <Text style={[styles.scoreValue, { color: authenticityScore > 0.7 ? '#00cc66' : '#ff4444' }]}>
              {(authenticityScore * 100).toFixed(1)}%
            </Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${authenticityScore * 100}%`, backgroundColor: authenticityScore > 0.7 ? '#00cc66' : '#ff4444' }
                ]} 
              />
            </View>
          </View>
        </View>

        {passed && (
          <TouchableOpacity
            style={[styles.button, isIssuing && styles.buttonDisabled]}
            onPress={handleIssueCredential}
            disabled={isIssuing}
          >
            {isIssuing ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Issue Credential</Text>
            )}
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.replace('/(verify)/liveness')}
        >
          <Text style={styles.secondaryButtonText}>Try Again</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.secondaryButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  content: {
    padding: 20,
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#888888',
    textAlign: 'center',
    marginBottom: 32,
  },
  scoresContainer: {
    width: '100%',
    marginBottom: 24,
  },
  scoreCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  scoreLabel: {
    fontSize: 14,
    color: '#aaaaaa',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#333333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  breakdownContainer: {
    width: '100%',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  explanationText: {
    fontSize: 14,
    color: '#aaaaaa',
    lineHeight: 20,
  },
  flagItem: {
    marginBottom: 6,
  },
  flagText: {
    fontSize: 14,
    color: '#ffcc00',
    fontWeight: '600',
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  breakdownLabel: {
    fontSize: 14,
    color: '#aaaaaa',
  },
  breakdownValue: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#0066ff',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    marginBottom: 12,
    width: '100%',
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#333333',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    marginBottom: 12,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333333',
  },
  secondaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
