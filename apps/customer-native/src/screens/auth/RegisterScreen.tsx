import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNativeAuth } from '@mot/auth/native';
import type { AuthStackParamList } from '../../navigation/AuthNavigator';

type NavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

export default function RegisterScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { register } = useNativeAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!name || !email || !password) {
      setError('Please fill in all required fields');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await register({
        name,
        email,
        phone_number: phone,
        password,
        roles: ['customer'],
      });
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = `flex-row items-center px-4 py-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`;

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="px-6 pt-8 pb-12">
            {/* Back Button */}
            <TouchableOpacity onPress={() => navigation.goBack()} className="mb-6">
              <Icon name="arrow-back" size={24} color={isDark ? '#FFFFFF' : '#1E293B'} />
            </TouchableOpacity>

            {/* Header */}
            <Text className={`text-3xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Create Account
            </Text>
            <Text className={`text-base mb-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Join Make On Time and start skipping queues
            </Text>

            {/* Error Message */}
            {error ? (
              <View className="bg-red-100 border border-red-300 rounded-xl p-3 mb-4">
                <Text className="text-red-700 text-center">{error}</Text>
              </View>
            ) : null}

            {/* Name Input */}
            <View className="mb-4">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Full Name *
              </Text>
              <View className={inputClass}>
                <Icon name="person-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  testID="register-name-input"
                  className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                  placeholder="Enter your full name"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Email Input */}
            <View className="mb-4">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Email *
              </Text>
              <View className={inputClass}>
                <Icon name="mail-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  testID="register-email-input"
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
                Password *
              </Text>
              <View className={inputClass}>
                <Icon name="lock-closed-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  testID="register-password-input"
                  className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                  placeholder="Create a password"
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

            {/* Register Button */}
            <TouchableOpacity
              testID="register-submit-button"
              onPress={handleRegister}
              disabled={loading}
              className={`py-4 rounded-xl mb-4 ${loading ? 'bg-blue-400' : 'bg-blue-500'}`}
            >
              {loading ? <ActivityIndicator color="white" /> : <Text className="text-white text-center font-semibold text-base">Create Account</Text>}
            </TouchableOpacity>

            {/* Login Link */}
            <View className="flex-row justify-center">
              <Text className={isDark ? 'text-slate-400' : 'text-slate-500'}>Already have an account? </Text>
              <TouchableOpacity testID="register-login-link" onPress={() => navigation.navigate('Login')}>
                <Text className="text-blue-500 font-medium">Log In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

