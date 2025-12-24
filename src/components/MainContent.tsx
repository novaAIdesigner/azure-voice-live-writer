import { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Play, PenTool, Headphones, Download, Wand2, Upload, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import type { LogEntry } from './ActivityLog';
import { VoiceLiveClient } from '../services/VoiceLiveClient';
import { DEFAULT_SESSION_CONFIG } from '../lib/constants';

interface MainContentProps {
  backgroundContext: string;
  endpoint: string;
  apiKey: string;
  deployment: string;
  modelCategory: string;
  voice: string;
  sessionConfig: string;
  systemPrompt: string;
  contentType: string;
  addLog: (log: Omit<LogEntry, 'id' | 'timestamp'>) => void;
  setConnectionStatus: (status: string) => void;
}

export function MainContent({ backgroundContext, endpoint, apiKey, deployment, modelCategory, voice, sessionConfig, systemPrompt, contentType, addLog, setConnectionStatus }: MainContentProps) {
  const [activeTab, setActiveTab] = useState<'interview' | 'writing' | 'podcast'>('interview');
  const [isRecording, setIsRecording] = useState(false);
  const [isInterviewStarted, setIsInterviewStarted] = useState(false);
  const [generatedContent, setGeneratedContent] = useState('');
  const [interviewPlan, setInterviewPlan] = useState<any[]>([]);
  
  // Refs for latest props to avoid stale closures in callbacks
  const backgroundContextRef = useRef(backgroundContext);
  
  useEffect(() => {
    backgroundContextRef.current = backgroundContext;
  }, [backgroundContext]);

  // Podcast State
  const [voiceType, setVoiceType] = useState<'standard' | 'clone'>('standard');
  const [beautify, setBeautify] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [clonedVoiceReady, setClonedVoiceReady] = useState(false);
  const [isGeneratingPodcast, setIsGeneratingPodcast] = useState(false);
  const [podcastUrl, setPodcastUrl] = useState<string | null>(null);

  const clientRef = useRef<VoiceLiveClient | null>(null);

  useEffect(() => {
    return () => {
      if (clientRef.current) {
        clientRef.current.disconnect();
      }
    };
  }, []);

  const handleStartInterview = async () => {
    if (!backgroundContext.trim()) {
      alert("Please provide background context in the settings panel before starting the interview.");
      return;
    }
    if (!endpoint || !apiKey) {
      alert("Please provide Endpoint and API Key in the settings panel.");
      return;
    }
    
    addLog({
      type: 'system',
      message: 'Initializing Voice Live Client...',
      icon: <CheckCircle2 className="w-3 h-3" />
    });

    try {
      // Parse config and tools
      let configStr = sessionConfig || DEFAULT_SESSION_CONFIG;
      
      // Replace {contentType} in systemPrompt first
      const resolvedSystemPrompt = systemPrompt.replace('{contentType}', contentType);

      // Use JSON.stringify to properly escape special characters (quotes, newlines, etc.)
      // slice(1, -1) removes the surrounding quotes added by stringify
      const safeSystemPrompt = JSON.stringify(resolvedSystemPrompt).slice(1, -1);
      configStr = configStr.replace('{systemPrompt}', safeSystemPrompt);
      
      let configJson;
      try {
        configJson = JSON.parse(configStr);
      } catch (e) {
        console.error("Failed to parse session config", e);
        alert("Invalid Session Config JSON");
        return;
      }

      const client = new VoiceLiveClient({
        endpoint,
        apiKey,
        deploymentOrModel: deployment,
        modelCategory,
        voice,
        systemPrompt: configJson.instructions || resolvedSystemPrompt
      });

      // Register Tools
      if (configJson.tools) {
        client.setTools(configJson.tools);
      }

      // Register Functions
      client.registerFunction('get_background_context', () => {
        const currentContext = backgroundContextRef.current;
        console.log('get_background_context called. Context length:', currentContext.length);
        addLog({ type: 'function', message: 'Called get_background_context', data: { contextLength: currentContext.length } });
        return { context: currentContext };
      });

      client.registerFunction('update_interview_plan', (args: any) => {
        addLog({ type: 'function', message: 'Called update_interview_plan', data: args });
        if (args.items) {
            setInterviewPlan(args.items);
        } else if (Array.isArray(args)) {
            // Handle case where model returns array directly
            setInterviewPlan(args);
        } else {
            console.warn('update_interview_plan called without items array', args);
        }
        return { status: 'success', message: 'Plan updated' };
      });

      client.registerFunction('generate_draft', (args: any) => {
        addLog({ type: 'function', message: 'Called generate_draft', data: args });
        if (args.content) {
            setGeneratedContent(args.content);
            setActiveTab('writing');
        }
        return { status: 'success', message: 'Draft generated' };
      });
      
      // Add demo functions from doc
      client.registerFunction('get_current_time', (args: any) => {
         addLog({ type: 'function', message: 'Called get_current_time', data: args });
         return { time: new Date().toLocaleTimeString() };
      });

      client.onStatusChange = (status) => {
        addLog({ type: 'system', message: `Status: ${status}` });
        setConnectionStatus(status);
        if (status === 'Error' || status === 'Disconnected') {
          setIsInterviewStarted(false);
          setIsRecording(false);
        }
      };

      client.onError = (err) => {
        addLog({ type: 'error', message: err });
        setIsInterviewStarted(false);
        setIsRecording(false);
      };

      client.onToolCall = (name, args) => {
        addLog({ type: 'function', message: `Executing tool: ${name}`, data: args });
      };

      client.onToolResult = (name, result) => {
        addLog({ type: 'function', message: `Tool result: ${name}`, data: result });
      };

      client.onSpeechStart = () => {
        addLog({ type: 'system', message: 'User started speaking' });
      };

      client.onSpeechStop = () => {
        addLog({ type: 'system', message: 'User stopped speaking' });
      };

      await client.connect();
      clientRef.current = client;

      // Only set started if we didn't fail immediately (though connect is async void in client currently)
      // Better to rely on onStatusChange for 'Connected' state, but for now let's assume if no error thrown
      setIsInterviewStarted(true);
      setIsRecording(true);
      
      addLog({
        type: 'system',
        message: 'Connected to Voice Live Agent',
        icon: <CheckCircle2 className="w-3 h-3" />
      });

    } catch (error) {
      console.error(error);
      addLog({ type: 'error', message: 'Failed to start interview' });
    }
  };

  const handleStopInterview = () => {
    if (clientRef.current) {
      clientRef.current.disconnect();
      clientRef.current = null;
    }
    setIsInterviewStarted(false);
    setIsRecording(false);
    addLog({ type: 'system', message: 'Interview stopped' });
  };

  const handleGenerateDraft = () => {
    // Mock generation
    setGeneratedContent("This is a generated draft based on the interview. It covers the key achievements of the year, including the Spring Festival Red Packet campaign and the Double 11 success. The technical challenges were significant, but the team overcame them with resilience and innovation.");
    setActiveTab('writing');
  };

  const handleCloneVoice = () => {
    setIsCloning(true);
    setTimeout(() => {
      setIsCloning(false);
      setClonedVoiceReady(true);
    }, 2000);
  };

  const handlePreviewVoice = () => {
    alert("Playing voice preview...");
  };

  const handleGeneratePodcast = () => {
    setIsGeneratingPodcast(true);
    setTimeout(() => {
      setIsGeneratingPodcast(false);
      setPodcastUrl("https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"); // Mock URL
    }, 3000);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-slate-700/50 bg-slate-900/20">
        <div className="flex space-x-1 bg-slate-900/50 p-1 rounded-lg border border-slate-700/50">
          <button
            onClick={() => setActiveTab('interview')}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all duration-200",
              activeTab === 'interview' 
                ? "bg-slate-700 text-white shadow-sm" 
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            )}
          >
            Interview
          </button>
          <button
            onClick={() => setActiveTab('writing')}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all duration-200",
              activeTab === 'writing' 
                ? "bg-slate-700 text-white shadow-sm" 
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            )}
          >
            Writing
          </button>
          <button
            onClick={() => setActiveTab('podcast')}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 flex items-center",
              activeTab === 'podcast' 
                ? "bg-slate-700 text-white shadow-sm" 
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            )}
          >
            <Headphones className="w-4 h-4 mr-2" />
            Podcast
          </button>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-hidden flex flex-col relative">
        {activeTab === 'interview' && (
          <div className="flex-1 flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-slate-200">Interview Plan & Notes</h2>
              <div className="flex space-x-2">
                <button 
                  onClick={isRecording ? handleStopInterview : handleStartInterview}
                  disabled={!isInterviewStarted && isRecording} // Disable if stopping
                  className={cn(
                    "flex items-center px-4 py-2 rounded-md text-white transition-all shadow-lg",
                    !isInterviewStarted ? "bg-slate-700 text-slate-500 cursor-not-allowed shadow-none" :
                    isRecording 
                      ? "bg-red-500 hover:bg-red-600 shadow-red-500/20" 
                      : "bg-blue-600 hover:bg-blue-500 shadow-blue-500/20"
                  )}
                >
                  {isRecording ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
                  {isRecording ? "Stop Session" : "Start Mic"}
                </button>
                <button 
                  onClick={handleStartInterview}
                  disabled={isInterviewStarted}
                  className={cn(
                    "flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-500 transition-all shadow-lg shadow-green-500/20",
                    isInterviewStarted && "opacity-50 cursor-not-allowed bg-slate-700 text-slate-400 shadow-none hover:bg-slate-700"
                  )}
                >
                  <Play className="w-4 h-4 mr-2" />
                  {isInterviewStarted ? "Interview Active" : "Start Interview"}
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-4 custom-scrollbar pr-2">
              {!isInterviewStarted ? (
                <div className="text-center text-slate-600 mt-10 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
                    <Mic className="w-8 h-8 text-slate-600" />
                  </div>
                  Press "Start Interview" to begin planning.
                </div>
              ) : interviewPlan.length === 0 ? (
                <div className="text-center text-slate-500 mt-10 italic animate-pulse">
                   Agent is analyzing context and generating interview plan...
                </div>
              ) : (
                <div className="space-y-4">
                    {interviewPlan.map((item) => (
                        <div key={item.id} className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <span className={cn(
                                        "text-xs font-bold px-2 py-1 rounded uppercase mr-2",
                                        item.goss_category === 'Goal' ? "bg-blue-900 text-blue-300" :
                                        item.goss_category === 'Obstacle' ? "bg-red-900 text-red-300" :
                                        item.goss_category === 'Solution' ? "bg-green-900 text-green-300" :
                                        "bg-purple-900 text-purple-300"
                                    )}>
                                        {item.goss_category}
                                    </span>
                                    <span className="text-slate-200 font-medium">{item.topic}</span>
                                </div>
                                <span className={cn(
                                    "text-xs px-2 py-1 rounded-full",
                                    item.status === 'completed' ? "bg-green-500/20 text-green-400" :
                                    item.status === 'in_progress' ? "bg-yellow-500/20 text-yellow-400" :
                                    "bg-slate-700 text-slate-400"
                                )}>
                                    {item.status === 'completed' ? 'Completed' : item.status === 'in_progress' ? 'In Progress' : 'Pending'}
                                </span>
                            </div>
                            {item.notes && item.notes.length > 0 && (
                                <ul className="mt-2 space-y-1">
                                    {item.notes.map((note: string, idx: number) => (
                                        <li key={idx} className="text-sm text-slate-400 flex items-start">
                                            <span className="mr-2">•</span>
                                            {note}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'writing' && (
          <div className="flex-1 flex flex-col">
             <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-slate-200">Draft Content</h2>
              <button 
                onClick={handleGenerateDraft}
                className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-500 transition-all shadow-lg shadow-purple-500/20"
              >
                <PenTool className="w-4 h-4 mr-2" />
                Generate Draft
              </button>
            </div>
            <textarea 
              className="flex-1 w-full p-4 bg-slate-900/50 border border-slate-700 rounded-lg resize-none font-mono text-sm text-slate-300 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 outline-none transition-all custom-scrollbar placeholder:text-slate-600" 
              placeholder="Generated content will appear here..." 
              value={generatedContent}
              onChange={(e) => setGeneratedContent(e.target.value)}
            />
          </div>
        )}

        {activeTab === 'podcast' && (
          <div className="flex-1 flex flex-col space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-slate-200">Podcast Generator</h2>
            </div>

            {!generatedContent ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-600">
                <PenTool className="w-12 h-12 mb-4 opacity-20" />
                <p>Please generate writing content first.</p>
                <button 
                  onClick={() => setActiveTab('writing')}
                  className="mt-4 text-blue-400 hover:text-blue-300 hover:underline"
                >
                  Go to Writing
                </button>
              </div>
            ) : (
              <div className="flex-1 flex flex-col space-y-8 overflow-y-auto custom-scrollbar pr-2">
                {/* Voice Selection */}
                <div className="bg-slate-900/30 p-6 rounded-xl border border-slate-700/50">
                  <h3 className="text-md font-medium mb-4 flex items-center text-slate-300">
                    <Mic className="w-4 h-4 mr-2 text-blue-400" />
                    Voice Settings
                  </h3>
                  
                  <div className="flex space-x-6 mb-6">
                    <label className="flex items-center space-x-2 cursor-pointer group">
                      <input 
                        type="radio" 
                        name="voiceType" 
                        checked={voiceType === 'standard'} 
                        onChange={() => setVoiceType('standard')}
                        className="text-blue-500 focus:ring-blue-500 bg-slate-800 border-slate-600"
                      />
                      <span className="text-slate-300 group-hover:text-white transition-colors">Platform Standard</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer group">
                      <input 
                        type="radio" 
                        name="voiceType" 
                        checked={voiceType === 'clone'} 
                        onChange={() => setVoiceType('clone')}
                        className="text-blue-500 focus:ring-blue-500 bg-slate-800 border-slate-600"
                      />
                      <span className="text-slate-300 group-hover:text-white transition-colors">Voice Cloning (One-Shot)</span>
                    </label>
                  </div>

                  {voiceType === 'standard' ? (
                    <div className="max-w-md">
                      <select className="w-full p-2.5 bg-slate-800 border border-slate-600 rounded-lg text-sm text-slate-200 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none">
                        <option>en-US-JennyNeural (Female)</option>
                        <option>en-US-GuyNeural (Male)</option>
                        <option>zh-CN-XiaoxiaoNeural (Female)</option>
                        <option>zh-CN-YunxiNeural (Male)</option>
                      </select>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center space-x-4">
                        <button 
                          onClick={handleCloneVoice}
                          disabled={isCloning || clonedVoiceReady}
                          className={cn(
                            "flex items-center px-4 py-2 rounded-md text-sm font-medium transition-all",
                            clonedVoiceReady 
                              ? "bg-green-500/20 text-green-400 border border-green-500/50" 
                              : "bg-slate-800 border border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
                          )}
                        >
                          {isCloning ? (
                            "Cloning..."
                          ) : clonedVoiceReady ? (
                            <>
                              <Upload className="w-4 h-4 mr-2" />
                              Voice Cloned
                            </>
                          ) : (
                            <>
                              <Mic className="w-4 h-4 mr-2" />
                              Record Reference (10s)
                            </>
                          )}
                        </button>
                        
                        <label className="flex items-center space-x-2 cursor-pointer select-none group">
                          <input 
                            type="checkbox" 
                            checked={beautify}
                            onChange={(e) => setBeautify(e.target.checked)}
                            className="rounded text-blue-500 focus:ring-blue-500 bg-slate-800 border-slate-600"
                          />
                          <span className="flex items-center text-sm text-slate-400 group-hover:text-slate-200 transition-colors">
                            <Wand2 className="w-3 h-3 mr-1 text-purple-400" />
                            Voice Beautification
                          </span>
                        </label>
                      </div>
                      
                      {clonedVoiceReady && (
                        <button 
                          onClick={handlePreviewVoice}
                          className="text-sm text-blue-400 hover:text-blue-300 hover:underline flex items-center"
                        >
                          <Play className="w-3 h-3 mr-1" />
                          Preview Cloned Voice
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Generation Action */}
                <div className="flex flex-col items-center space-y-4">
                  <button 
                    onClick={handleGeneratePodcast}
                    disabled={isGeneratingPodcast || (voiceType === 'clone' && !clonedVoiceReady)}
                    className={cn(
                      "w-full max-w-md py-3 rounded-lg text-white font-medium flex items-center justify-center transition-all shadow-lg",
                      isGeneratingPodcast 
                        ? "bg-slate-700 cursor-not-allowed text-slate-400" 
                        : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 shadow-blue-500/20"
                    )}
                  >
                    {isGeneratingPodcast ? (
                      "Generating Podcast..."
                    ) : (
                      <>
                        <Headphones className="w-5 h-5 mr-2" />
                        Generate Podcast from Writing
                      </>
                    )}
                  </button>

                  {podcastUrl && (
                    <div className="w-full max-w-md bg-slate-800 p-4 rounded-lg border border-slate-700 shadow-lg animate-in fade-in slide-in-from-bottom-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-slate-300">Generated Podcast</span>
                        <a 
                          href={podcastUrl} 
                          download="podcast.mp3"
                          className="text-xs flex items-center text-slate-400 hover:text-white transition-colors"
                        >
                          <Download className="w-3 h-3 mr-1" />
                          Download
                        </a>
                      </div>
                      <audio controls className="w-full h-8 opacity-90 hover:opacity-100 transition-opacity" src={podcastUrl}>
                        Your browser does not support the audio element.
                      </audio>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
