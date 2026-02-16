import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  useColorScheme,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { nativeApiClient } from '@mot/api-client/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ScanHistory {
  id: string;
  code: string;
  type: 'business' | 'table' | 'order';
  name: string;
  timestamp: string;
}

interface QRData {
  type: 'business' | 'table' | 'order';
  business_id?: number;
  table_id?: string;
  order_id?: number;
  name?: string;
}

const SCAN_HISTORY_KEY = 'mot-scan-history';

// Parse QR code data
const parseQRCode = (code: string): QRData | null => {
  try {
    // Try JSON format first
    const data = JSON.parse(code);
    return data;
  } catch {
    // Try URL format: mot://business/123 or mot://table/T1
    if (code.startsWith('mot://')) {
      const parts = code.replace('mot://', '').split('/');
      if (parts[0] === 'business' && parts[1]) {
        return { type: 'business', business_id: parseInt(parts[1], 10), name: `Business #${parts[1]}` };
      }
      if (parts[0] === 'table' && parts[1]) {
        return { type: 'table', table_id: parts[1], name: `Table ${parts[1]}` };
      }
      if (parts[0] === 'order' && parts[1]) {
        return { type: 'order', order_id: parseInt(parts[1], 10), name: `Order #${parts[1]}` };
      }
    }
    return null;
  }
};

