import type { Meta, StoryObj } from '@storybook/react';
import { typographyClasses } from './typography';

const meta: Meta = {
  title: 'UI Foundation/Tokens/Typography',
  parameters: {
    layout: 'padded',
  },
};

export default meta;

/**
 * Type Scale Story
 */
export const TypeScale: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Typography Scale</h2>
      
      <div className="space-y-6">
        <div>
          <div className={typographyClasses.displayLarge}>
            Display Large
          </div>
          <code className="text-xs text-text-muted">displayLarge - 48px/48px - Bold</code>
        </div>

        <div>
          <div className={typographyClasses.displayMedium}>
            Display Medium
          </div>
          <code className="text-xs text-text-muted">displayMedium - 36px/40px - Bold</code>
        </div>

        <div>
          <div className={typographyClasses.displaySmall}>
            Display Small
          </div>
          <code className="text-xs text-text-muted">displaySmall - 30px/36px - Semibold</code>
        </div>

        <div>
          <div className={typographyClasses.h1}>
            Heading 1
          </div>
          <code className="text-xs text-text-muted">h1 - 30px/36px - Bold</code>
        </div>

        <div>
          <div className={typographyClasses.h2}>
            Heading 2
          </div>
          <code className="text-xs text-text-muted">h2 - 24px/32px - Semibold</code>
        </div>

        <div>
          <div className={typographyClasses.h3}>
            Heading 3
          </div>
          <code className="text-xs text-text-muted">h3 - 20px/28px - Semibold</code>
        </div>

        <div>
          <div className={typographyClasses.h4}>
            Heading 4
          </div>
          <code className="text-xs text-text-muted">h4 - 18px/28px - Semibold</code>
        </div>

        <div>
          <div className={typographyClasses.h5}>
            Heading 5
          </div>
          <code className="text-xs text-text-muted">h5 - 16px/24px - Semibold</code>
        </div>

        <div>
          <div className={typographyClasses.h6}>
            Heading 6
          </div>
          <code className="text-xs text-text-muted">h6 - 14px/20px - Semibold</code>
        </div>
      </div>
    </div>
  ),
};

/**
 * Body Text Story
 */
export const BodyText: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Body Text Styles</h2>
      
      <div className="space-y-6">
        <div>
          <div className={typographyClasses.bodyLarge}>
            Body Large - The quick brown fox jumps over the lazy dog. This is a sample of body large text used for emphasis or introductory paragraphs.
          </div>
          <code className="text-xs text-text-muted">bodyLarge - 18px/28px - Regular</code>
        </div>

        <div>
          <div className={typographyClasses.body}>
            Body - The quick brown fox jumps over the lazy dog. This is the default body text used throughout the application for most content.
          </div>
          <code className="text-xs text-text-muted">body - 16px/24px - Regular</code>
        </div>

        <div>
          <div className={typographyClasses.bodySmall}>
            Body Small - The quick brown fox jumps over the lazy dog. This is smaller body text used for secondary information or captions.
          </div>
          <code className="text-xs text-text-muted">bodySmall - 14px/20px - Regular</code>
        </div>
      </div>
    </div>
  ),
};

/**
 * Labels and Buttons Story
 */
export const LabelsAndButtons: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Labels & Buttons</h2>
      
      <div className="space-y-6">
        <div>
          <div className={typographyClasses.label}>
            Label Text
          </div>
          <code className="text-xs text-text-muted">label - 14px/20px - Medium</code>
        </div>

        <div>
          <div className={typographyClasses.labelSmall}>
            Label Small
          </div>
          <code className="text-xs text-text-muted">labelSmall - 12px/16px - Medium</code>
        </div>

        <div>
          <button className={`px-6 py-2 bg-button-primary text-text rounded-md ${typographyClasses.button}`}>
            Button Text
          </button>
          <code className="text-xs text-text-muted block mt-2">button - 16px/24px - Semibold</code>
        </div>

        <div>
          <button className={`px-4 py-1.5 bg-button-primary text-text rounded-md ${typographyClasses.buttonSmall}`}>
            Button Small
          </button>
          <code className="text-xs text-text-muted block mt-2">buttonSmall - 14px/20px - Semibold</code>
        </div>
      </div>
    </div>
  ),
};

