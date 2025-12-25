import React, { useState, useMemo, useRef } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceDot,
  ReferenceLine
} from 'recharts';
import { LunarDataPoint } from '../types';

interface Props {
  data: LunarDataPoint[];
  onSelectPoint: (point: LunarDataPoint) => void;
  selectedPoint?: LunarDataPoint | null;
}

const LunarChart: React.FC<Props> = ({ data, onSelectPoint, selectedPoint }) => {
  const [hoveredPoint, setHoveredPoint] = useState<LunarDataPoint | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Memoize chart data to optimize rendering
  const chartData = useMemo(() => data.map(d => ({
    name: d.date,
    azimuth: d.maxAzimuth,
    timestamp: d.timestamp,
    raw: d
  })), [data]);

  // Determine "Today" for the reference line
  const todayStr = useMemo(() => {
    return new Date().toISOString().split('T')[0];
  }, []);

  const handleMouseMove = (state: any) => {
    if (state?.activePayload?.[0]?.payload?.raw) {
      setHoveredPoint(state.activePayload[0].payload.raw);
    } else {
      setHoveredPoint(null);
    }
  };

  const handleManualClick = (e: React.MouseEvent) => {
    if (!containerRef.current || !data.length) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;
    
    // EDGE TO EDGE: No margins used in calculation
    const MARGIN_LEFT = 0;
    
    const chartWidth = width;
    
    if (chartWidth <= 0) return;

    const relativeX = x - MARGIN_LEFT;
    const ratio = Math.max(0, Math.min(1, relativeX / chartWidth));
    const index = Math.round(ratio * (data.length - 1));
    
    if (data[index]) {
      onSelectPoint(data[index]);
    }
  };

  return (
    <div 
      ref={containerRef}
      onClick={handleManualClick}
      className="w-full h-full relative cursor-crosshair group select-none outline-none ring-0 focus:outline-none focus:ring-0"
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={120}>
        <LineChart 
          data={chartData} 
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredPoint(null)}
          margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
          style={{ touchAction: 'none' }}
        >
          <XAxis dataKey="name" hide />
          {/* 
            Fixing domain to 0-180 makes the wave amplitude appear smaller/flatter 
            relative to the container, and grounds it in the N-S context.
          */}
          <YAxis domain={[0, 180]} hide />
          
          <Tooltip 
            animationDuration={100}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const dateVal = payload[0].payload.name;
                const azVal = payload[0].payload.azimuth.toFixed(2);
                return (
                  <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-700/30 px-3 py-1.5 rounded-lg shadow-xl pointer-events-none z-50 transform translate-y-[-100%]">
                    <p className="text-[10px] font-mono font-bold text-slate-300 uppercase">
                      {dateVal} | {azVal}°
                    </p>
                  </div>
                );
              }
              return null;
            }}
            cursor={{ 
              stroke: '#94a3b8', 
              strokeWidth: 1, 
              opacity: 0.2
            }} 
            isAnimationActive={false}
          />

          {/* Present Day Line */}
          <ReferenceLine x={todayStr} stroke="#64748b" strokeDasharray="3 3" strokeOpacity={0.5} />
          
          <Line 
            type="monotone" 
            dataKey="azimuth" 
            stroke="#475569" 
            strokeWidth={1.5}
            strokeOpacity={0.4}
            dot={false}
            activeDot={{ 
              r: 4, 
              fill: '#e2e8f0', 
              stroke: 'transparent',
              style: { pointerEvents: 'none' }
            }}
            isAnimationActive={false}
          />
          
          {selectedPoint && (
            <ReferenceDot
              x={selectedPoint.date}
              y={selectedPoint.maxAzimuth}
              r={4}
              fill="#f8fafc"
              stroke="none"
              className="drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
      
      {/* Background Context Labels */}
      <div className="absolute bottom-4 left-4 pointer-events-none">
        <span className="text-[10px] font-bold text-slate-700 uppercase tracking-[0.3em]">Past (-18.6y)</span>
      </div>
       <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none">
        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.3em]">Present</span>
      </div>
      <div className="absolute bottom-4 right-4 pointer-events-none">
        <span className="text-[10px] font-bold text-slate-700 uppercase tracking-[0.3em] text-right block">Future (+18.6y)</span>
      </div>
    </div>
  );
};

export default LunarChart;