export default function ScanScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const navigation = useNavigation<NavigationProp>();

  const [showCamera, setShowCamera] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanHistory, setScanHistory] = useState<ScanHistory[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);

  // Load scan history
  useEffect(() => {
    loadScanHistory();
  }, []);

  const loadScanHistory = async () => {
    try {
      const history = await AsyncStorage.getItem(SCAN_HISTORY_KEY);
      if (history) {
        setScanHistory(JSON.parse(history));
      }
    } catch (error) {
      console.error('Failed to load scan history:', error);
    }
  };

  const saveScanHistory = async (newHistory: ScanHistory[]) => {
    try {
      await AsyncStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(newHistory.slice(0, 20)));
      setScanHistory(newHistory.slice(0, 20));
    } catch (error) {
      console.error('Failed to save scan history:', error);
    }
  };

  const handleScanResult = useCallback(async (code: string) => {
    if (isProcessing) return;
    setIsProcessing(true);
    setShowCamera(false);

    const qrData = parseQRCode(code);
    if (!qrData) {
      Alert.alert('Invalid QR Code', 'This QR code is not recognized. Please try again.');
      setIsProcessing(false);
      return;
    }

    // Add to history
    const historyItem: ScanHistory = {
      id: Date.now().toString(),
      code,
      type: qrData.type,
      name: qrData.name || `${qrData.type} scan`,
      timestamp: new Date().toISOString(),
    };
    const newHistory = [historyItem, ...scanHistory.filter((h) => h.code !== code)];
    await saveScanHistory(newHistory);

    // Navigate based on type
    switch (qrData.type) {
      case 'business':
        if (qrData.business_id) {
          navigation.navigate('BusinessDetail', { id: qrData.business_id.toString() });
        }
        break;
      case 'table':
        if (qrData.table_id) {
          navigation.navigate('SelfOrder', { tableId: qrData.table_id });
        }
        break;
      case 'order':
        if (qrData.order_id) {
          navigation.navigate('TrackOrder', { orderId: qrData.order_id.toString() });
        }
        break;
    }
    setIsProcessing(false);
  }, [isProcessing, scanHistory, navigation]);

  const handleManualSubmit = () => {
    if (!manualCode.trim()) {
      Alert.alert('Error', 'Please enter a code');
      return;
    }
    setShowManualEntry(false);
    handleScanResult(manualCode.trim());
    setManualCode('');
  };

  const handleHistoryItemPress = (item: ScanHistory) => {
    handleScanResult(item.code);
  };

  const clearHistory = () => {
    Alert.alert('Clear History', 'Are you sure you want to clear scan history?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => saveScanHistory([]) },
    ]);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'business': return 'storefront';
      case 'table': return 'restaurant';
      case 'order': return 'receipt';
      default: return 'qr-code';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'business': return '#3B82F6';
      case 'table': return '#10B981';
      case 'order': return '#F59E0B';
      default: return '#64748B';
    }
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className="px-4 pt-2 pb-4">
        <Text className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Scan QR</Text>
        <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Scan to order, join queue, or view business
        </Text>
      </View>

      <ScrollView className="flex-1">
        {/* Scan Area */}
        <View className="items-center px-6 py-8">
          <TouchableOpacity
            onPress={() => setShowCamera(true)}
            className="w-56 h-56 border-4 border-blue-500 rounded-3xl items-center justify-center bg-blue-500/5"
          >
            <Icon name="qr-code-outline" size={100} color="#3B82F6" />
            <Text className="text-blue-500 font-semibold mt-4">Tap to Scan</Text>
          </TouchableOpacity>

          <View className="flex-row gap-4 mt-6">
            <TouchableOpacity
              onPress={() => setShowCamera(true)}
              className="flex-1 py-4 bg-blue-500 rounded-xl flex-row items-center justify-center"
            >
              <Icon name="camera" size={20} color="white" />
              <Text className="text-white font-semibold ml-2">Open Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowManualEntry(true)}
              className={`py-4 px-6 rounded-xl flex-row items-center justify-center ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
            >
              <Icon name="keypad" size={20} color={isDark ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions */}
        <View className="px-4 mb-6">
          <Text className={`text-sm font-semibold mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            Quick Actions
          </Text>
          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={() => navigation.navigate('Main' as any)}
              className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
            >
              <Icon name="storefront" size={24} color="#3B82F6" />
              <Text className={`mt-2 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Browse</Text>
              <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Find businesses</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Main' as any)}
              className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
            >
              <Icon name="receipt" size={24} color="#F59E0B" />
              <Text className={`mt-2 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Orders</Text>
              <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Track orders</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Main' as any)}
              className={`flex-1 p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}
            >
              <Icon name="people" size={24} color="#10B981" />
              <Text className={`mt-2 font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Queue</Text>
              <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Check status</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Scan History */}
        <View className="px-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Recent Scans
            </Text>
            {scanHistory.length > 0 && (
              <TouchableOpacity onPress={clearHistory}>
                <Text className="text-red-500 text-sm">Clear</Text>
              </TouchableOpacity>
            )}
          </View>

          {scanHistory.length === 0 ? (
            <View className={`p-6 rounded-xl items-center ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <Icon name="time-outline" size={40} color={isDark ? '#64748B' : '#94A3B8'} />
              <Text className={`mt-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No recent scans</Text>
            </View>
          ) : (
            <View className={`rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              {scanHistory.slice(0, 5).map((item, index) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => handleHistoryItemPress(item)}
                  className={`flex-row items-center p-4 ${
                    index < Math.min(scanHistory.length, 5) - 1
                      ? isDark ? 'border-b border-slate-700' : 'border-b border-slate-200'
                      : ''
                  }`}
                >
                  <View
                    className="w-10 h-10 rounded-full items-center justify-center"
                    style={{ backgroundColor: `${getTypeColor(item.type)}20` }}
                  >
                    <Icon name={getTypeIcon(item.type)} size={20} color={getTypeColor(item.type)} />
                  </View>
                  <View className="flex-1 ml-3">
                    <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.name}</Text>
                    <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {item.type.charAt(0).toUpperCase() + item.type.slice(1)} • {formatTime(item.timestamp)}
                    </Text>
                  </View>
                  <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View className="h-8" />
      </ScrollView>

      {/* Camera Modal (Placeholder - actual camera would use react-native-camera) */}
      <Modal visible={showCamera} animationType="slide">
        <SafeAreaView className={`flex-1 ${isDark ? 'bg-black' : 'bg-black'}`}>
          <View className="flex-1">
            {/* Header */}
            <View className="flex-row items-center justify-between px-4 py-4">
              <TouchableOpacity onPress={() => setShowCamera(false)}>
                <Icon name="close" size={28} color="white" />
              </TouchableOpacity>
              <Text className="text-white text-lg font-semibold">Scan QR Code</Text>
              <TouchableOpacity onPress={() => setFlashEnabled(!flashEnabled)}>
                <Icon name={flashEnabled ? 'flash' : 'flash-off'} size={24} color="white" />
              </TouchableOpacity>
            </View>

            {/* Camera Preview Placeholder */}
            <View className="flex-1 items-center justify-center">
              <View className="w-72 h-72 border-2 border-white/50 rounded-xl items-center justify-center">
                <View className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-white rounded-tl-lg" />
                <View className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-white rounded-tr-lg" />
                <View className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-white rounded-bl-lg" />
                <View className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-white rounded-br-lg" />

                {isProcessing ? (
                  <ActivityIndicator size="large" color="white" />
                ) : (
                  <Icon name="qr-code" size={80} color="white" style={{ opacity: 0.3 }} />
                )}
              </View>
              <Text className="text-white/70 mt-6">Position QR code within the frame</Text>

              {/* Demo buttons for testing */}
              <View className="mt-8 gap-3">
                <TouchableOpacity
                  onPress={() => handleScanResult('mot://business/1')}
                  className="px-6 py-3 bg-blue-500 rounded-xl"
                >
                  <Text className="text-white font-medium">Demo: Scan Business</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleScanResult('mot://table/T1')}
                  className="px-6 py-3 bg-green-500 rounded-xl"
                >
                  <Text className="text-white font-medium">Demo: Scan Table</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Manual Entry Modal */}
      <Modal visible={showManualEntry} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className={`rounded-t-3xl p-6 ${isDark ? 'bg-slate-800' : 'bg-white'}`}>
            <View className="flex-row items-center justify-between mb-6">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Enter Code Manually
              </Text>
              <TouchableOpacity onPress={() => setShowManualEntry(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>

            <TextInput
              value={manualCode}
              onChangeText={setManualCode}
              placeholder="Enter code (e.g., mot://business/123)"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              autoCapitalize="none"
              autoCorrect={false}
              className={`p-4 rounded-xl mb-6 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-900'}`}
            />

            <TouchableOpacity onPress={handleManualSubmit} className="py-4 bg-blue-500 rounded-xl items-center">
              <Text className="text-white font-semibold text-lg">Submit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

