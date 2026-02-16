import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  useColorScheme,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNativeAuth } from '@mot/auth/native';
import type { AuthStackParamList } from '../../navigation/AuthNavigator';

const API_BASE_URL = process.env.API_URL || 'http://localhost:8080/motapp/v1';

type NavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

export default function LoginScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { login, isLoading } = useNativeAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Invalid email or password');
      }

      const result = await response.json();
      if (result.is_error) {
        throw new Error(result.message || 'Login failed');
      }

      await login(result.data);
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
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
        <View className="flex-1 px-6 justify-center">
          {/* Logo */}
          <View className="items-center mb-12">
            <View className="w-20 h-20 rounded-2xl bg-blue-500 items-center justify-center mb-4">
              <Icon name="time" size={40} color="white" />
            </View>
            <Text className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Make On Time
            </Text>
            <Text className={`text-sm mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Skip the queue, save your time
            </Text>
          </View>

          {/* Error Message */}
          {error ? (
            <View testID="login-error" className="bg-red-100 border border-red-300 rounded-xl p-3 mb-4">
              <Text className="text-red-700 text-center">{error}</Text>
            </View>
          ) : null}

          {/* Email Input */}
          <View className="mb-4">
            <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Email
            </Text>
            <View className={`flex-row items-center px-4 py-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <Icon name="mail-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
              <TextInput
                testID="login-email-input"
                className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                placeholder="Enter your email"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {/* Password Input */}
          <View className="mb-6">
            <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Password
            </Text>
            <View className={`flex-row items-center px-4 py-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <Icon name="lock-closed-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
              <TextInput
                testID="login-password-input"
                className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                placeholder="Enter your password"
                placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Icon name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Login Button */}
          <TouchableOpacity
            testID="login-submit-button"
            onPress={handleLogin}
            disabled={loading}
            className={`py-4 rounded-xl ${loading ? 'bg-blue-400' : 'bg-blue-500'}`}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-center font-semibold text-base">Log In</Text>
            )}
          </TouchableOpacity>

          {/* Register Link */}
          <View className="flex-row justify-center mt-8">
            <Text className={isDark ? 'text-slate-400' : 'text-slate-500'}>Don't have an account? </Text>
            <TouchableOpacity testID="login-register-link" onPress={() => navigation.navigate('Register')}>
              <Text className="text-blue-500 font-medium">Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

