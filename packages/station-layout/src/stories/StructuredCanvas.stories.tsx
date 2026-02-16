import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { StructuredCanvas, DEFAULT_PRICING_ZONES } from '../KonvaCanvas';
import { StationKind, type Station } from '@mot/types';

/**
 * StructuredCanvas - Theatre-style row-based seating layout
 *
 * This component renders stations organized in sections and rows,
 * similar to movie theatre or concert hall seating arrangements.
 *
 * **Features:**
 * - Automatic row and section organization
 * - Pricing zone visualization with color coding
 * - Bulk seat selection (Shift+Click)
 * - Pathway/aisle indicators
 * - Booking status display (available, booked, disabled)
 * - Screen/stage indicator at top
 * - Legend with pricing information
 */

// Generate theatre-style seating
function createTheatreSeating(
  sections: { name: string; rows: number; seatsPerRow: number }[]
): Station[] {
  const stations: Station[] = [];
  let id = 1;
  const rowLabels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  sections.forEach((section) => {
    for (let row = 0; row < section.rows; row++) {
      for (let col = 0; col < section.seatsPerRow; col++) {
        stations.push({
          id: id++,
          business_id: 1,
          branch_id: 1,
          label: `${rowLabels[row]}${col + 1}`,
          kind: StationKind.SEAT,
          capacity: 1,
          area_id: 1,
          section_name: section.name,
          row_label: rowLabels[row],
          col_number: col + 1,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    }
  });

  return stations;
}

const meta: Meta<typeof StructuredCanvas> = {
  title: 'Konva/StructuredCanvas',
  component: StructuredCanvas,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'A structured theatre-style canvas for row-based seating. Supports sections, pricing zones, pathways, and bulk selection.',
      },
    },
  },
  argTypes: {
    width: { control: { type: 'range', min: 400, max: 1600, step: 100 } },
    height: { control: { type: 'range', min: 300, max: 1000, step: 100 } },
    showPricingZones: { control: 'boolean' },
    showPathways: { control: 'boolean' },
    enableBulkSelect: { control: 'boolean' },
    enableEditing: { control: 'boolean' },
    basePrice: { control: { type: 'range', min: 50, max: 500, step: 10 } },
  },
  decorators: [
    (Story) => (
      <div style={{ padding: '20px', background: '#111827', minHeight: '100vh' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof StructuredCanvas>;

const theatreSeating = createTheatreSeating([
  { name: 'VIP Section', rows: 2, seatsPerRow: 8 },
  { name: 'Main Floor', rows: 5, seatsPerRow: 12 },
  { name: 'Economy', rows: 3, seatsPerRow: 14 },
]);

/** Cinema-style seating with pricing zones */
export const CinemaHall: Story = {
  args: {
    stations: theatreSeating,
    width: 900,
    height: 700,
    showPricingZones: true,
    showPathways: true,
    pathwayAfterRows: ['B', 'G'],
    enableBulkSelect: true,
    enableEditing: false,
    basePrice: 150,
  },
};

/** Interactive booking simulation */
export const BookingSimulation: Story = {
  render: () => {
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [bookedIds, setBookedIds] = useState<number[]>([3, 4, 15, 16, 17, 25, 26]);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const handleSelect = (id: number) => {
      if (bookedIds.includes(id)) return;
      setSelectedId(id);
    };

    const handleMultiSelect = (ids: number[]) => {
      setSelectedIds(ids.filter(id => !bookedIds.includes(id)));
    };

    const handleBook = () => {
      if (selectedIds.length > 0) {
        setBookedIds([...bookedIds, ...selectedIds]);
        setSelectedIds([]);
      } else if (selectedId && !bookedIds.includes(selectedId)) {
        setBookedIds([...bookedIds, selectedId]);
        setSelectedId(null);
      }
    };

    return (
      <div>
        <div style={{ marginBottom: '16px', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <button
            onClick={handleBook}
            disabled={!selectedId && selectedIds.length === 0}
            style={{
              padding: '10px 20px',
              borderRadius: '6px',
              border: 'none',
              background: selectedId || selectedIds.length > 0 ? '#22c55e' : '#4b5563',
              color: '#fff',
              cursor: selectedId || selectedIds.length > 0 ? 'pointer' : 'not-allowed',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >
            Book Selected ({selectedIds.length || (selectedId ? 1 : 0)} seats)
          </button>
          <span style={{ color: '#9ca3af', fontSize: '14px' }}>
            Hold Shift and click to multi-select seats
          </span>
        </div>
        <StructuredCanvas
          stations={theatreSeating}
          width={900}
          height={650}
          showPricingZones={true}
          showPathways={true}
          pathwayAfterRows={['B', 'G']}
          enableBulkSelect={true}
          selectedStationId={selectedId}
          selectedStationIds={selectedIds}
          bookedStationIds={bookedIds}
          onStationSelect={handleSelect}
          onMultiSelect={handleMultiSelect}
          basePrice={150}
        />
      </div>
    );
  },
};

/** Pricing zones comparison */
export const PricingZonesComparison: Story = {
  render: () => {
    const [showZones, setShowZones] = useState(true);
    const [basePrice, setBasePrice] = useState(100);

    return (
      <div>
        <div style={{ marginBottom: '16px', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <label style={{ color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="checkbox"
              checked={showZones}
              onChange={(e) => setShowZones(e.target.checked)}
            />
            Show Pricing Zones
          </label>
          <label style={{ color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
            Base Price: ${basePrice}
            <input
              type="range"
              min={50}
              max={300}
              value={basePrice}
              onChange={(e) => setBasePrice(Number(e.target.value))}
              style={{ width: '150px' }}
            />
          </label>
        </div>
        <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
          {Object.entries(DEFAULT_PRICING_ZONES).map(([key, zone]) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: 16, height: 16, borderRadius: '50%', background: zone.color }} />
              <span style={{ color: '#d1d5db', fontSize: '13px' }}>
                {zone.name}: ${Math.round(basePrice * zone.priceMultiplier)}
              </span>
            </div>
          ))}
        </div>
        <StructuredCanvas
          stations={theatreSeating}
          width={900}
          height={600}
          showPricingZones={showZones}
          showPathways={true}
          pathwayAfterRows={['B', 'G']}
          basePrice={basePrice}
        />
      </div>
    );
  },
};

/** Simple small venue */
export const SmallVenue: Story = {
  args: {
    stations: createTheatreSeating([
      { name: 'Front Row', rows: 1, seatsPerRow: 6 },
      { name: 'General', rows: 3, seatsPerRow: 8 },
    ]),
    width: 600,
    height: 400,
    showPricingZones: true,
    showPathways: false,
    enableBulkSelect: false,
    basePrice: 50,
  },
};

/** Large concert hall */
export const ConcertHall: Story = {
  args: {
    stations: createTheatreSeating([
      { name: 'VIP Front', rows: 2, seatsPerRow: 10 },
      { name: 'Premium', rows: 4, seatsPerRow: 14 },
      { name: 'Balcony Left', rows: 3, seatsPerRow: 8 },
      { name: 'Balcony Right', rows: 3, seatsPerRow: 8 },
      { name: 'Upper Tier', rows: 5, seatsPerRow: 16 },
    ]),
    width: 1100,
    height: 800,
    showPricingZones: true,
    showPathways: true,
    pathwayAfterRows: ['B', 'F', 'I', 'L'],
    enableBulkSelect: true,
    basePrice: 200,
  },
};

