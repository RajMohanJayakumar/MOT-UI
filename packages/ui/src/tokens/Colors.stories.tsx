import type { Meta, StoryObj } from '@storybook/react';
import { colors, lightTheme, darkTheme, gradients } from './colors';

const meta: Meta = {
  title: 'UI Foundation/Tokens/Colors',
  parameters: {
    layout: 'padded',
  },
};

export default meta;

/**
 * Color Palette Story
 */
export const ColorPalette: StoryObj = {
  render: () => (
    <div className="space-y-12">
      <div>
        <h2 className="text-2xl font-bold mb-6">MOT Blue (Primary Brand Color)</h2>
        <div className="grid grid-cols-10 gap-2">
          {Object.entries(colors.motBlue).map(([shade, color]) => (
            <div key={shade} className="space-y-2">
              <div
                className="h-20 rounded-lg shadow-sm"
                style={{ backgroundColor: color }}
              />
              <div className="text-xs text-center">
                <div className="font-semibold">{shade}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6">Deep Navy (Backgrounds)</h2>
        <div className="grid grid-cols-10 gap-2">
          {Object.entries(colors.deepNavy).map(([shade, color]) => (
            <div key={shade} className="space-y-2">
              <div
                className="h-20 rounded-lg shadow-sm border border-gray-200"
                style={{ backgroundColor: color }}
              />
              <div className="text-xs text-center">
                <div className="font-semibold">{shade}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6">Success (Green)</h2>
        <div className="grid grid-cols-10 gap-2">
          {Object.entries(colors.success).map(([shade, color]) => (
            <div key={shade} className="space-y-2">
              <div
                className="h-20 rounded-lg shadow-sm"
                style={{ backgroundColor: color }}
              />
              <div className="text-xs text-center">
                <div className="font-semibold">{shade}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6">Warning (Amber)</h2>
        <div className="grid grid-cols-10 gap-2">
          {Object.entries(colors.warning).map(([shade, color]) => (
            <div key={shade} className="space-y-2">
              <div
                className="h-20 rounded-lg shadow-sm"
                style={{ backgroundColor: color }}
              />
              <div className="text-xs text-center">
                <div className="font-semibold">{shade}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6">Error (Red)</h2>
        <div className="grid grid-cols-10 gap-2">
          {Object.entries(colors.error).map(([shade, color]) => (
            <div key={shade} className="space-y-2">
              <div
                className="h-20 rounded-lg shadow-sm"
                style={{ backgroundColor: color }}
              />
              <div className="text-xs text-center">
                <div className="font-semibold">{shade}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-6">Info (Cyan)</h2>
        <div className="grid grid-cols-10 gap-2">
          {Object.entries(colors.info).map(([shade, color]) => (
            <div key={shade} className="space-y-2">
              <div
                className="h-20 rounded-lg shadow-sm"
                style={{ backgroundColor: color }}
              />
              <div className="text-xs text-center">
                <div className="font-semibold">{shade}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  ),
};

/**
 * Light Theme Story
 */
export const LightTheme: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">Light Theme Semantic Colors</h2>
      
      <div>
        <h3 className="text-lg font-semibold mb-4">Backgrounds</h3>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(lightTheme.background).map(([name, color]) => (
            <div key={name} className="space-y-2">
              <div
                className="h-24 rounded-lg shadow-sm border border-gray-200"
                style={{ backgroundColor: color }}
              />
              <div className="text-sm">
                <div className="font-semibold">{name}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-4">Text Colors</h3>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(lightTheme.text).map(([name, color]) => (
            <div key={name} className="space-y-2">
              <div className="h-24 rounded-lg shadow-sm border border-gray-200 flex items-center justify-center">
                <span style={{ color }} className="text-2xl font-bold">Aa</span>
              </div>
              <div className="text-sm">
                <div className="font-semibold">{name}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-4">Status Colors</h3>
        <div className="grid grid-cols-4 gap-4">
          {Object.entries(lightTheme.status).map(([name, color]) => (
            <div key={name} className="space-y-2">
              <div
                className="h-24 rounded-lg shadow-sm"
                style={{ backgroundColor: color }}
              />
              <div className="text-sm">
                <div className="font-semibold capitalize">{name}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  ),
};

/**
 * Dark Theme Story
 */
export const DarkTheme: StoryObj = {
  render: () => (
    <div className="bg-background p-8 rounded-lg space-y-8">
      <h2 className="text-2xl font-bold text-text">Dark Theme Semantic Colors</h2>
      
      <div>
        <h3 className="text-lg font-semibold mb-4 text-text">Backgrounds</h3>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(darkTheme.background).map(([name, color]) => (
            <div key={name} className="space-y-2">
              <div
                className="h-24 rounded-lg shadow-sm border border-border"
                style={{ backgroundColor: color }}
              />
              <div className="text-sm text-text">
                <div className="font-semibold">{name}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-4 text-text">Text Colors</h3>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(darkTheme.text).map(([name, color]) => (
            <div key={name} className="space-y-2">
              <div className="h-24 rounded-lg shadow-sm border border-border flex items-center justify-center bg-surface">
                <span style={{ color }} className="text-2xl font-bold">Aa</span>
              </div>
              <div className="text-sm text-text">
                <div className="font-semibold">{name}</div>
                <div className="text-text-muted">{color}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  ),
};

/**
 * Gradients Story
 */
export const Gradients: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">Gradient Presets</h2>
      
      <div className="grid grid-cols-2 gap-6">
        {Object.entries(gradients).map(([name, gradient]) => (
          <div key={name} className="space-y-2">
            <div
              className="h-32 rounded-lg shadow-lg"
              style={{ background: gradient }}
            />
            <div className="text-sm">
              <div className="font-semibold capitalize">{name}</div>
              <code className="text-xs text-text-muted">{gradient}</code>
            </div>
          </div>
        ))}
      </div>
    </div>
  ),
};

