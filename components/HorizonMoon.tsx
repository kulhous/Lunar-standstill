import React, { useMemo } from 'react';
import { getMoonPhase } from '../services/astronomy';

interface Props {
  azimuth: number;
  date: Date;
  majorNorthAz: number;
  children?: React.ReactNode;
}

const HorizonMoon: React.FC<Props> = ({ azimuth, date, majorNorthAz, children }) => {
  const phase = getMoonPhase(date);
  
  // Calculate Illumination Intensity (0.0 to 1.0)
  // Phase 0.5 is Full Moon (Max Brightness), 0 or 1 is New Moon (Dark)
  const illumination = useMemo(() => {
    const distFromNew = 1 - Math.abs((phase - 0.5) * 2); 
    // Non-linear falloff for more realism (crescents are much dimmer than full)
    return Math.pow(distFromNew, 1.3); // Slightly linear-ized for better visibility at quarters
  }, [phase]);

  // FIXED VIEW: NORTH (0) to SOUTH (180)
  // Total FOV = 180 degrees.
  const centerAz = 90;
  const totalFOV = 180;
  const startAz = 0; // Left edge is North
  
  const getRelativeX = (az: number) => ((az - startAz) / totalFOV) * 100;

  let relativeX = getRelativeX(azimuth);

  // Calculate Stone Positions
  const posEast = getRelativeX(90);
  const posNorthLimit = getRelativeX(majorNorthAz);
  const posSouthLimit = getRelativeX(180 - majorNorthAz);

  /**
   * High-fidelity moon renderer
   */
  const renderMoon = useMemo(() => {
    const r = 32; 
    const isWaxing = phase <= 0.5;
    const rx = Math.abs(Math.cos(phase * 2 * Math.PI) * r);
    const sweepLimb = isWaxing ? 1 : 0;
    
    let sweepTerminator;
    if (isWaxing) {
        sweepTerminator = phase < 0.25 ? 0 : 1;
    } else {
        sweepTerminator = phase < 0.75 ? 0 : 1;
    }

    return (
      <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
        <defs>
          <filter id="moon-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="0.4" />
          </filter>
          <radialGradient id="moon-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="80%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </radialGradient>
          <radialGradient id="earthshine-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(203, 213, 225, 0.15)" />
            <stop offset="100%" stopColor="rgba(203, 213, 225, 0.05)" />
          </radialGradient>
        </defs>

        {/* Earthshine */}
        <circle cx="32" cy="32" r="32" fill="url(#earthshine-grad)" />
        
        {/* Illuminated Fraction */}
        <path
          d={`
            M 32 0
            A 32 32 0 0 ${sweepLimb} 32 64
            A ${rx} 32 0 0 ${sweepTerminator} 32 0
          `}
          fill="url(#moon-grad)"
          filter="url(#moon-blur)"
          className="drop-shadow-[0_0_10px_rgba(255,255,255,0.7)]"
        />
        
        {/* Craters */}
        <g opacity="0.1" fill="#475569" style={{ mixBlendMode: 'multiply' }}>
          <circle cx="20" cy="24" r="6" />
          <circle cx="42" cy="20" r="5" />
          <circle cx="48" cy="38" r="7" />
        </g>
      </svg>
    );
  }, [phase]);

  /**
   * Render a Monolith with Shadow Projection
   */
  const renderMonolith = (xPosPercent: number, widthPx: number, heightPx: number, label?: string) => {
    // Vector from Moon to Stone
    const delta = xPosPercent - relativeX;
    
    // Light is from the Moon. Shadows cast AWAY from light.
    const skewDeg = delta * 1.5; 
    
    // Lighting on the stone itself
    const isLitLeft = delta > 0;
    
    // Shadow Opacity - needs high contrast against ground
    const shadowOpacity = Math.max(0.4, illumination * 0.9);
    
    // Shadow length fade based on distance from light source
    const distFactor = Math.max(0.2, 1 - Math.abs(delta) / 80);

    return (
      <div 
        key={`stone-${xPosPercent}`}
        className="absolute z-20 pointer-events-none group"
        style={{
            left: `${xPosPercent}%`,
            top: '8%', // ANCHOR POINT
            width: 0,
            height: 0
        }}
      >
        {/* SHADOW: Projects DOWN (Forward) on the terrain */}
        <div 
          className="absolute top-0 left-1/2 bg-black blur-[2px] origin-top transition-all duration-300"
          style={{
            width: `${widthPx}px`,
            height: `${heightPx * 3.5}px`,
            transform: `translateX(-50%) skewX(${skewDeg}deg) scaleY(${1 + Math.abs(delta)/80})`,
            opacity: shadowOpacity * distFactor,
          }}
        />

        {/* STONE: Projects UP (Standing) */}
        <div 
          className="absolute bottom-0 left-1/2 bg-[#1e293b] shadow-2xl"
          style={{
            width: `${widthPx}px`,
            height: `${heightPx}px`,
            transform: `translateX(-50%)`,
            borderRadius: '2px 3px 0 0'
          }}
        >
             {/* Dynamic Lighting Gradient on Stone Face */}
             <div 
               className="absolute inset-0"
               style={{
                 background: isLitLeft 
                    ? `linear-gradient(90deg, rgba(148,163,184,${0.2 + illumination * 0.5}) 0%, rgba(15,23,42,0.95) 100%)`
                    : `linear-gradient(90deg, rgba(15,23,42,0.95) 0%, rgba(148,163,184,${0.2 + illumination * 0.5}) 100%)`
               }}
             />
             {/* Rim Light (Edge Highlight) */}
             <div 
                className={`absolute inset-y-0 ${isLitLeft ? 'left-0 border-l' : 'right-0 border-r'}`}
                style={{ 
                    borderColor: `rgba(255,255,255,${0.3 + illumination * 0.7})`,
                    boxShadow: `0 0 ${20 * illumination}px rgba(255,255,255,${0.5 * illumination})`
                }}
             />
        </div>

        {/* Label (Optional) */}
        {label && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 opacity-40 text-[8px] font-mono text-slate-400 uppercase tracking-widest whitespace-nowrap text-shadow">
                {label}
            </div>
        )}
      </div>
    );
  };

  const renderCompassPoints = () => {
    const points = [
        { l: 'N', a: 0 },
        { l: 'NE', a: 45 },
        { l: 'E', a: 90 },
        { l: 'SE', a: 135 },
        { l: 'S', a: 180 },
    ];
    
    return points.map(p => {
        const x = getRelativeX(p.a);
        
        // Align text at edges so it doesn't clip
        let translateX = '-50%';
        if (p.a === 0) translateX = '50%'; // North: Push right
        if (p.a === 180) translateX = '-150%'; // South: Push left (roughly)

        return (
            <div key={p.l} className="absolute top-0 flex flex-col items-center z-10 pointer-events-none" style={{ left: `${x}%`, transform: `translateX(${translateX}) translateY(-100%)` }}>
                <span className="text-[10px] font-bold text-slate-400 font-mono tracking-widest mb-3">{p.l}</span>
                <div className="w-px h-2 bg-slate-600/50"></div>
            </div>
        );
    });
  };

  // Dynamic Ground Colors based on Illumination
  const groundBaseColor = `hsl(222, 47%, ${8 + (illumination * 20)}%)`; 
  const hillColor = `hsl(222, 47%, ${5 + (illumination * 15)}%)`;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-end overflow-hidden" style={{ backgroundColor: `hsl(222, 47%, ${2 + illumination * 5}%)` }}>
      {/* 1. SKY & STARS LAYER */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 opacity-80" 
             style={{ 
               background: `radial-gradient(circle at 50% 66%, hsl(222, 47%, ${10 + illumination * 10}%) 0%, hsl(222, 47%, 2%) 70%)` 
             }}
        ></div>
        <div className="absolute inset-0 opacity-40 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] pointer-events-none"></div>
      </div>

      {/* 2. GRAPH LAYER (Passed as Children) */}
      <div className="absolute inset-0 z-0 opacity-70 mix-blend-screen pointer-events-auto">
         {children}
      </div>

      {/* 3. MOON LAYER */}
      <div 
        className="absolute transition-all duration-300 ease-out z-10 select-none group"
        style={{ 
          left: `${relativeX}%`, 
          bottom: '33.33%', // Sits exactly on the horizon line
          transform: 'translateX(-50%) translateY(50%)' 
        }}
      >
        {/* Atmospheric Glow behind moon - Scaled down */}
        <div 
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-blue-100/10 rounded-full blur-2xl pointer-events-none transition-opacity duration-1000"
            style={{ opacity: illumination }}
        ></div>

        <div className="relative flex items-center justify-center">
          {/* 
             MOON SIZE CALCULATION:
             FOV = 180 degrees.
             Real moon approx 0.5 degrees.
             "2x larger than reality" = approx 1.0 degree.
             1 degree / 180 degrees = 0.55% of width.
             
             Visual Adjustment: 0.55% is too small for a UI (approx 5-8px). 
             We set it to ~1.2% (approx 2.1 degrees or 4x reality) for usability while maintaining a "small/realistic" feel compared to before.
             On a 1000px screen, this is 12px. On mobile (400px), this is 5px. 
             Let's set a min-width in pixels to ensure visibility on mobile.
          */}
          <div style={{ width: '1.2vw', height: '1.2vw', minWidth: '18px', minHeight: '18px' }}>
            {renderMoon}
          </div>
          
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-300">
             <span className="text-[9px] font-mono text-slate-400">
               {azimuth.toFixed(1)}°
             </span>
          </div>
        </div>
      </div>

      {/* 4. GROUND & FOREGROUND (The bottom third) */}
      <div className="relative w-full h-[33.33%] z-20 pointer-events-none">
        
        {/* Dynamic Terrain Lighting Gradient on 'floor' */}
        <div 
            className="absolute inset-0 z-0 transition-opacity duration-1000"
            style={{
                background: `radial-gradient(ellipse 100% 80% at ${relativeX}% 0%, rgba(186, 230, 253, ${0.15 * illumination}) 0%, rgba(56, 189, 248, ${0.05 * illumination}) 40%, rgba(0,0,0,0) 80%)`,
            }}
        />

        {/* Compass markings sit on the horizon line */}
        <div className="absolute top-0 left-0 w-full h-px pointer-events-none">
           {renderCompassPoints()}
        </div>

        {/* Distant Ground Surface (SVG) with Dynamic Colors */}
        <svg className="absolute top-0 w-full h-full z-0 overflow-visible transition-all duration-1000" viewBox="0 0 1000 100" preserveAspectRatio="none">
           {/* Main Ground Plane */}
           <path d="M0,0 L1000,0 L1000,100 L0,100 Z" fill={groundBaseColor} /> 
           {/* Hills / Texture */}
           <path d="M0,10 Q250,5 500,10 T1000,10 L1000,100 L0,100 Z" fill={hillColor} opacity="0.8" />
        </svg>
        
        {/* ASTRONOMICAL ALIGNMENT STONES */}
        {/* Widths adjusted slightly for the wider degree-per-pixel ratio of 180 FOV vs 220 FOV */}
        
        {/* 1. Major Standstill NORTH Limit (Minimal Azimuth) */}
        {renderMonolith(posNorthLimit, 14, 55, "Major N")}
        {/* Small companion stone for N-Limit */}
        {renderMonolith(posNorthLimit - 1.5, 7, 25)}

        {/* 2. Equinox / Due East Marker */}
        {renderMonolith(posEast, 10, 35, "East")}
        
        {/* 3. Major Standstill SOUTH Limit (Maximal Azimuth) */}
        {renderMonolith(posSouthLimit, 14, 55, "Major S")}
         {/* Small companion stone for S-Limit */}
        {renderMonolith(posSouthLimit + 1.5, 7, 20)}


        {/* Horizon Haze / Atmosphere blending sky to ground */}
        <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-[#1e293b]/30 to-transparent opacity-60 pointer-events-none -translate-y-full"></div>
        
        {/* Bottom Vignette */}
        <div className="absolute bottom-0 left-0 w-full h-full bg-gradient-to-t from-black/80 to-transparent pointer-events-none"></div>
      </div>
    </div>
  );
};

export default HorizonMoon;