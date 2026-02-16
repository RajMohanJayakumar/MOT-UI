import React, { useState } from 'react';
import {
  View,
  Text,
  useColorScheme,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  Modal,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface PrinterDevice {
  id: string;
  name: string;
  address: string;
  type: 'bluetooth' | 'usb' | 'network';
  signal?: number;
}

interface PrinterSettings {
  auto_print_orders: boolean;
  auto_print_receipts: boolean;
  print_copies: number;
  paper_size: '58mm' | '80mm';
  include_logo: boolean;
  include_qr: boolean;
}

const PRINTER_KEY = 'mot-connected-printer';
const SETTINGS_KEY = 'mot-printer-settings';

const defaultSettings: PrinterSettings = {
  auto_print_orders: true,
  auto_print_receipts: false,
  print_copies: 1,
  paper_size: '80mm',
  include_logo: true,
  include_qr: true,
};

// Mock available printers for demo
const mockPrinters: PrinterDevice[] = [
  { id: '1', name: 'EPSON TM-T88V', address: 'AA:BB:CC:DD:EE:01', type: 'bluetooth', signal: 85 },
  { id: '2', name: 'Star TSP143III', address: 'AA:BB:CC:DD:EE:02', type: 'bluetooth', signal: 72 },
  { id: '3', name: 'POS-80C', address: 'AA:BB:CC:DD:EE:03', type: 'bluetooth', signal: 45 },
];

export default function PrinterScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const navigation = useNavigation();

  const [connectedPrinter, setConnectedPrinter] = useState<PrinterDevice | null>(null);
  const [settings, setSettings] = useState<PrinterSettings>(defaultSettings);
  const [isScanning, setIsScanning] = useState(false);
  const [availablePrinters, setAvailablePrinters] = useState<PrinterDevice[]>([]);
  const [showDeviceList, setShowDeviceList] = useState(false);
  const [isConnecting, setIsConnecting] = useState<string | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Load saved printer and settings
  React.useEffect(() => {
    loadSavedData();
  }, []);

  const loadSavedData = async () => {
    try {
      const [savedPrinter, savedSettings] = await Promise.all([
        AsyncStorage.getItem(PRINTER_KEY),
        AsyncStorage.getItem(SETTINGS_KEY),
      ]);
      if (savedPrinter) setConnectedPrinter(JSON.parse(savedPrinter));
      if (savedSettings) setSettings(JSON.parse(savedSettings));
    } catch (error) {
      console.error('Failed to load printer data:', error);
    }
  };

  const savePrinter = async (printer: PrinterDevice | null) => {
    try {
      if (printer) {
        await AsyncStorage.setItem(PRINTER_KEY, JSON.stringify(printer));
      } else {
        await AsyncStorage.removeItem(PRINTER_KEY);
      }
      setConnectedPrinter(printer);
    } catch (error) {
      console.error('Failed to save printer:', error);
    }
  };

  const saveSettings = async (newSettings: PrinterSettings) => {
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
      setSettings(newSettings);
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  };

  const scanForPrinters = async () => {
    setIsScanning(true);
    setShowDeviceList(true);
    // Simulate scanning delay
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setAvailablePrinters(mockPrinters);
    setIsScanning(false);
  };

  const connectToPrinter = async (printer: PrinterDevice) => {
    setIsConnecting(printer.id);
    // Simulate connection delay
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await savePrinter(printer);
    setIsConnecting(null);
    setShowDeviceList(false);
    Alert.alert('Connected', `Successfully connected to ${printer.name}`);
  };

  const disconnectPrinter = () => {
    Alert.alert('Disconnect Printer', 'Are you sure you want to disconnect?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: async () => {
          await savePrinter(null);
          Alert.alert('Disconnected', 'Printer has been disconnected');
        },
      },
    ]);
  };

  const printTestPage = async () => {
    if (!connectedPrinter) {
      Alert.alert('No Printer', 'Please connect a printer first');
      return;
    }
    setIsPrinting(true);
    // Simulate print delay
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsPrinting(false);
    Alert.alert('Test Print', 'Test page sent to printer');
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSavedData();
    setRefreshing(false);
  };

  const updateSetting = (key: keyof PrinterSettings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    saveSettings(newSettings);
  };

  const getSignalColor = (signal?: number) => {
    if (!signal) return '#64748B';
    if (signal >= 70) return '#10B981';
    if (signal >= 40) return '#F59E0B';
    return '#EF4444';
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
      {/* Header */}
      <View className={`flex-row items-center px-4 py-3 border-b ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <Icon name="arrow-back" size={24} color={isDark ? '#fff' : '#0F172A'} />
        </TouchableOpacity>
        <Text className={`text-lg font-bold flex-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Printer Settings</Text>
      </View>

      <ScrollView className="flex-1" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View className="p-4">
          {/* Connected Printer */}
          <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
            <View className="flex-row items-center">
              <View className={`w-14 h-14 rounded-xl items-center justify-center ${connectedPrinter ? 'bg-green-500' : isDark ? 'bg-slate-700' : 'bg-slate-200'}`}>
                <Icon name="print" size={28} color={connectedPrinter ? 'white' : isDark ? '#64748B' : '#94A3B8'} />
              </View>
              <View className="flex-1 ml-4">
                <Text className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {connectedPrinter ? connectedPrinter.name : 'No Printer Connected'}
                </Text>
                <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {connectedPrinter ? `${connectedPrinter.type.charAt(0).toUpperCase() + connectedPrinter.type.slice(1)} • ${connectedPrinter.address}` : 'Tap scan to find printers'}
                </Text>
              </View>
              {connectedPrinter && (
                <View className="w-3 h-3 rounded-full bg-green-500" />
              )}
            </View>

            {connectedPrinter && (
              <View className="flex-row gap-3 mt-4">
                <TouchableOpacity
                  onPress={printTestPage}
                  disabled={isPrinting}
                  className={`flex-1 py-3 rounded-lg flex-row items-center justify-center ${isPrinting ? 'bg-blue-300' : 'bg-blue-500'}`}
                >
                  {isPrinting ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <>
                      <Icon name="document-text" size={18} color="white" />
                      <Text className="text-white font-medium ml-2">Test Print</Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={disconnectPrinter} className="py-3 px-4 rounded-lg border border-red-500">
                  <Icon name="close-circle" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Scan Button */}
          <TouchableOpacity
            onPress={scanForPrinters}
            disabled={isScanning}
            className={`mt-4 py-4 rounded-xl flex-row items-center justify-center ${isScanning ? 'bg-blue-300' : 'bg-blue-500'}`}
          >
            {isScanning ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Icon name="bluetooth" size={20} color="white" />
                <Text className="text-white font-semibold ml-2">Scan for Printers</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Print Settings */}
          <View className="mt-6">
            <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Print Settings</Text>
            <View className={`rounded-xl overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              {/* Auto Print Orders */}
              <View className={`flex-row items-center justify-between p-4 ${isDark ? 'border-b border-slate-700' : 'border-b border-slate-200'}`}>
                <View className="flex-1 mr-4">
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Auto Print Orders</Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Print when new order arrives</Text>
                </View>
                <Switch
                  value={settings.auto_print_orders}
                  onValueChange={(v) => updateSetting('auto_print_orders', v)}
                  trackColor={{ false: '#767577', true: '#3B82F6' }}
                />
              </View>

              {/* Auto Print Receipts */}
              <View className={`flex-row items-center justify-between p-4 ${isDark ? 'border-b border-slate-700' : 'border-b border-slate-200'}`}>
                <View className="flex-1 mr-4">
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Auto Print Receipts</Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Print customer receipt automatically</Text>
                </View>
                <Switch
                  value={settings.auto_print_receipts}
                  onValueChange={(v) => updateSetting('auto_print_receipts', v)}
                  trackColor={{ false: '#767577', true: '#3B82F6' }}
                />
              </View>

              {/* Include Logo */}
              <View className={`flex-row items-center justify-between p-4 ${isDark ? 'border-b border-slate-700' : 'border-b border-slate-200'}`}>
                <View className="flex-1 mr-4">
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Include Logo</Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Print business logo on receipts</Text>
                </View>
                <Switch
                  value={settings.include_logo}
                  onValueChange={(v) => updateSetting('include_logo', v)}
                  trackColor={{ false: '#767577', true: '#3B82F6' }}
                />
              </View>

              {/* Include QR */}
              <View className="flex-row items-center justify-between p-4">
                <View className="flex-1 mr-4">
                  <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Include QR Code</Text>
                  <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Add QR for feedback/tracking</Text>
                </View>
                <Switch
                  value={settings.include_qr}
                  onValueChange={(v) => updateSetting('include_qr', v)}
                  trackColor={{ false: '#767577', true: '#3B82F6' }}
                />
              </View>
            </View>
          </View>

          {/* Paper Size */}
          <View className="mt-6">
            <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Paper Size</Text>
            <View className="flex-row gap-3">
              {(['58mm', '80mm'] as const).map((size) => (
                <TouchableOpacity
                  key={size}
                  onPress={() => updateSetting('paper_size', size)}
                  className={`flex-1 py-4 rounded-xl items-center ${settings.paper_size === size ? 'bg-blue-500' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}
                >
                  <Icon name="newspaper" size={24} color={settings.paper_size === size ? 'white' : isDark ? '#94A3B8' : '#64748B'} />
                  <Text className={`mt-2 font-medium ${settings.paper_size === size ? 'text-white' : isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    {size}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Instructions */}
          <View className="mt-6">
            <Text className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>Instructions</Text>
            <View className={`p-4 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
              <View className="flex-row items-start mb-3">
                <View className="w-6 h-6 rounded-full bg-blue-500 items-center justify-center mr-3">
                  <Text className="text-white text-xs font-bold">1</Text>
                </View>
                <Text className={`flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Turn on your thermal printer and enable Bluetooth</Text>
              </View>
              <View className="flex-row items-start mb-3">
                <View className="w-6 h-6 rounded-full bg-blue-500 items-center justify-center mr-3">
                  <Text className="text-white text-xs font-bold">2</Text>
                </View>
                <Text className={`flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Tap "Scan for Printers" to find available devices</Text>
              </View>
              <View className="flex-row items-start mb-3">
                <View className="w-6 h-6 rounded-full bg-blue-500 items-center justify-center mr-3">
                  <Text className="text-white text-xs font-bold">3</Text>
                </View>
                <Text className={`flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Select your printer from the list to connect</Text>
              </View>
              <View className="flex-row items-start">
                <View className="w-6 h-6 rounded-full bg-blue-500 items-center justify-center mr-3">
                  <Text className="text-white text-xs font-bold">4</Text>
                </View>
                <Text className={`flex-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Print a test page to verify the connection</Text>
              </View>
            </View>
          </View>

          <View className="h-8" />
        </View>
      </ScrollView>

      {/* Device List Modal */}
      <Modal visible={showDeviceList} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className={`rounded-t-3xl ${isDark ? 'bg-slate-800' : 'bg-white'}`} style={{ maxHeight: '70%' }}>
            <View className="flex-row items-center justify-between p-4 border-b border-slate-700">
              <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Available Printers</Text>
              <TouchableOpacity onPress={() => setShowDeviceList(false)}>
                <Icon name="close" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
              </TouchableOpacity>
            </View>

            <ScrollView className="p-4">
              {isScanning ? (
                <View className="py-12 items-center">
                  <ActivityIndicator size="large" color="#3B82F6" />
                  <Text className={`mt-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Scanning for devices...</Text>
                </View>
              ) : availablePrinters.length === 0 ? (
                <View className="py-12 items-center">
                  <Icon name="bluetooth-outline" size={48} color={isDark ? '#64748B' : '#94A3B8'} />
                  <Text className={`mt-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No printers found</Text>
                  <TouchableOpacity onPress={scanForPrinters} className="mt-4">
                    <Text className="text-blue-500 font-medium">Scan Again</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                availablePrinters.map((printer) => (
                  <TouchableOpacity
                    key={printer.id}
                    onPress={() => connectToPrinter(printer)}
                    disabled={isConnecting === printer.id}
                    className={`flex-row items-center p-4 mb-3 rounded-xl ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}
                  >
                    <View className={`w-12 h-12 rounded-lg items-center justify-center ${isDark ? 'bg-slate-600' : 'bg-slate-200'}`}>
                      <Icon name="print" size={24} color={isDark ? '#94A3B8' : '#64748B'} />
                    </View>
                    <View className="flex-1 ml-3">
                      <Text className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{printer.name}</Text>
                      <Text className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{printer.address}</Text>
                    </View>
                    {printer.signal && (
                      <View className="items-center mr-3">
                        <Icon name="wifi" size={18} color={getSignalColor(printer.signal)} />
                        <Text className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{printer.signal}%</Text>
                      </View>
                    )}
                    {isConnecting === printer.id ? (
                      <ActivityIndicator color="#3B82F6" />
                    ) : (
                      <Icon name="chevron-forward" size={20} color={isDark ? '#64748B' : '#94A3B8'} />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

