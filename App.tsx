import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { calculateLunarCycle, getAzimuthForDeclination } from './services/astronomy';
import { getLunarStandstillInsights } from './services/gemini';
import { LunarDataPoint, Location, InsightResponse } from './types';
import LunarChart from './components/LunarChart';
import HorizonMoon from './components/HorizonMoon';
import { Info, Sparkles, ChevronDown } from 'lucide-react';

const LOCATIONS: Location[] = [
  { name: "Locmariaquer (Menhir)", latitude: 47.56, longitude: -2.94 },
  { name: "Stonehenge, UK", latitude: 51.17, longitude: -1.82 },
  { name: "Chaco Canyon, US", latitude: 36.06, longitude: -107.96 },
  { name: "Callanish, UK", latitude: 58.20, longitude: -6.74 }
];

const App: React.FC = () => {
  const [selectedLoc, setSelectedLoc] = useState<Location>(LOCATIONS[0]);
  const [lunarData, setLunarData] = useState<LunarDataPoint[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<LunarDataPoint | null>(null);
  const [insights, setInsights] = useState<InsightResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForesight, setShowForesight] = useState(false);
  
  // ZOOM STATE
  const [zoomWindowYears, setZoomWindowYears] = useState<number>(38); // Default to full range
  const mainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Range: -18.6y to +18.6y implies ~37.2 years total span.
    const currentYear = new Date().getFullYear();
    const startYear = currentYear - 19; 
    
    // Calculate data using improved ephemeris logic
    const data = calculateLunarCycle(startYear, 38, selectedLoc.latitude, 2);
    setLunarData(data);
    
    // Initialize selection to Today
    const now = Date.now();
    const closestToNow = data.reduce((prev, curr) => 
      Math.abs(curr.timestamp - now) < Math.abs(prev.timestamp - now) ? curr : prev
    );

    setSelectedPoint(closestToNow);

  }, [selectedLoc]);

  // SMOOTH ZOOM HANDLER
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (showForesight) return; // Don't zoom if drawer is open
    
    setZoomWindowYears(current => {
      const sensitivity = 0.05;
      const delta = e.deltaY * sensitivity;
      // Clamp between 0.5 years (zoomed in) and 38 years (zoomed out)
      return Math.max(0.5, Math.min(38, current + delta));
    });
  }, [showForesight]);

  // CALCULATE VISIBLE DATA SLICE
  const visibleData = useMemo(() => {
    if (!lunarData.length || !selectedPoint) return lunarData;

    // Find index of selected point (or center if none)
    const centerIndex = lunarData.findIndex(d => d.timestamp === selectedPoint.timestamp);
    if (centerIndex === -1) return lunarData;

    // Calculate how many points to show based on zoomWindowYears
    // Data is approx every 2 days. 365/2 = ~182 points per year.
    const pointsPerYear = 182.5; 
    const windowSizePoints = Math.floor(zoomWindowYears * pointsPerYear);
    const halfWindow = Math.floor(windowSizePoints / 2);

    let start = Math.max(0, centerIndex - halfWindow);
    let end = Math.min(lunarData.length, centerIndex + halfWindow);
    
    // Adjust if we hit bounds to keep window size constant-ish
    if (start === 0) end = Math.min(lunarData.length, windowSizePoints);
    if (end === lunarData.length) start = Math.max(0, lunarData.length - windowSizePoints);

    return lunarData.slice(start, end);
  }, [lunarData, selectedPoint, zoomWindowYears]);

  useEffect(() => {
    const fetchInsights = async () => {
      setLoading(true);
      const res = await getLunarStandstillInsights(selectedLoc.latitude, 28.6, 18.4);
      setInsights(res);
      setLoading(false);
    };
    fetchInsights();
  }, [selectedLoc]);

  const majorStandstillAz = useMemo(() => {
    return getAzimuthForDeclination(28.58, selectedLoc.latitude);
  }, [selectedLoc]);

  return (
    <div 
      ref={mainRef} 
      onWheel={handleWheel}
      className="fixed inset-0 bg-[#020408] text-slate-100 flex flex-col overflow-hidden select-none font-['Inter',sans-serif]"
    >
      
      {/* IMMERSIVE BACKGROUND & SCENE */}
      <div className="absolute inset-0 z-0">
        <HorizonMoon 
          azimuth={selectedPoint?.maxAzimuth || 90} 
          date={selectedPoint ? new Date(selectedPoint.timestamp) : new Date()}
          majorNorthAz={majorStandstillAz}
        >
          {/* THE GRAPH IS EMBEDDED HERE to sit between Sky and Foreground */}
          {/* Positioned higher in the sky (top 15%) and shorter height for 'ribbon' effect */}
          <div className="absolute top-[15%] left-0 w-full h-[25%] opacity-90 transition-all duration-300 ease-out">
            <LunarChart 
              data={visibleData} 
              onSelectPoint={(p) => setSelectedPoint(p)}
              selectedPoint={selectedPoint}
            />
          </div>
        </HorizonMoon>
      </div>

      {/* FOREGROUND UI OVERLAY */}
      <div className="relative z-30 flex flex-col h-full pointer-events-none">
        
        {/* HEADER */}
        <div className="p-8 flex justify-between items-start">
          <div className="pointer-events-auto space-y-4">
            <h1 className="text-2xl md:text-3xl font-bold tracking-[0.4em] uppercase text-slate-100 flex items-center gap-4 text-shadow-lg">
              LUNAR OBSERVE <Sparkles className="w-5 h-5 text-slate-400 animate-pulse" />
            </h1>
            <div className="flex flex-wrap gap-2">
              {LOCATIONS.map((loc) => (
                <button
                  key={loc.name}
                  onClick={() => setSelectedLoc(loc)}
                  className={`px-4 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-[0.2em] transition-all border ${
                    selectedLoc.name === loc.name 
                      ? 'bg-slate-800/80 border-slate-500 text-slate-100 shadow-[0_0_20px_rgba(148,163,184,0.2)]' 
                      : 'bg-black/20 border-white/5 text-slate-500 hover:text-slate-300 hover:bg-black/40'
                  }`}
                >
                  {loc.name}
                </button>
              ))}
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-4">
            <div className="bg-black/40 backdrop-blur-md border border-white/10 p-5 rounded-2xl shadow-2xl flex gap-8">
              <div className="text-right">
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-1">Target Azimuth</p>
                <p className="font-mono text-slate-100 text-lg">{selectedPoint?.maxAzimuth.toFixed(2)}°</p>
              </div>
              <div className="text-right border-l border-white/10 pl-8">
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-1">Cycle Range</p>
                <p className="font-mono text-slate-100 text-lg">±18.6y</p>
              </div>
            </div>
            <div className="text-[9px] text-slate-500 uppercase tracking-widest animate-pulse">
               Scroll to Zoom Time
            </div>
          </div>
        </div>

        <div className="flex-1"></div>
      </div>

      {/* FORESIGHT DRAWER */}
      <div className={`fixed bottom-0 left-0 w-full z-40 transition-all duration-1000 ${showForesight ? 'h-[45vh]' : 'h-0'}`}>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full mb-6">
           <button 
             onClick={() => setShowForesight(!showForesight)}
             className="flex flex-col items-center gap-2 group pointer-events-auto"
           >
             <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.5em] opacity-0 group-hover:opacity-100 transition-all text-shadow">Foresight</span>
             <div className={`bg-slate-800 text-slate-200 p-4 rounded-full shadow-2xl transition-all border-4 border-[#020408] ${showForesight ? 'rotate-180' : ''}`}>
                {showForesight ? <ChevronDown /> : <Info />}
             </div>
           </button>
        </div>
        
        <div className="w-full h-full bg-[#03050a]/95 border-t border-white/5 backdrop-blur-3xl p-12 overflow-y-auto">
           <div className="max-w-5xl mx-auto space-y-12 pt-4">
              <header className="flex items-center gap-6">
                 <h2 className="text-2xl font-bold uppercase tracking-[0.5em] text-slate-100">Universal Foresight</h2>
                 <div className="h-px flex-1 bg-gradient-to-r from-slate-800 to-transparent"></div>
              </header>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 animate-pulse">
                   {[1, 2].map(i => (
                     <div key={i} className="space-y-4">
                       <div className="h-4 bg-white/5 rounded w-3/4"></div>
                       <div className="h-4 bg-white/5 rounded w-full"></div>
                       <div className="h-4 bg-white/5 rounded w-5/6"></div>
                     </div>
                   ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-20">
                   <div className="space-y-8">
                      <p className="text-slate-400 text-xl font-light italic leading-relaxed">
                        "{insights?.summary}"
                      </p>
                      <div className="flex gap-6">
                         <div className="p-6 bg-white/5 rounded-3xl border border-white/5 backdrop-blur-md">
                            <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mb-2">Major N-Limit</p>
                            <p className="font-mono text-2xl text-slate-100">{majorStandstillAz.toFixed(2)}°</p>
                         </div>
                         <div className="p-6 bg-white/5 rounded-3xl border border-white/5 backdrop-blur-md">
                            <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mb-2">Major S-Limit</p>
                            <p className="font-mono text-2xl text-slate-100">{(180 - majorStandstillAz).toFixed(2)}°</p>
                         </div>
                      </div>
                   </div>
                   <div className="grid grid-cols-1 gap-6">
                      {insights?.facts.map((fact, i) => (
                        <div key={i} className="flex gap-6 items-start p-4 hover:bg-white/[0.02] rounded-2xl transition-all">
                           <div className="w-2 h-2 rounded-full bg-slate-600 mt-2 shrink-0 shadow-[0_0_8px_rgba(148,163,184,0.5)]"></div>
                           <p className="text-base text-slate-400 leading-relaxed font-light">{fact}</p>
                        </div>
                      ))}
                   </div>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default App;