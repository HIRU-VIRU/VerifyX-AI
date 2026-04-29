import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { api } from '../../lib/api';
import { saveVC } from '../../lib/vc';

export default function AddCredentialScreen() {
  const [name, setName] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateDob = (): { ok: boolean; isoDate?: string; reason?: string } => {
    const d = parseInt(day, 10);
    const m = parseInt(month, 10);
    const y = parseInt(year, 10);
    if (!d || !m || !y) return { ok: false, reason: 'Enter day, month, and year' };
    if (d < 1 || d > 31) return { ok: false, reason: 'Day must be 1–31' };
    if (m < 1 || m > 12) return { ok: false, reason: 'Month must be 1–12' };
    const currentYear = new Date().getFullYear();
    if (y < 1900 || y > currentYear) return { ok: false, reason: `Year must be 1900–${currentYear}` };
    const dobDate = new Date(y, m - 1, d);
    if (
      dobDate.getFullYear() !== y ||
      dobDate.getMonth() !== m - 1 ||
      dobDate.getDate() !== d
    ) {
      return { ok: false, reason: 'Invalid date' };
    }
    const iso = `${y.toString().padStart(4, '0')}-${m.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
    return { ok: true, isoDate: iso };
  };

  const handleSubmit = async () => {
    const v = validateDob();
    if (!v.ok) {
      Alert.alert('Invalid input', v.reason);
      return;
    }
    if (!name.trim()) {
      Alert.alert('Invalid input', 'Enter your name');
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.issueDOBCredential({ dob: v.isoDate!, name: name.trim() });
      await saveVC(result.credential);
      Alert.alert('Credential issued', 'Your age credential has been added to your wallet.', [
        { text: 'OK', onPress: () => router.replace('/(wallet)/vault') },
      ]);
    } catch (error: any) {
      console.error('issue dob credential failed', error);
      Alert.alert('Issuance failed', String(error?.message ?? error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>W3C VERIFIABLE CREDENTIAL · EdDSA</Text>
          </View>
          <Text style={styles.title}>Add Credential</Text>
          <Text style={styles.subtitle}>
            Issue a reusable Age Credential signed by VerifyX Issuer. The DOB is stored encrypted
            on this device only — verifiers receive zero-knowledge proofs, never the value.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Jane Doe"
            placeholderTextColor="#555"
            autoCapitalize="words"
          />

          <Text style={styles.label}>Date of Birth</Text>
          <View style={styles.dobRow}>
            <TextInput
              style={[styles.input, styles.dobInput]}
              value={day}
              onChangeText={setDay}
              placeholder="DD"
              placeholderTextColor="#555"
              keyboardType="number-pad"
              maxLength={2}
            />
            <TextInput
              style={[styles.input, styles.dobInput]}
              value={month}
              onChangeText={setMonth}
              placeholder="MM"
              placeholderTextColor="#555"
              keyboardType="number-pad"
              maxLength={2}
            />
            <TextInput
              style={[styles.input, styles.dobInputYear]}
              value={year}
              onChangeText={setYear}
              placeholder="YYYY"
              placeholderTextColor="#555"
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>What happens next</Text>
          <View style={styles.infoStep}>
            <Text style={styles.infoNum}>1</Text>
            <Text style={styles.infoText}>Backend signs a JWT-VC with EdDSA (did:key)</Text>
          </View>
          <View style={styles.infoStep}>
            <Text style={styles.infoNum}>2</Text>
            <Text style={styles.infoText}>Credential lands in this phone's secure storage</Text>
          </View>
          <View style={styles.infoStep}>
            <Text style={styles.infoNum}>3</Text>
            <Text style={styles.infoText}>Reusable across CryptoX, banks, any verifier — zero re-KYC</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.button, submitting && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Issue Credential</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  scroll: { padding: 20, paddingBottom: 40 },
  header: { marginBottom: 24, marginTop: 8 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(0,102,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0,102,255,0.4)',
    marginBottom: 12,
  },
  badgeText: { color: '#4d9fff', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#ffffff', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#aaaaaa', lineHeight: 20 },
  infoCard: {
    backgroundColor: '#0e0e0e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  infoTitle: { color: '#666', fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 12 },
  infoStep: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  infoNum: {
    color: '#4d9fff',
    backgroundColor: 'rgba(0,102,255,0.15)',
    width: 22,
    height: 22,
    borderRadius: 11,
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '800',
    fontSize: 12,
    marginRight: 12,
  },
  infoText: { color: '#ddd', fontSize: 13, flex: 1 },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  label: { fontSize: 13, color: '#aaaaaa', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#0e0e0e',
    color: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  dobRow: { flexDirection: 'row', gap: 10 },
  dobInput: { flex: 1, textAlign: 'center' },
  dobInputYear: { flex: 1.4, textAlign: 'center' },
  button: {
    backgroundColor: '#0066ff',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  cancelButton: { paddingVertical: 12, alignItems: 'center' },
  cancelText: { color: '#888', fontSize: 14 },
});
