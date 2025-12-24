import { useState } from 'react';
import { Settings, FileText, ChevronDown, ChevronRight, Code } from 'lucide-react';

interface SettingsPanelProps {
  backgroundContext: string;
  setBackgroundContext: (value: string) => void;
  endpoint: string;
  setEndpoint: (value: string) => void;
  apiKey: string;
  setApiKey: (value: string) => void;
  deployment: string;
  setDeployment: (value: string) => void;
  modelCategory: string;
  setModelCategory: (value: string) => void;
  voice: string;
  setVoice: (value: string) => void;
  systemPrompt: string;
  setSystemPrompt: (value: string) => void;
  sessionConfig: string;
  setSessionConfig: (value: string) => void;
  contentType: string;
  setContentType: (value: string) => void;
  customContentType: string;
  setCustomContentType: (value: string) => void;
}

export function SettingsPanel({ 
  backgroundContext, 
  setBackgroundContext,
  endpoint,
  setEndpoint,
  apiKey,
  setApiKey,
  deployment,
  setDeployment,
  modelCategory,
  setModelCategory,
  voice,
  setVoice,
  systemPrompt,
  setSystemPrompt,
  sessionConfig,
  setSessionConfig,
  contentType,
  setContentType,
  customContentType,
  setCustomContentType
}: SettingsPanelProps) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  return (
    <div className="p-4 space-y-4 text-slate-200 h-full flex flex-col overflow-y-auto custom-scrollbar">
      <div className="flex-shrink-0 space-y-4">
        <h2 className="flex items-center text-lg font-semibold mb-4 text-blue-400">
          <Settings className="w-5 h-5 mr-2" />
          Configuration
        </h2>
        
        {/* Always Visible Settings */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Endpoint</label>
          <input 
            type="text" 
            className="w-full p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all placeholder:text-slate-600 text-slate-200" 
            placeholder="https://...services.ai.azure.com/api/projects/..." 
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">
            API Key - <a href="https://ai.azure.com" target="_blank" rel="noopener noreferrer" className="underline">Get API Key/Endpoint Here 👈</a>
          </label>
          <input 
            type="password"  
            className="w-full p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all placeholder:text-slate-600 text-slate-200" 
            placeholder="Key..." 
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Content Type</label>
          <select 
            className="w-full p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all text-slate-200 mb-2"
            value={contentType}
            onChange={(e) => setContentType(e.target.value)}
          >
            <option>Year-end Summary</option>
            <option>Twitter Post</option>
            <option>LinkedIn Article</option>
            <option>Custom</option>
          </select>
          {contentType === 'Custom' && (
            <input 
              type="text" 
              className="w-full p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all placeholder:text-slate-600 text-slate-200" 
              placeholder="Enter custom content type..."
              value={customContentType}
              onChange={(e) => setCustomContentType(e.target.value)}
            />
          )}
        </div>

        {/* Collapsible Advanced Settings */}
        <div className="border border-slate-700 rounded-lg overflow-hidden">
          <button 
            onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
            className="w-full flex items-center justify-between p-3 bg-slate-800/50 hover:bg-slate-800 transition-colors"
          >
            <span className="flex items-center text-sm font-medium text-slate-300">
              <Code className="w-4 h-4 mr-2" />
              Advanced Settings
            </span>
            {isAdvancedOpen ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
          </button>
          
          {isAdvancedOpen && (
            <div className="p-3 space-y-4 bg-slate-900/30 border-t border-slate-700">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Architecture</label>
                <select 
                  className="w-full p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all text-slate-200 mb-2"
                  value={modelCategory}
                  onChange={(e) => {
                    const category = e.target.value;
                    setModelCategory(category);
                    
                    // Set defaults based on category
                    if (category === 'LLM Realtime') {
                      setDeployment('gpt-realtime');
                      setVoice('alloy');
                    } else if (category === 'LLM+TTS') {
                      setDeployment('gpt-realtime');
                      setVoice('en-US-AvaMultilingualNeural');
                    } else if (category === 'ASR+LLM+TTS') {
                      setDeployment('gpt-4o');
                      setVoice('en-US-AvaMultilingualNeural');
                    }
                  }}
                >
                  <option value="LLM Realtime">LLM Realtime</option>
                  <option value="LLM+TTS">LLM+TTS</option>
                  <option value="ASR+LLM+TTS">ASR+LLM+TTS</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Model</label>
                <select 
                  className="w-full p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all text-slate-200 mb-2"
                  value={deployment}
                  onChange={(e) => setDeployment(e.target.value)}
                >
                  {modelCategory === 'LLM Realtime' && (
                    <>
                      <option value="gpt-realtime">gpt-realtime</option>
                      <option value="gpt-realtime-mini">gpt-realtime-mini</option>
                    </>
                  )}
                  {modelCategory === 'LLM+TTS' && (
                    <>
                      <option value="gpt-realtime">gpt-realtime</option>
                      <option value="gpt-realtime-mini">gpt-realtime-mini</option>
                      <option value="phi4-mm-realtime">phi4-mm-realtime</option>
                    </>
                  )}
                  {modelCategory === 'ASR+LLM+TTS' && (
                    <>
                      <option value="gpt-4o">gpt-4o</option>
                      <option value="gpt-4o-mini">gpt-4o-mini</option>
                      <option value="gpt-4.1">gpt-4.1</option>
                      <option value="gpt-4.1-mini">gpt-4.1-mini</option>
                      <option value="gpt-5">gpt-5</option>
                      <option value="gpt-5-mini">gpt-5-mini</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Voice</label>
                <select 
                  className="w-full p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all text-slate-200 mb-2"
                  value={voice}
                  onChange={(e) => setVoice(e.target.value)}
                >
                  {modelCategory === 'LLM Realtime' ? (
                    <>
                      <option value="alloy">Alloy (OpenAI)</option>
                      <option value="echo">Echo (OpenAI)</option>
                      <option value="fable">Fable (OpenAI)</option>
                      <option value="nova">Nova (OpenAI)</option>
                      <option value="shimmer">Shimmer (OpenAI)</option>
                    </>
                  ) : (
                    <>
                      <option value="en-US-AvaMultilingualNeural">Ava (Female, conversational)</option>
                      <option value="en-US-Ava:DragonHDLatestNeural">Ava HD (Female, friendly)</option>
                      <option value="en-US-AndrewMultilingualNeural">Andrew (Male, conversational)</option>
                      <option value="en-US-GuyMultilingualNeural">Guy (Male, professional)</option>
                      <option value="zh-CN-XiaochenMultilingualNeural">Xiaochen (Female, assistant)</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">Session Config (JSON)</label>
                <textarea 
                  className="w-full h-48 p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-xs font-mono focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all resize-none custom-scrollbar text-slate-300 placeholder:text-slate-600" 
                  value={sessionConfig}
                  onChange={(e) => setSessionConfig(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 uppercase tracking-wider">System Prompt</label>
                <textarea 
                  className="w-full h-32 p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all resize-none custom-scrollbar text-slate-200 placeholder:text-slate-600" 
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Background Context */}
      <div className="flex-1 flex flex-col min-h-0">
        <h2 className="flex items-center text-lg font-semibold mb-4 text-blue-400 flex-shrink-0">
          <FileText className="w-5 h-5 mr-2" />
          Background Context
        </h2>
        <textarea 
          className="w-full flex-1 p-2.5 bg-slate-900/50 border border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all resize-none custom-scrollbar text-slate-200 placeholder:text-slate-600" 
          placeholder="Paste background context here..."
          value={backgroundContext}
          onChange={(e) => setBackgroundContext(e.target.value)}
        />
      </div>
    </div>
  );
}
