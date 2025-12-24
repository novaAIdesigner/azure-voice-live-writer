import React from 'react';

interface LayoutProps {
  sidebar: React.ReactNode;
  main: React.ReactNode;
  stats: React.ReactNode;
  activityLog: React.ReactNode;
  connectionStatus: string;
}

export function Layout({ sidebar, main, stats, activityLog, connectionStatus }: LayoutProps) {
  return (
    <div className="flex flex-col h-screen bg-[#0f172a] text-slate-200 font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-slate-800 bg-[#0f172a]/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="w-full max-w-[1650px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
              <span className="text-white font-bold text-lg">A</span>
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
              Azure Voice Live Writer
            </h1>
          </div>
          <div className="flex items-center space-x-2 text-sm text-slate-400 bg-slate-800/50 px-3 py-1 rounded-full border border-slate-700">
            <span className={`w-2 h-2 rounded-full ${
              connectionStatus === 'Connected' ? 'bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]' :
              connectionStatus === 'Connecting...' ? 'bg-yellow-500 animate-pulse' :
              connectionStatus === 'Error' ? 'bg-red-500' :
              'bg-slate-500'
            }`}></span>
            <span>{connectionStatus}</span>
          </div>
        </div>
      </header>

      {/* Main Container - Centered with Max Width */}
      <div className="flex-1 overflow-hidden w-full max-w-[1600px] mx-auto p-4 gap-4 flex">
        
        {/* Left Sidebar */}
        <aside className="w-80 flex flex-col gap-4 overflow-hidden shrink-0">
          <div className="flex-1 bg-[#1e293b] rounded-xl border border-slate-700/50 overflow-y-auto shadow-xl custom-scrollbar">
            {sidebar}
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col gap-4 overflow-hidden min-w-0">
          {/* Top Section: Interview/Writing */}
          <div className="flex-1 bg-[#1e293b] rounded-xl border border-slate-700/50 overflow-hidden shadow-xl relative flex flex-col">
            {main}
          </div>
          
          {/* Middle Section: Stats */}
          <div className="h-12 bg-[#1e293b] rounded-xl border border-slate-700/50 overflow-hidden shadow-xl">
             {stats}
          </div>

          {/* Bottom Section: Chat/Activity Log */}
          <div className="h-64 bg-[#1e293b] rounded-xl border border-slate-700/50 overflow-hidden shadow-xl">
             {activityLog}
          </div>
        </main>
      </div>
    </div>
  );
}
