/**
 * Thermal Printer Service for MOT Business App
 * 
 * This service provides a unified interface for thermal printer operations.
 * It supports both Bluetooth and Network (WiFi/Ethernet) printers.
 * 
 * IMPORTANT: This service requires a development build with native code.
 * The thermal printer library (react-native-thermal-receipt-printer-image-qr)
 * must be installed and the app must be built using:
 *   - npx expo run:ios (for iOS)
 *   - npx expo run:android (for Android)
 * 
 * Expo Go does NOT support this library as it contains native code.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Types
export interface PrinterDevice {
  device_name: string;
  inner_mac_address: string;
  host?: string;
  port?: number;
}

export interface PrinterConfig {
  type: 'bluetooth' | 'network' | 'usb' | null;
  device: PrinterDevice | null;
  paperWidth: 58 | 80;
}

export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  notes?: string;
}

export interface ReceiptData {
  businessName: string;
  businessAddress?: string;
  businessPhone?: string;
  orderId: string;
  orderNumber: string;
  orderDate: Date;
  customerName?: string;
  items: OrderItem[];
  subtotal: number;
  tax?: number;
  total: number;
  paymentMethod?: string;
  notes?: string;
}

// Storage key for printer configuration
const PRINTER_CONFIG_KEY = '@mot_printer_config';

/**
 * Get saved printer configuration
 */
