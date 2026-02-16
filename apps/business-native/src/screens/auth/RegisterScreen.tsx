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
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/AuthNavigator';

type NavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Register'>;

export default function RegisterScreen() {
  const navigation = useNavigation<NavigationProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!businessName || !email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    setError('');
    try {
      // Registration logic here
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="px-6">
          <View className="flex-1 justify-center py-8">
            <View className="items-center mb-8">
              <View className="w-16 h-16 rounded-2xl bg-blue-500 items-center justify-center mb-4">
                <Icon name="business" size={32} color="white" />
              </View>
              <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Create Business Account</Text>
            </View>

            {error ? (
              <View className="bg-red-100 border border-red-300 rounded-xl p-3 mb-4">
                <Text className="text-red-700 text-center">{error}</Text>
              </View>
            ) : null}

            <View className="mb-4">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Business Name</Text>
              <View className={`flex-row items-center px-4 py-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <Icon name="storefront-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  testID="register-business-name-input"
                  className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                  placeholder="Your business name"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  value={businessName}
                  onChangeText={setBusinessName}
                />
              </View>
            </View>

            <View className="mb-4">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Email</Text>
              <View className={`flex-row items-center px-4 py-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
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
                />
              </View>
            </View>

            <View className="mb-4">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Password</Text>
              <View className={`flex-row items-center px-4 py-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <Icon name="lock-closed-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  testID="register-password-input"
                  className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                  placeholder="Create a password"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>
            </View>

            <View className="mb-6">
              <Text className={`text-sm font-medium mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Confirm Password</Text>
              <View className={`flex-row items-center px-4 py-3 rounded-xl border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                <Icon name="lock-closed-outline" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
                <TextInput
                  testID="register-confirm-password-input"
                  className={`flex-1 ml-3 text-base ${isDark ? 'text-white' : 'text-slate-900'}`}
                  placeholder="Confirm your password"
                  placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                />
              </View>
            </View>

            <TouchableOpacity testID="register-submit-button" onPress={handleRegister} disabled={loading} className={`py-4 rounded-xl ${loading ? 'bg-blue-400' : 'bg-blue-500'}`}>
              {loading ? <ActivityIndicator color="white" /> : <Text className="text-white text-center font-semibold text-base">Create Account</Text>}
            </TouchableOpacity>

            <View className="flex-row justify-center mt-6">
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