/**
 * Captions and Code Story
 */
export const CaptionsAndCode: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Captions & Code</h2>
      
      <div className="space-y-6">
        <div>
          <div className={typographyClasses.caption}>
            Caption text for images, tables, or supplementary information.
          </div>
          <code className="text-xs text-text-muted">caption - 14px/20px - Regular</code>
        </div>

        <div>
          <div className={typographyClasses.captionSmall}>
            Small caption for minimal supplementary text.
          </div>
          <code className="text-xs text-text-muted">captionSmall - 12px/16px - Regular</code>
        </div>

        <div>
          <div className={typographyClasses.code}>
            const greeting = &quot;Hello, World!&quot;;
          </div>
          <code className="text-xs text-text-muted">code - 14px/20px - Mono</code>
        </div>

        <div>
          <div className={typographyClasses.codeSmall}>
            npm install @mot/ui-foundation
          </div>
          <code className="text-xs text-text-muted">codeSmall - 12px/16px - Mono</code>
        </div>

        <div>
          <div className={typographyClasses.overline}>
            Overline Text
          </div>
          <code className="text-xs text-text-muted">overline - 12px/16px - Semibold - Uppercase</code>
        </div>
      </div>
    </div>
  ),
};

/**
 * Font Weights Story
 */
export const FontWeights: StoryObj = {
  render: () => (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold mb-6">Font Weights</h2>
      
      <div className="space-y-4">
        <div className="text-2xl font-light">
          Light (300) - The quick brown fox
        </div>
        <div className="text-2xl font-normal">
          Normal (400) - The quick brown fox
        </div>
        <div className="text-2xl font-medium">
          Medium (500) - The quick brown fox
        </div>
        <div className="text-2xl font-semibold">
          Semibold (600) - The quick brown fox
        </div>
        <div className="text-2xl font-bold">
          Bold (700) - The quick brown fox
        </div>
        <div className="text-2xl font-extrabold">
          Extrabold (800) - The quick brown fox
        </div>
      </div>
    </div>
  ),
};

/**
 * Complete Example Story
 */
export const CompleteExample: StoryObj = {
  render: () => (
    <div className="max-w-3xl space-y-6">
      <h1 className={typographyClasses.h1}>
        Premium Enterprise SaaS Design System
      </h1>
      
      <p className={typographyClasses.bodyLarge}>
        The MOT Platform uses a comprehensive typography system designed for clarity, 
        hierarchy, and professional presentation across all interfaces.
      </p>
      
      <h2 className={typographyClasses.h2}>
        Key Features
      </h2>
      
      <p className={typographyClasses.body}>
        Our typography system includes carefully selected font families, weights, and 
        sizes that work together to create a cohesive visual language. Each text style 
        has been optimized for readability and accessibility.
      </p>
      
      <h3 className={typographyClasses.h3}>
        Font Families
      </h3>
      
      <ul className={`${typographyClasses.body} space-y-2 list-disc list-inside`}>
        <li>Inter - Primary sans-serif for body text and UI</li>
        <li>Satoshi - Modern display font for headings</li>
        <li>Manrope - Rounded alternative for friendly interfaces</li>
        <li>JetBrains Mono - Monospace for code and data</li>
      </ul>
      
      <div className="bg-gray-100 p-4 rounded-lg">
        <code className={typographyClasses.code}>
          {`import { typographyClasses } from '@/ui-foundation/tokens';`}
        </code>
      </div>
      
      <p className={typographyClasses.caption}>
        Figure 1: Example of typography system usage in a typical content layout
      </p>
    </div>
  ),
};

