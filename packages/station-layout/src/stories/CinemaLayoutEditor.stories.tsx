import type { Meta, StoryObj } from '@storybook/react';
import { useState, useCallback } from 'react';
import { CinemaLayoutEditor, CinemaSeat, CinemaLayoutData } from '../CinemaLayoutEditor';

const meta: Meta<typeof CinemaLayoutEditor> = {
  title: 'Cinema/Layout Editor',
  component: CinemaLayoutEditor,
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#0a0a0a' },
      ],
    },
  },
  tags: ['autodocs'],
  argTypes: {
    width: {
      control: { type: 'range', min: 600, max: 1400, step: 50 },
      description: 'Canvas width in pixels',
    },
    height: {
      control: { type: 'range', min: 400, max: 1000, step: 50 },
      description: 'Canvas height in pixels',
    },
    editable: {
      control: 'boolean',
      description: 'Enable/disable edit mode',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Default cinema layout with full editing capabilities.
 * - Click seats to select them (Shift+click for multi-select)
 * - Use the toolbar to switch between modes:
 *   - **Select**: Select seats for booking
 *   - **Add**: Add new seats (coming soon)
 *   - **Remove**: Click seats to remove them
 *   - **Change Type**: Change seat type to Standard, D-BOX, Wheelchair, or Unavailable
 * - Zoom with mouse wheel or the zoom buttons
 * - Drag the canvas to pan
 */
export const Default: Story = {
  args: {
    width: 900,
    height: 700,
    editable: true,
  },
};

/**
 * View-only mode for customer booking interface.
 * The toolbar is hidden and seats can only be selected, not modified.
 */
export const ViewOnly: Story = {
  args: {
    width: 900,
    height: 700,
    editable: false,
  },
};

/**
 * Interactive booking simulation with some seats already occupied.
 * Selected seats are shown in green.
 */
export const BookingSimulation: Story = {
  render: () => {
    const [selectedSeats, setSelectedSeats] = useState<CinemaSeat[]>([]);

    // Simulate some occupied seats
    const occupiedSeats = [
      'AA-5', 'AA-6', 'AA-7',
      'BB-10', 'BB-11', 'BB-12', 'BB-13',
      'C-8', 'C-9', 'C-10',
      'H-10', 'H-11', 'H-12',
      'O-8', 'O-9', 'O-10', 'O-11', 'O-12',
      'P-6', 'P-7', 'P-8', 'P-9', 'P-10',
    ];

    const handleSeatSelect = useCallback((seats: CinemaSeat[]) => {
      setSelectedSeats(seats);
    }, []);

    const totalPrice = selectedSeats.reduce((sum, seat) => {
      const price = seat.type === 'dbox' ? 25 : (seat.type === 'wheelchair' ? 15 : 18);
      return sum + price;
    }, 0);

    return (
      <div style={{ padding: 20 }}>
        <div style={{
          marginBottom: 16,
          padding: 16,
          background: '#1f2937',
          borderRadius: 8,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div>
            <h3 style={{ color: '#fff', margin: 0 }}>Movie Booking</h3>
            <p style={{ color: '#9ca3af', margin: '8px 0 0', fontSize: 14 }}>
              Click on available seats to select them. Shift+click for multiple selection.
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#9ca3af', fontSize: 12 }}>
              {selectedSeats.length} seat{selectedSeats.length !== 1 ? 's' : ''} selected
            </div>
            <div style={{ color: '#22c55e', fontSize: 24, fontWeight: 'bold' }}>
              ${totalPrice.toFixed(2)}
            </div>
          </div>
        </div>

        <CinemaLayoutEditor
          width={900}
          height={650}
          editable={false}
          occupiedSeats={occupiedSeats}
          onSeatSelect={handleSeatSelect}
        />

        {selectedSeats.length > 0 && (
          <button style={{
            width: '100%',
            marginTop: 16,
            padding: '16px 24px',
            background: '#22c55e',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 18,
            fontWeight: 'bold',
            cursor: 'pointer',
          }}>
            Proceed to Checkout - ${totalPrice.toFixed(2)}
          </button>
        )}
      </div>
    );
  },
};

/**
 * Full layout editor with all tools enabled.
 * Demonstrates the complete editing workflow for cinema managers.
 */
export const LayoutEditor: Story = {
  render: () => {
    const [layoutData, setLayoutData] = useState<CinemaLayoutData | undefined>();
    const [eventLog, setEventLog] = useState<string[]>([]);

    const handleLayoutChange = useCallback((data: CinemaLayoutData) => {
      setLayoutData(data);
      const totalSeats = data.sections.reduce((sum, section) =>
        sum + section.rows.reduce((rowSum, row) => rowSum + row.seats.length, 0), 0
      );
      setEventLog(prev => [`Layout updated: ${totalSeats} total seats`, ...prev.slice(0, 9)]);
    }, []);

    return (
      <div style={{ padding: 20, display: 'flex', gap: 16 }}>
        <div style={{ flex: 1 }}>
          <h2 style={{ color: '#fff', margin: '0 0 16px' }}>Cinema Layout Editor</h2>
          <p style={{ color: '#9ca3af', margin: '0 0 16px', fontSize: 14 }}>
            Use the toolbar to edit the layout:
          </p>
          <ul style={{ color: '#9ca3af', margin: '0 0 16px', paddingLeft: 20, fontSize: 14 }}>
            <li><strong>Select:</strong> Click seats to select them</li>
            <li><strong>Remove:</strong> Click seats to delete them</li>
            <li><strong>Change Type:</strong> Click seats to change their type</li>
            <li><strong>+ Add Row:</strong> Add a new row of seats</li>
          </ul>

          <CinemaLayoutEditor
            width={850}
            height={650}
            editable={true}
            onLayoutChange={handleLayoutChange}
          />
        </div>

        <div style={{ width: 250 }}>
          <h3 style={{ color: '#fff', margin: '0 0 12px' }}>Event Log</h3>
          <div style={{
            background: '#1f2937',
            borderRadius: 8,
            padding: 12,
            height: 300,
            overflow: 'auto',
          }}>
            {eventLog.length === 0 ? (
              <p style={{ color: '#6b7280', fontSize: 12, margin: 0 }}>
                Edit the layout to see events here...
              </p>
            ) : (
              eventLog.map((event, i) => (
                <div key={i} style={{
                  color: '#9ca3af',
                  fontSize: 12,
                  padding: '4px 0',
                  borderBottom: i < eventLog.length - 1 ? '1px solid #374151' : 'none',
                }}>
                  {event}
                </div>
              ))
            )}
          </div>

          {layoutData && (
            <div style={{ marginTop: 16 }}>
              <h4 style={{ color: '#fff', margin: '0 0 8px' }}>Layout Summary</h4>
              {layoutData.sections.map(section => (
                <div key={section.id} style={{
                  background: '#1f2937',
                  borderRadius: 6,
                  padding: 8,
                  marginBottom: 8,
                }}>
                  <div style={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}>
                    {section.name}
                  </div>
                  <div style={{ color: '#9ca3af', fontSize: 11 }}>
                    {section.rows.length} rows, {section.rows.reduce((s, r) => s + r.seats.length, 0)} seats
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  },
};

/**
 * Compact layout for smaller venues or mobile display.
 */
export const CompactLayout: Story = {
  args: {
    width: 600,
    height: 500,
    editable: true,
  },
};

/**
 * Large widescreen layout for big venues.
 */
export const WidescreenLayout: Story = {
  args: {
    width: 1200,
    height: 800,
    editable: true,
  },
};

