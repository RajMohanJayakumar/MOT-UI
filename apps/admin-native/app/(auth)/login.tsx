import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useNativeAuth } from '@mot/auth/native';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/motapp/v1';

export default function AdminLoginScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { login } = useNativeAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password');
      return;
    }

    setLoading(true);
    setError('');
    try {
      // Call backend login API
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Invalid email or password');
      }

      const result = await response.json();
      if (result.is_error) {
        throw new Error(result.message || 'Login failed');
      }

      // Pass the backend response to the auth hook
      await login(result.data);
      router.replace('/(tabs)');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-1 px-6 justify-center">
            {/* Logo and Title */}
            <View className="items-center mb-10">
              <View className="w-20 h-20 rounded-2xl bg-blue-600 items-center justify-center mb-4 shadow-lg">
                <Ionicons name="shield-checkmark" size={40} color="white" />
              </View>
              <Text className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                MOT Admin
              </Text>
              <Text className={`text-base mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Platform Administration
              </Text>
            </View>

            {/* Error Message */}
            {error ? (
              <View className="bg-red-100 border border-red-300 rounded-xl px-4 py-3 mb-4">
                <Text className="text-red-700 text-center">{error}</Text>
              </View>
            ) : null}

            {/* Email Input */}
            <View className="mb-4">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Email
              </Text>
              <View className={`flex-row items-center border rounded-xl px-4 ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                <Ionicons name="mail-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  className={`flex-1 py-4 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                  placeholder="admin@example.com"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>
            </View>

            {/* Password Input */}
            <View className="mb-6">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Password
              </Text>
              <View className={`flex-row items-center border rounded-xl px-4 ${isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                <Ionicons name="lock-closed-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  className={`flex-1 py-4 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                  placeholder="Enter your password"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={isDark ? '#94A3B8' : '#64748B'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Login Button */}
            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              className={`py-4 rounded-xl items-center ${loading ? 'bg-blue-400' : 'bg-blue-600'}`}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-semibold text-lg">Sign In</Text>
              )}
            </TouchableOpacity>

            {/* Admin Notice */}
            <View className={`mt-8 p-4 rounded-xl ${isDark ? 'bg-amber-900/20 border border-amber-800' : 'bg-amber-50 border border-amber-200'}`}>
              <View className="flex-row items-center">
                <Ionicons name="warning-outline" size={20} color="#F59E0B" />
                <Text className={`ml-2 text-sm font-medium ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                  Admin Access Only
                </Text>
              </View>
              <Text className={`mt-2 text-xs ${isDark ? 'text-amber-400/70' : 'text-amber-600'}`}>
                This app is restricted to authorized administrators only.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

