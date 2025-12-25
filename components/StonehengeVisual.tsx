
import React from 'react';

interface Props {
  latitude: number;
  maxAzimuth: number;
  minAzimuth: number;
}

const HorizonVisual: React.FC<Props> = ({ latitude, maxAzimuth, minAzimuth }) => {
  // A simplified horizon circle showing where the moon rises at standstill
  // maxAzimuth is the northernmost rise (e.g. 50 deg)
  // southern rise is (180 - maxAzimuth) (e.g. 130 deg)
  
  const southRise = 180 - maxAzimuth;

  const getX = (angle: number) => 150 + 120 * Math.sin(angle * Math.PI / 180);
  const getY = (angle: number) => 150 - 120 * Math.cos(angle * Math.PI / 180);

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
      <h3 className="text-amber-500 mb-4 font-bold text-sm uppercase tracking-widest">Horizon View (Rise Points)</h3>
      <svg width="300" height="300" viewBox="0 0 300 300" className="drop-shadow-2xl">
        {/* Circle */}
        <circle cx="150" cy="150" r="120" fill="none" stroke="#1e293b" strokeWidth="2" />
        
        {/* Compass Marks */}
        <text x="150" y="20" fill="#475569" fontSize="12" textAnchor="middle">N</text>
        <text x="150" y="290" fill="#475569" fontSize="12" textAnchor="middle">S</text>
        <text x="280" y="155" fill="#475569" fontSize="12" textAnchor="middle">E</text>
        <text x="20" y="155" fill="#475569" fontSize="12" textAnchor="middle">W</text>

        {/* Major Standstill Northernmost Rise */}
        <line 
          x1="150" y1="150" 
          x2={getX(maxAzimuth)} 
          y2={getY(maxAzimuth)} 
          stroke="#f59e0b" 
          strokeWidth="3" 
          strokeDasharray="4 2"
        />
        <circle cx={getX(maxAzimuth)} cy={getY(maxAzimuth)} r="6" fill="#f59e0b" />
        
        {/* Major Standstill Southernmost Rise */}
        <line 
          x1="150" y1="150" 
          x2={getX(southRise)} 
          y2={getY(southRise)} 
          stroke="#3b82f6" 
          strokeWidth="3" 
          strokeDasharray="4 2"
        />
        <circle cx={getX(southRise)} cy={getY(southRise)} r="6" fill="#3b82f6" />

        {/* Center - Observer (Menhir) */}
        <rect x="145" y="140" width="10" height="20" fill="#64748b" rx="2" />
        
        {/* Legends */}
        <text x={getX(maxAzimuth) + 10} y={getY(maxAzimuth) - 10} fill="#f59e0b" fontSize="10" fontWeight="bold">Major North</text>
        <text x={getX(southRise) + 10} y={getY(southRise) + 20} fill="#3b82f6" fontSize="10" fontWeight="bold">Major South</text>
      </svg>
      <p className="mt-4 text-xs text-slate-500 max-w-[200px] text-center italic">
        The range between these two points expands and contracts over 18.6 years.
      </p>
    </div>
  );
};

export default HorizonVisual;
