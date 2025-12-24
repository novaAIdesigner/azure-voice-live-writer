import { BarChart2 } from 'lucide-react';

export function StatsPanel() {
  return (
    <div className="h-full flex items-center px-4 space-x-6 overflow-x-auto custom-scrollbar">
       <div className="flex items-center text-slate-400 uppercase tracking-wider text-xs font-semibold shrink-0 mr-2">
          <BarChart2 className="w-4 h-4 mr-2" /> Stats
       </div>
       
       <div className="flex items-center space-x-6 text-xs whitespace-nowrap">
          <div className="flex items-center space-x-2">
             <span className="text-slate-500">Turns:</span>
             <span className="font-mono font-semibold text-white">15</span>
          </div>
          <div className="flex items-center space-x-2">
             <span className="text-slate-500">Audio (In/Out):</span>
             <span className="font-mono font-semibold text-white">4360 / 424</span>
          </div>
          <div className="flex items-center space-x-2">
             <span className="text-slate-500">Text (In/Out):</span>
             <span className="font-mono font-semibold text-white">15238 / 257</span>
             <span className="text-slate-600 ml-1">(Cache: 84.8%)</span>
          </div>
          <div className="flex items-center space-x-2">
             <span className="text-slate-500">Latency P90:</span>
             <span className="font-mono font-semibold text-white">1121 ms</span>
          </div>
       </div>
    </div>
  );
}