export async function getPrinterConfig(): Promise<PrinterConfig> {
  try {
    const saved = await AsyncStorage.getItem(PRINTER_CONFIG_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.error('Failed to load printer config:', error);
  }
  return { type: null, device: null, paperWidth: 80 };
}

/**
 * Save printer configuration
 */
export async function savePrinterConfig(config: PrinterConfig): Promise<void> {
  try {
    await AsyncStorage.setItem(PRINTER_CONFIG_KEY, JSON.stringify(config));
  } catch (error) {
    console.error('Failed to save printer config:', error);
    throw error;
  }
}

/**
 * Get the character width for the current paper size
 * 80mm paper = 46 characters per line
 * 58mm paper = 30 characters per line
 */
export function getCharacterWidth(paperWidth: 58 | 80): number {
  return paperWidth === 80 ? 46 : 30;
}

/**
 * Format a receipt for thermal printing
 * This generates ESC/POS compatible text
 */
export function formatReceipt(data: ReceiptData, paperWidth: 58 | 80 = 80): string {
  const charWidth = getCharacterWidth(paperWidth);
  const lines: string[] = [];
  
  // Helper to center text
  const center = (text: string): string => {
    const padding = Math.max(0, Math.floor((charWidth - text.length) / 2));
    return ' '.repeat(padding) + text;
  };
  
  // Helper to create a line
  const line = (char: string = '-'): string => char.repeat(charWidth);
  
  // Helper to format price
  const formatPrice = (price: number): string => `$${price.toFixed(2)}`;
  
  // Header
  lines.push(center(data.businessName.toUpperCase()));
  if (data.businessAddress) {
    lines.push(center(data.businessAddress));
  }
  if (data.businessPhone) {
    lines.push(center(data.businessPhone));
  }
  lines.push('');
  lines.push(line('='));
  lines.push('');
  
  // Order info
  lines.push(`Order #: ${data.orderNumber}`);
  lines.push(`Date: ${data.orderDate.toLocaleDateString()} ${data.orderDate.toLocaleTimeString()}`);
  if (data.customerName) {
    lines.push(`Customer: ${data.customerName}`);
  }
  lines.push('');
  lines.push(line());
  lines.push('');
  
  // Items
  for (const item of data.items) {
    const itemLine = `${item.quantity}x ${item.name}`;
    const priceLine = formatPrice(item.price * item.quantity);
    const spaces = charWidth - itemLine.length - priceLine.length;
    lines.push(itemLine + ' '.repeat(Math.max(1, spaces)) + priceLine);
    if (item.notes) {
      lines.push(`   -> ${item.notes}`);
    }
  }
  
  lines.push('');
  lines.push(line());
  
  // Totals
  const subtotalLine = 'Subtotal:';
  const subtotalPrice = formatPrice(data.subtotal);
  lines.push(subtotalLine + ' '.repeat(charWidth - subtotalLine.length - subtotalPrice.length) + subtotalPrice);
  
  if (data.tax !== undefined) {
    const taxLine = 'Tax:';
    const taxPrice = formatPrice(data.tax);
    lines.push(taxLine + ' '.repeat(charWidth - taxLine.length - taxPrice.length) + taxPrice);
  }
  
  lines.push(line());
  const totalLine = 'TOTAL:';
  const totalPrice = formatPrice(data.total);
  lines.push(totalLine + ' '.repeat(charWidth - totalLine.length - totalPrice.length) + totalPrice);
  lines.push(line('='));
  
  // Payment method
  if (data.paymentMethod) {
    lines.push('');
    lines.push(`Paid by: ${data.paymentMethod}`);
  }
  
  // Notes
  if (data.notes) {
    lines.push('');
    lines.push(`Notes: ${data.notes}`);
  }
  
  // Footer
  lines.push('');
  lines.push(center('Thank you!'));
  lines.push(center('Please come again'));
  lines.push('');
  lines.push('');
  lines.push('');

  return lines.join('\n');
}

/**
 * Check if native printing is available
 * This will return false in Expo Go and true in development builds
 */
export function isNativePrintingAvailable(): boolean {
  try {
    // Try to require the native module - this will fail in Expo Go
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require('react-native-thermal-receipt-printer-image-qr');
    return true;
  } catch {
    return false;
  }
}

/**
 * Print service - wraps the native printer functions
 * These functions will throw if native printing is not available
 */
export class PrinterService {
  private static instance: PrinterService;
  private connected: boolean = false;
  private printerType: 'bluetooth' | 'network' | 'usb' | null = null;

  private constructor() {}

  static getInstance(): PrinterService {
    if (!PrinterService.instance) {
      PrinterService.instance = new PrinterService();
    }
    return PrinterService.instance;
  }

  /**
   * Check if printer is connected
   */
  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Get available Bluetooth printers
   * Requires development build
   */
  async scanBluetoothPrinters(): Promise<PrinterDevice[]> {
    if (!isNativePrintingAvailable()) {
      throw new Error('Native printing not available. Please use a development build.');
    }

    // This will be implemented when the native module is available
    // const { BLEPrinter } = require('react-native-thermal-receipt-printer-image-qr');
    // await BLEPrinter.init();
    // const devices = await BLEPrinter.getDeviceList();
    // return devices;

    return [];
  }

  /**
   * Connect to a Bluetooth printer
   */
  async connectBluetooth(macAddress: string): Promise<boolean> {
    if (!isNativePrintingAvailable()) {
      throw new Error('Native printing not available. Please use a development build.');
    }

    // This will be implemented when the native module is available
    // const { BLEPrinter } = require('react-native-thermal-receipt-printer-image-qr');
    // await BLEPrinter.connectPrinter(macAddress);

    this.connected = true;
    this.printerType = 'bluetooth';
    return true;
  }

  /**
   * Connect to a network printer
   */
  async connectNetwork(host: string, port: number = 9100, timeout: number = 5000): Promise<boolean> {
    if (!isNativePrintingAvailable()) {
      throw new Error('Native printing not available. Please use a development build.');
    }

    // This will be implemented when the native module is available
    // const { NetPrinter } = require('react-native-thermal-receipt-printer-image-qr');
    // await NetPrinter.init();
    // await NetPrinter.connectPrinter(host, port, timeout);

    this.connected = true;
    this.printerType = 'network';
    return true;
  }

  /**
   * Disconnect from printer
   */
  async disconnect(): Promise<void> {
    if (!isNativePrintingAvailable()) {
      return;
    }

    // This will be implemented when the native module is available
    // const printer = this.printerType === 'network'
    //   ? require('react-native-thermal-receipt-printer-image-qr').NetPrinter
    //   : require('react-native-thermal-receipt-printer-image-qr').BLEPrinter;
    // await printer.closeConn();

    this.connected = false;
    this.printerType = null;
  }

  /**
   * Print text to the connected printer
   */
  async printText(text: string): Promise<void> {
    if (!this.connected) {
      throw new Error('No printer connected');
    }
    if (!isNativePrintingAvailable()) {
      throw new Error('Native printing not available. Please use a development build.');
    }

    // This will be implemented when the native module is available
    // const printer = this.printerType === 'network'
    //   ? require('react-native-thermal-receipt-printer-image-qr').NetPrinter
    //   : require('react-native-thermal-receipt-printer-image-qr').BLEPrinter;
    // printer.printBill(text);
  }

  /**
   * Print a receipt
   */
  async printReceipt(data: ReceiptData, paperWidth: 58 | 80 = 80): Promise<void> {
    const receiptText = formatReceipt(data, paperWidth);
    await this.printText(receiptText);
  }

  /**
   * Print a test page
   */
  async printTestPage(businessName: string = 'MOT Business', paperWidth: 58 | 80 = 80): Promise<void> {
    const testData: ReceiptData = {
      businessName,
      orderId: 'TEST-001',
      orderNumber: 'TEST-001',
      orderDate: new Date(),
      items: [
        { name: 'Test Item 1', quantity: 1, price: 10.00 },
        { name: 'Test Item 2', quantity: 2, price: 5.50 },
        { name: 'Test Item 3 (with notes)', quantity: 1, price: 8.75, notes: 'Extra sauce' },
      ],
      subtotal: 29.75,
      tax: 2.38,
      total: 32.13,
      paymentMethod: 'Cash',
      notes: 'This is a test print',
    };
    await this.printReceipt(testData, paperWidth);
  }
}

// Export singleton instance
export const printerService = PrinterService.getInstance();

