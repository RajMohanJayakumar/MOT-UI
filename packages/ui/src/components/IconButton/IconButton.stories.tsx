import type { Meta, StoryObj } from '@storybook/react';
import { IconButton } from './IconButton';

// Example icons
const HeartIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const TrashIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const PlusIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const EditIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);

const meta = {
  title: 'UI/IconButton',
  component: IconButton,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Circular button optimized for icon-only actions with accessibility support.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'outline', 'secondary', 'ghost'],
      description: 'Visual style variant',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Button size',
    },
    loading: {
      control: 'boolean',
      description: 'Loading state',
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    icon: <HeartIcon />,
    'aria-label': 'Like',
  },
};

export const Destructive: Story = {
  args: {
    icon: <TrashIcon />,
    'aria-label': 'Delete',
    variant: 'destructive',
  },
};

export const Outline: Story = {
  args: {
    icon: <EditIcon />,
    'aria-label': 'Edit',
    variant: 'outline',
  },
};

export const Secondary: Story = {
  args: {
    icon: <PlusIcon />,
    'aria-label': 'Add',
    variant: 'secondary',
  },
};

export const Ghost: Story = {
  args: {
    icon: <HeartIcon />,
    'aria-label': 'Like',
    variant: 'ghost',
  },
};

export const Small: Story = {
  args: {
    icon: <HeartIcon />,
    'aria-label': 'Like',
    size: 'sm',
  },
};

export const Medium: Story = {
  args: {
    icon: <HeartIcon />,
    'aria-label': 'Like',
    size: 'md',
  },
};

export const Large: Story = {
  args: {
    icon: <HeartIcon />,
    'aria-label': 'Like',
    size: 'lg',
  },
};

export const Loading: Story = {
  args: {
    icon: <HeartIcon />,
    'aria-label': 'Like',
    loading: true,
  },
};

export const Disabled: Story = {
  args: {
    icon: <HeartIcon />,
    'aria-label': 'Like',
    disabled: true,
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex gap-4">
      <IconButton icon={<HeartIcon />} aria-label="Default" variant="default" />
      <IconButton icon={<TrashIcon />} aria-label="Destructive" variant="destructive" />
      <IconButton icon={<EditIcon />} aria-label="Outline" variant="outline" />
      <IconButton icon={<PlusIcon />} aria-label="Secondary" variant="secondary" />
      <IconButton icon={<HeartIcon />} aria-label="Ghost" variant="ghost" />
    </div>
  ),
};

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <IconButton icon={<HeartIcon />} aria-label="Small" size="sm" />
      <IconButton icon={<HeartIcon />} aria-label="Medium" size="md" />
      <IconButton icon={<HeartIcon />} aria-label="Large" size="lg" />
    </div>
  ),
};

