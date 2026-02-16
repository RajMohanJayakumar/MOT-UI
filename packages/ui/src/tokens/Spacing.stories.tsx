import type { Meta, StoryObj } from '@storybook/react';
import { spacing, boxShadow, borderRadius, componentSpacing } from './spacing';

const meta: Meta = {
  title: 'UI Foundation/Tokens/Spacing',
  parameters: {
    layout: 'padded',
  },
};

export default meta;

/**
 * Spacing Scale Story
 */
export const SpacingScale: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Spacing Scale (4px base unit)</h2>
      
      <div className="space-y-4">
        {Object.entries(spacing).slice(0, 20).map(([key, value]) => (
          <div key={key} className="flex items-center space-x-4">
            <div className="w-16 text-sm font-mono text-text-muted">{key}</div>
            <div className="w-24 text-sm text-text-muted">{value}</div>
            <div
              className="bg-blue-500 h-8"
              style={{ width: value }}
            />
          </div>
        ))}
      </div>
    </div>
  ),
};

/**
 * Component Spacing Story
 */
export const ComponentSpacing: StoryObj = {
  render: () => (
    <div className="space-y-12">
      <div>
        <h2 className="text-2xl font-bold mb-6">Card Padding</h2>
        <div className="grid grid-cols-3 gap-6">
          <div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200" style={{ padding: componentSpacing.card.sm }}>
              <div className="bg-blue-100 rounded">Small (16px)</div>
            </div>
            <code className="text-xs text-text-muted block mt-2">card.sm - {componentSpacing.card.sm}</code>
          </div>
          <div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200" style={{ padding: componentSpacing.card.md }}>
              <div className="bg-blue-100 rounded">Medium (24px)</div>
            </div>
            <code className="text-xs text-text-muted block mt-2">card.md - {componentSpacing.card.md}</code>
          </div>
          <div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200" style={{ padding: componentSpacing.card.lg }}>
              <div className="bg-blue-100 rounded">Large (32px)</div>
            </div>
            <code className="text-xs text-text-muted block mt-2">card.lg - {componentSpacing.card.lg}</code>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6">Button Padding</h2>
        <div className="flex items-center space-x-6">
          <button
            className="bg-button-primary text-text rounded-md font-semibold"
            style={{
              paddingLeft: componentSpacing.button.sm.x,
              paddingRight: componentSpacing.button.sm.x,
              paddingTop: componentSpacing.button.sm.y,
              paddingBottom: componentSpacing.button.sm.y,
            }}
          >
            Small Button
          </button>
          <button
            className="bg-button-primary text-text rounded-md font-semibold"
            style={{
              paddingLeft: componentSpacing.button.md.x,
              paddingRight: componentSpacing.button.md.x,
              paddingTop: componentSpacing.button.md.y,
              paddingBottom: componentSpacing.button.md.y,
            }}
          >
            Medium Button
          </button>
          <button
            className="bg-button-primary text-text rounded-md font-semibold"
            style={{
              paddingLeft: componentSpacing.button.lg.x,
              paddingRight: componentSpacing.button.lg.x,
              paddingTop: componentSpacing.button.lg.y,
              paddingBottom: componentSpacing.button.lg.y,
            }}
          >
            Large Button
          </button>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6">Grid Gap</h2>
        <div className="space-y-6">
          <div>
            <div className="grid grid-cols-4" style={{ gap: componentSpacing.grid.sm }}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-blue-100 h-16 rounded" />
              ))}
            </div>
            <code className="text-xs text-text-muted block mt-2">grid.sm - {componentSpacing.grid.sm}</code>
          </div>
          <div>
            <div className="grid grid-cols-4" style={{ gap: componentSpacing.grid.md }}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-blue-100 h-16 rounded" />
              ))}
            </div>
            <code className="text-xs text-text-muted block mt-2">grid.md - {componentSpacing.grid.md}</code>
          </div>
          <div>
            <div className="grid grid-cols-4" style={{ gap: componentSpacing.grid.lg }}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-blue-100 h-16 rounded" />
              ))}
            </div>
            <code className="text-xs text-text-muted block mt-2">grid.lg - {componentSpacing.grid.lg}</code>
          </div>
        </div>
      </div>
    </div>
  ),
};

/**
 * Border Radius Story
 */
export const BorderRadius: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Border Radius</h2>
      
      <div className="grid grid-cols-4 gap-6">
        {Object.entries(borderRadius).map(([key, value]) => (
          <div key={key} className="space-y-2">
            <div
              className="bg-blue-500 h-24 w-full"
              style={{ borderRadius: value }}
            />
            <div className="text-sm">
              <div className="font-semibold">{key}</div>
              <code className="text-xs text-text-muted">{value}</code>
            </div>
          </div>
        ))}
      </div>
    </div>
  ),
};

/**
 * Shadows Story
 */
export const Shadows: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Box Shadows</h2>
      
      <div className="grid grid-cols-3 gap-8">
        {Object.entries(boxShadow).map(([key, value]) => (
          <div key={key} className="space-y-2">
            <div
              className="bg-white h-32 rounded-lg flex items-center justify-center"
              style={{ boxShadow: value }}
            >
              <span className="text-text-muted font-medium">{key}</span>
            </div>
            <code className="text-xs text-text-muted block">{value}</code>
          </div>
        ))}
      </div>
    </div>
  ),
};

/**
 * Complete Example Story
 */
export const CompleteExample: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Complete Spacing Example</h2>
      
      {/* Card with proper spacing */}
      <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
        <div>
          <h3 className="text-xl font-semibold mb-2">Metric Card</h3>
          <p className="text-text-muted">Demonstrating component spacing patterns</p>
        </div>

        {/* Grid with gap */}
        <div className="grid grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-text">
            <div className="text-sm opacity-90 mb-2">Total Revenue</div>
            <div className="text-3xl font-bold">$12,450</div>
            <div className="text-sm opacity-75 mt-2">+12.5% from last month</div>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-text">
            <div className="text-sm opacity-90 mb-2">Active Users</div>
            <div className="text-3xl font-bold">1,234</div>
            <div className="text-sm opacity-75 mt-2">+8.2% from last month</div>
          </div>
        </div>

        {/* Button group with inline spacing */}
        <div className="flex items-center space-x-4">
          <button className="px-6 py-2 bg-button-primary text-text rounded-md font-semibold hover:bg-button-primary-hover transition-colors">
            Primary Action
          </button>
          <button className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md font-semibold hover:bg-gray-300 transition-colors">
            Secondary Action
          </button>
        </div>

        {/* Stack spacing */}
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <span className="font-medium">Item 1</span>
            <span className="text-text-muted">$100</span>
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <span className="font-medium">Item 2</span>
            <span className="text-text-muted">$200</span>
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <span className="font-medium">Item 3</span>
            <span className="text-text-muted">$300</span>
          </div>
        </div>
      </div>
    </div>
  ),
};

