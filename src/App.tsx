import { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { SettingsPanel } from './components/SettingsPanel';
import { MainContent } from './components/MainContent';
import { StatsPanel } from './components/StatsPanel';
import { ActivityLog, type LogEntry } from './components/ActivityLog';
import { DEFAULT_BACKGROUND_CONTEXT, DEFAULT_SESSION_CONFIG, DEFAULT_SYSTEM_PROMPT } from './lib/constants';
import { getCookie, setCookie } from './lib/utils';

function App() {
  const [backgroundContext, setBackgroundContext] = useState(DEFAULT_BACKGROUND_CONTEXT);
  
  // Settings State with Cookie Persistence
  const [endpoint, setEndpoint] = useState(() => getCookie('endpoint') || 'https://build2025-demo-resource.services.ai.azure.com/api/projects/build2025-demo');
  const [apiKey, setApiKey] = useState(() => getCookie('apiKey') || '');
  const [deployment, setDeployment] = useState(() => getCookie('deployment') || 'gpt-4o');
  const [modelCategory, setModelCategory] = useState('ASR+LLM+TTS');
  const [voice, setVoice] = useState('en-US-AvaMultilingualNeural');
  
  // Other Settings State
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
  const [sessionConfig, setSessionConfig] = useState(DEFAULT_SESSION_CONFIG);
  const [contentType, setContentType] = useState('Year-end Summary');
  const [customContentType, setCustomContentType] = useState('');

  // Logs State
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [connectionStatus, setConnectionStatus] = useState('Disconnected');

  const addLog = (log: Omit<LogEntry, 'id' | 'timestamp'>) => {
    const newLog: LogEntry = {
      ...log,
      id: Math.random().toString(36).substring(7),
      timestamp: new Date().toLocaleTimeString(),
    };
    setLogs(prev => [...prev, newLog]);
  };

  // Persist Endpoint and API Key
  useEffect(() => {
    setCookie('endpoint', endpoint);
  }, [endpoint]);

  useEffect(() => {
    setCookie('apiKey', apiKey);
  }, [apiKey]);

  useEffect(() => {
    setCookie('deployment', deployment);
  }, [deployment]);

  return (
    <Layout
      connectionStatus={connectionStatus}
      sidebar={
        <SettingsPanel 
          backgroundContext={backgroundContext} 
          setBackgroundContext={setBackgroundContext}
          endpoint={endpoint}
          setEndpoint={setEndpoint}
          apiKey={apiKey}
          setApiKey={setApiKey}
          deployment={deployment}
          setDeployment={setDeployment}
          modelCategory={modelCategory}
          setModelCategory={setModelCategory}
          voice={voice}
          setVoice={setVoice}
          systemPrompt={systemPrompt}
          setSystemPrompt={setSystemPrompt}
          sessionConfig={sessionConfig}
          setSessionConfig={setSessionConfig}
          contentType={contentType}
          setContentType={setContentType}
          customContentType={customContentType}
          setCustomContentType={setCustomContentType}
        />
      }
      main={
        <MainContent 
          backgroundContext={backgroundContext}
          endpoint={endpoint}
          apiKey={apiKey}
          deployment={deployment}
          modelCategory={modelCategory}
          voice={voice}
          sessionConfig={sessionConfig}
          systemPrompt={systemPrompt}
          contentType={contentType === 'Custom' ? customContentType : contentType}
          addLog={addLog}
          setConnectionStatus={setConnectionStatus}
        />
      }
      activityLog={<ActivityLog logs={logs} />}
      stats={<StatsPanel />}
    />
  );
}

export default App;
