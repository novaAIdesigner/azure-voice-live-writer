import { MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';

export interface LogEntry {
  id: string;
  timestamp: string;
  type: 'system' | 'user' | 'assistant' | 'tool' | 'event' | 'function' | 'error';
  message: string;
  details?: string;
  icon?: React.ReactNode;
  data?: any;
}

interface ActivityLogProps {
  logs: LogEntry[];
}

export function ActivityLog({ logs }: ActivityLogProps) {
  return (
    <div className="h-full flex flex-col bg-[#0f172a] text-xs font-mono">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900/50">
        <h3 className="font-semibold text-slate-400 uppercase tracking-wider flex items-center">
          <MessageSquare className="w-4 h-4 mr-2" /> Chat
        </h3>
        <div className="flex space-x-2">
           <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
        {logs.length === 0 ? (
          <div className="text-slate-600 text-center mt-4 italic">Waiting for activity...</div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex items-start space-x-2 p-1 hover:bg-slate-800/50 rounded group">
            <span className="text-slate-500 shrink-0">[{log.timestamp}]</span>
            <div className="flex items-center space-x-2 min-w-0 flex-1">
              <span className={cn(
                "shrink-0",
                log.type === 'user' ? "text-blue-400" :
                log.type === 'assistant' ? "text-green-400" :
                log.type === 'tool' ? "text-yellow-400" :
                "text-slate-400"
              )}>
                {log.icon}
              </span>
              <span className={cn(
                "truncate",
                log.type === 'user' ? "text-blue-300" :
                log.type === 'assistant' ? "text-green-300" :
                log.type === 'tool' ? "text-yellow-300" :
                "text-slate-300"
              )}>
                {log.message}
              </span>
            </div>
          </div>
        )))}
      </div>
    </div>
  );
}
