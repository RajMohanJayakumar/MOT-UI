import type { Meta, StoryObj } from '@storybook/react';
import { useState, useRef } from 'react';
import { FlexibleCanvas, type FlexibleCanvasRef, type SeatStyle, SEAT_STYLES } from '../KonvaCanvas';
import { StationKind, type Station } from '@mot/types';

/**
 * FlexibleCanvas - Freeform drag-drop canvas for station layout
 *
 * This component uses react-konva to render a high-performance canvas
 * where stations can be freely positioned, resized, and rotated.
 *
 * **Features:**
 * - Drag-and-drop stations anywhere on canvas
 * - Resize stations using transform handles
 * - Collision detection prevents overlapping
 * - Grid snapping for precise positioning
 * - Undo/Redo support (Ctrl+Z / Ctrl+Shift+Z)
 * - Zoom and pan controls
 * - Multiple seat style rendering
 */

// Mock station data generator - creates Station objects for stories
function createMockStations(count: number, kinds: StationKind[] = [StationKind.SEAT]): Station[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    business_id: 1,
    branch_id: 1,
    label: `S${i + 1}`,
    kind: kinds[i % kinds.length],
    capacity: 1,
    area_id: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

const meta: Meta<typeof FlexibleCanvas> = {
  title: 'Konva/FlexibleCanvas',
  component: FlexibleCanvas,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'A freeform drag-drop canvas for positioning stations. Supports multiple station types, resize, rotation, and collision detection.',
      },
    },
  },
  argTypes: {
    width: { control: { type: 'range', min: 400, max: 1600, step: 100 } },
    height: { control: { type: 'range', min: 300, max: 1000, step: 100 } },
    showGrid: { control: 'boolean' },
    seatStyle: {
      control: 'select',
      options: Object.keys(SEAT_STYLES) as SeatStyle[],
    },
    enableResize: { control: 'boolean' },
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
type Story = StoryObj<typeof FlexibleCanvas>;

/** Basic canvas with seats */
export const Default: Story = {
  args: {
    stations: createMockStations(12, [StationKind.SEAT]),
    width: 800,
    height: 600,
    showGrid: true,
    seatStyle: 'standard',
    enableResize: true,
  },
};

/** Restaurant layout with tables and chairs */
export const RestaurantLayout: Story = {
  args: {
    stations: createMockStations(16, [StationKind.TABLE, StationKind.CHAIR, StationKind.CHAIR, StationKind.CHAIR, StationKind.CHAIR]),
    width: 1000,
    height: 700,
    showGrid: true,
    seatStyle: 'standard',
    enableResize: true,
  },
};

/** Bar with counters and stools */
export const BarLayout: Story = {
  args: {
    stations: [
      { id: 1, business_id: 1, branch_id: 1, label: 'Bar Counter', kind: StationKind.COUNTER, capacity: 1, area_id: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      ...createMockStations(8, [StationKind.CHAIR]).map((s, i) => ({ ...s, id: i + 2, label: `Stool ${i + 1}` })),
    ] as Station[],
    width: 900,
    height: 500,
    showGrid: true,
    seatStyle: 'stool',
    enableResize: true,
  },
};

/** Different seat styles showcase */
export const SeatStylesShowcase: Story = {
  render: () => {
    const [seatStyle, setSeatStyle] = useState<SeatStyle>('standard');
    const stations = createMockStations(6, [StationKind.SEAT]);

    return (
      <div>
        <div style={{ marginBottom: '16px', display: 'flex', gap: '8px' }}>
          {(Object.entries(SEAT_STYLES) as [SeatStyle, { name: string; icon: string }][]).map(([key, { name, icon }]) => (
            <button
              key={key}
              onClick={() => setSeatStyle(key)}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border: seatStyle === key ? '2px solid #3b82f6' : '1px solid #4b5563',
                background: seatStyle === key ? '#1e3a5f' : '#374151',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              {icon} {name}
            </button>
          ))}
        </div>
        <FlexibleCanvas
          stations={stations}
          width={800}
          height={500}
          showGrid={true}
          seatStyle={seatStyle}
          enableResize={true}
        />
      </div>
    );
  },
};

/** Interactive canvas with selection and callbacks */
export const InteractiveCanvas: Story = {
  render: () => {
    const canvasRef = useRef<FlexibleCanvasRef>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [log, setLog] = useState<string[]>([]);
    const stations = createMockStations(8, [StationKind.SEAT, StationKind.TABLE, StationKind.CHAIR, StationKind.COUNTER]);

    const addLog = (msg: string) => setLog(prev => [...prev.slice(-4), msg]);

    return (
      <div style={{ display: 'flex', gap: '20px' }}>
        <div style={{ flex: 1 }}>
          <FlexibleCanvas
            ref={canvasRef}
            stations={stations}
            width={700}
            height={500}
            showGrid={true}
            seatStyle="standard"
            enableResize={true}
            selectedStationId={selectedId}
            onStationSelect={(id) => {
              setSelectedId(id || null);
              addLog(`Selected station: ${id || 'none'}`);
            }}
            onStationMove={(id, x, y) => addLog(`Moved #${id} to (${Math.round(x)}, ${Math.round(y)})`)}
            onStationResize={(id, w, h) => addLog(`Resized #${id} to ${Math.round(w)}x${Math.round(h)}`)}
          />
        </div>
        <div style={{ width: '250px', background: '#374151', borderRadius: '8px', padding: '16px' }}>
          <h3 style={{ color: '#fff', marginTop: 0 }}>Controls</h3>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <button
              onClick={() => canvasRef.current?.undo()}
              style={{ padding: '8px 12px', borderRadius: '4px', border: 'none', background: '#6b7280', color: '#fff', cursor: 'pointer' }}
            >
              ↩ Undo
            </button>
            <button
              onClick={() => canvasRef.current?.redo()}
              style={{ padding: '8px 12px', borderRadius: '4px', border: 'none', background: '#6b7280', color: '#fff', cursor: 'pointer' }}
            >
              Redo ↪
            </button>
          </div>
          <h4 style={{ color: '#9ca3af', margin: '16px 0 8px' }}>Event Log</h4>
          <div style={{ background: '#1f2937', borderRadius: '4px', padding: '8px', fontSize: '12px', color: '#d1d5db' }}>
            {log.length === 0 ? (
              <span style={{ color: '#6b7280' }}>Interact with canvas to see events...</span>
            ) : (
              log.map((l, i) => <div key={i} style={{ marginBottom: '4px' }}>{l}</div>)
            )}
          </div>
        </div>
      </div>
    );
  },
};

/** Mixed venue with all station types */
export const MixedVenueLayout: Story = {
  args: {
    stations: [
      { id: 1, business_id: 1, branch_id: 1, label: 'Main Stage', kind: StationKind.SCREEN, capacity: 0, area_id: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: 2, business_id: 1, branch_id: 1, label: 'VIP Room', kind: StationKind.ROOM, capacity: 10, area_id: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: 3, business_id: 1, branch_id: 1, label: 'Bar', kind: StationKind.COUNTER, capacity: 1, area_id: 1, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      ...createMockStations(6, [StationKind.TABLE]).map((s, i) => ({ ...s, id: i + 4, label: `Table ${i + 1}` })),
      ...createMockStations(12, [StationKind.SEAT]).map((s, i) => ({ ...s, id: i + 10, label: `Seat ${i + 1}` })),
    ] as Station[],
    width: 1000,
    height: 700,
    showGrid: true,
    seatStyle: 'armchair',
    enableResize: true,
  },
};

/** Mobile-friendly layout with responsive controls */
export const MobileFriendlyLayout: Story = {
  render: () => {
    const canvasRef = useRef<FlexibleCanvasRef>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [zoomLevel, setZoomLevel] = useState(1);
    const [showDrawer, setShowDrawer] = useState(false);
    const stations = createMockStations(16, [StationKind.SEAT, StationKind.TABLE, StationKind.CHAIR, StationKind.COUNTER]);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#111827' }}>
        {/* Mobile-friendly Top Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          background: '#1f2937',
          borderBottom: '1px solid #374151',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => setShowDrawer(!showDrawer)}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: 'none',
                background: showDrawer ? '#3b82f6' : '#374151',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              ☰
            </button>
            <span style={{ color: '#fff', fontWeight: 600 }}>Layout Editor</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                background: '#3b82f6',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              💾 Save
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div style={{ flex: 1, display: 'flex', position: 'relative', overflow: 'hidden' }}>
          {/* Drawer Overlay */}
          {showDrawer && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                bottom: 0,
                width: '280px',
                background: '#1f2937',
                borderRight: '1px solid #374151',
                zIndex: 10,
                padding: '16px',
              }}
            >
              <h3 style={{ color: '#fff', marginTop: 0 }}>Floors & Areas</h3>
              <div style={{ color: '#9ca3af', fontSize: '14px' }}>
                <div style={{ padding: '8px', background: '#374151', borderRadius: '8px', marginBottom: '8px' }}>
                  🏢 Ground Floor
                </div>
                <div style={{ padding: '8px', marginLeft: '16px', background: '#3b82f6', borderRadius: '8px', marginBottom: '4px' }}>
                  📁 Main Hall
                </div>
                <div style={{ padding: '8px', marginLeft: '16px', background: '#374151', borderRadius: '8px' }}>
                  📁 VIP Section
                </div>
              </div>
            </div>
          )}

          {/* Canvas */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <FlexibleCanvas
              ref={canvasRef}
              stations={stations}
              width={800}
              height={500}
              showGrid={true}
              seatStyle="standard"
              enableResize={true}
              selectedStationId={selectedId}
              onStationSelect={(id) => setSelectedId(id || null)}
            />
          </div>
        </div>

        {/* Mobile Summary Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          background: '#1f2937',
          borderTop: '1px solid #374151',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#9ca3af', fontSize: '12px' }}>
            <span>16 stations</span>
            <span>•</span>
            <span>Cap: 24</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              onClick={() => setZoomLevel(z => Math.max(0.5, z - 0.1))}
              style={{ padding: '4px 8px', borderRadius: '4px', border: 'none', background: '#374151', color: '#fff', cursor: 'pointer' }}
            >
              −
            </button>
            <span style={{ color: '#9ca3af', fontSize: '12px', width: '40px', textAlign: 'center' }}>
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel(z => Math.min(2, z + 0.1))}
              style={{ padding: '4px 8px', borderRadius: '4px', border: 'none', background: '#374151', color: '#fff', cursor: 'pointer' }}
            >
              +
            </button>
          </div>
        </div>
      </div>
    );
  },
};

/** Preview Mode - Customer view of the layout */
export const PreviewModeDemo: Story = {
  render: () => {
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const stations = createMockStations(24, [StationKind.SEAT, StationKind.TABLE, StationKind.CHAIR, StationKind.COUNTER]);

    const STATION_COLORS: Record<string, string> = {
      [StationKind.SEAT]: '#3b82f6',
      [StationKind.CHAIR]: '#10b981',
      [StationKind.TABLE]: '#8b5cf6',
      [StationKind.COUNTER]: '#f59e0b',
    };

    return (
      <div style={{ padding: '20px' }}>
        <button
          onClick={() => setIsPreviewOpen(true)}
          style={{
            padding: '12px 24px',
            borderRadius: '8px',
            border: 'none',
            background: '#3b82f6',
            color: '#fff',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: 600,
          }}
        >
          👁 Open Preview Mode
        </button>

        {isPreviewOpen && (
          <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            background: '#111827',
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              background: 'rgba(17, 24, 39, 0.8)',
              backdropFilter: 'blur(8px)',
              borderBottom: '1px solid #374151',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ color: '#60a5fa' }}>👁</span>
                <span style={{ color: '#fff', fontWeight: 500 }}>Preview Mode</span>
                <span style={{ color: '#9ca3af', fontSize: '14px' }}>• {stations.length} stations</span>
              </div>
              <button
                onClick={() => setIsPreviewOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#374151',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: '14px',
                }}
              >
                ✕ Exit Preview
              </button>
            </div>

            {/* Preview Content */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '32px',
              height: 'calc(100% - 60px)',
            }}>
              <div style={{
                background: '#1f2937',
                borderRadius: '16px',
                padding: '24px',
                maxWidth: '800px',
                width: '100%',
              }}>
                <h3 style={{ color: '#fff', marginTop: 0, marginBottom: '16px' }}>Customer View</h3>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(8, 1fr)',
                  gap: '12px',
                }}>
                  {stations.map((station) => (
                    <div
                      key={station.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '8px',
                        borderRadius: '8px',
                        background: 'rgba(55, 65, 81, 0.5)',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                          fontSize: '12px',
                          fontWeight: 500,
                          background: STATION_COLORS[station.kind] || '#6b7280',
                        }}
                      >
                        {station.label?.slice(0, 2)}
                      </div>
                      <span style={{ color: '#d1d5db', fontSize: '11px' }}>{station.label}</span>
                    </div>
                  ))}
                </div>
                <div style={{
                  marginTop: '16px',
                  paddingTop: '16px',
                  borderTop: '1px solid #374151',
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: '#9ca3af',
                  fontSize: '14px',
                }}>
                  <span>{stations.length} stations</span>
                  <span>Total capacity: {stations.reduce((sum, s) => sum + (s.capacity || 1), 0)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
};

