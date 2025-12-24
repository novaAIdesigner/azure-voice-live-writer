import { 
    VoiceLiveClient as SDKClient, 
    VoiceLiveSession,
    type VoiceLiveSubscription,
    type ConnectedEventArgs,
    type DisconnectedEventArgs,
    type ErrorEventArgs,
    type ConnectionContext,
    type SessionContext
} from '@azure/ai-voicelive';
import { AzureKeyCredential } from '@azure/core-auth';
import { AudioRecorder, AudioPlayer } from './audio-utils';

export type VoiceLiveConfig = {
    endpoint: string;
    apiKey: string;
    deploymentOrModel: string;
    systemPrompt: string;
    voice: string;
    modelCategory: string;
};

export type Tool = {
    type: 'function';
    name: string;
    description: string;
    parameters: Record<string, any>;
};

export class VoiceLiveClient {
    private client: SDKClient | null = null;
    private session: VoiceLiveSession | null = null;
    private subscription: VoiceLiveSubscription | null = null;
    private audioRecorder: AudioRecorder | null = null;
    private audioPlayer: AudioPlayer | null = null;
    private config: VoiceLiveConfig;
    private tools: Tool[] = [];
    private availableFunctions: Record<string, Function> = {};
    
    // Event callbacks
    public onStatusChange: (status: string) => void = () => {};
    public onMessage: (message: any) => void = () => {};
    public onError: (error: string) => void = () => {};
    public onToolCall: (name: string, args: any) => void = () => {};
    public onToolResult: (name: string, result: any) => void = () => {};
    public onSpeechStart: () => void = () => {};
    public onSpeechStop: () => void = () => {};

    // State tracking
    private pendingFunctionCalls: Record<string, { name: string, callId: string, arguments: string }> = {};

    constructor(config: VoiceLiveConfig) {
        this.config = config;
        this.audioPlayer = new AudioPlayer();
        // AudioRecorder gives Int16Array, we need to send it to SDK
        this.audioRecorder = new AudioRecorder((data) => this.sendAudio(data));
    }

    registerFunction(name: string, fn: Function) {
        this.availableFunctions[name] = fn;
    }

    setTools(tools: Tool[]) {
        this.tools = tools;
    }

    async connect() {
        try {
            this.onStatusChange('Connecting...');

            const credential = new AzureKeyCredential(this.config.apiKey);
            
            // Initialize SDK Client
            this.client = new SDKClient(this.config.endpoint, credential, {
                apiVersion: '2024-10-01-preview' 
            });

            // Start Session
            this.session = await this.client.startSession(this.config.deploymentOrModel);

            // Subscribe to events
            // Cast to any to allow extra properties like onInputSpeechStarted which might be missing in types
            this.subscription = this.session.subscribe({
                onConnected: async (args: ConnectedEventArgs, _context: ConnectionContext) => {
                    console.log('Connected:', args);
                    this.onStatusChange('Connected');
                },
                onDisconnected: async (args: DisconnectedEventArgs, _context: ConnectionContext) => {
                    console.log('Disconnected:', JSON.stringify(args, null, 2));
                    this.onStatusChange('Disconnected');
                    this.audioRecorder?.stop();
                },
                onError: async (args: ErrorEventArgs, _context: ConnectionContext) => {
                    console.error('Error:', JSON.stringify(args, null, 2));
                    // Extract detailed error info if available
                    let errorMessage = args.error.message;
                    if ((args.error as any).context) {
                        errorMessage += ` (Context: ${(args.error as any).context})`;
                    }
                    this.onError(errorMessage);
                },
                onResponseCreated: async (event: any, _context: SessionContext) => {
                    console.log('Response Created:', event);
                },
                onResponseDone: async (event: any, _context: SessionContext) => {
                    console.log('Response Done:', event);
                },
                onResponseAudioDelta: async (event: any, _context: SessionContext) => {
                    // Play audio
                    if (event.delta && event.delta.byteLength > 0) {
                        // SDK returns Uint8Array (PCM16)
                        // We need to view it as Int16Array
                        let pcm16: Int16Array;
                        if (event.delta instanceof Uint8Array) {
                            // Create a view on the same buffer
                            pcm16 = new Int16Array(event.delta.buffer, event.delta.byteOffset, event.delta.byteLength / 2);
                        } else {
                            // Assuming ArrayBuffer
                            pcm16 = new Int16Array(event.delta);
                        }
                        await this.audioPlayer?.play(pcm16);
                    }
                },
                onResponseOutputItemAdded: async (event: any, _context: SessionContext) => {
                    console.log('Response Output Item Added:', event);
                    if (event.item.type === 'function_call') {
                        this.pendingFunctionCalls[event.item.id] = {
                            name: event.item.name,
                            callId: event.item.call_id,
                            arguments: ''
                        };
                    }
                },
                onResponseFunctionCallArgumentsDelta: async (event: any, _context: SessionContext) => {
                     if (this.pendingFunctionCalls[event.itemId]) {
                         this.pendingFunctionCalls[event.itemId].arguments += event.delta;
                     }
                },
                onResponseFunctionCallArgumentsDone: async (event: any, _context: SessionContext) => {
                    console.log('Response Function Call Arguments Done:', event);
                    const tracked = this.pendingFunctionCalls[event.itemId];
                    if (tracked) {
                        try {
                            let args;
                            try {
                                // Try parsing event.arguments first
                                if (event.arguments) {
                                    args = JSON.parse(event.arguments);
                                }
                            } catch (e) {
                                // If failed, try parsing accumulated arguments
                                console.warn('Failed to parse event.arguments, trying accumulated arguments', e);
                            }

                            if (!args && tracked.arguments) {
                                try {
                                    args = JSON.parse(tracked.arguments);
                                } catch (e) {
                                    console.error('Failed to parse accumulated arguments', e);
                                }
                            }

                            // Handle case where arguments are empty (e.g. function with no params)
                            if (!args && (!tracked.arguments || tracked.arguments.trim() === '')) {
                                console.log('Empty arguments, assuming {}');
                                args = {};
                            }

                            if (!args) {
                                console.error('No valid arguments found for function call');
                                return;
                            }

                            const fn = this.availableFunctions[tracked.name];
                            if (fn) {
                                console.log(`Executing function ${tracked.name} with args:`, args);
                                this.onToolCall(tracked.name, args);
                                const result = await fn(args);
                                console.log(`Function ${tracked.name} result:`, result);
                                this.onToolResult(tracked.name, result);
                                
                                // Send result back
                                await this.session?.addConversationItem({
                                    type: 'function_call_output',
                                    call_id: tracked.callId,
                                    output: JSON.stringify(result)
                                } as any);
                                // Trigger response
                                await this.session?.sendEvent({ type: 'response.create' });
                            } else {
                                console.warn(`Function ${tracked.name} not found`);
                            }
                        } catch (e) {
                            console.error('Error executing function:', e);
                        }
                    }
                },
                // @ts-ignore - These events exist in the protocol but might be missing in SDK types
                onInputSpeechStarted: async (_event: any, _context: SessionContext) => {
                    console.log('Input Speech Started - Barge-in triggered');
                    this.audioPlayer?.clear();
                    this.onSpeechStart();
                },
                // @ts-ignore
                onInputSpeechStopped: async (_event: any, _context: SessionContext) => {
                    console.log('Input Speech Stopped');
                    this.onSpeechStop();
                }
            } as any);

            // Configure Session
            const isOpenAI = this.config.modelCategory === 'LLM Realtime';
            console.log('Configuring Session:', {
                modelCategory: this.config.modelCategory,
                isOpenAI,
                voice: this.config.voice,
                deployment: this.config.deploymentOrModel
            });
            
            await this.session.updateSession({
                instructions: this.config.systemPrompt,
                voice: {
                    type: isOpenAI ? 'openai' : 'azure', 
                    name: this.config.voice
                },
                tools: this.tools.map(t => ({
                    type: 'function',
                    name: t.name,
                    description: t.description,
                    parameters: t.parameters
                }))
            } as any);

            // Start recording
            await this.audioRecorder?.start();

        } catch (error: any) {
            console.error('Connection failed:', error);
            let errorMessage = error.message || 'Connection failed';
            if (error.context) {
                errorMessage += ` (Context: ${error.context})`;
            }
            // Check for specific WebSocket closure codes
            if (error.code === 1006) {
                errorMessage += ' - WebSocket connection lost (Abnormal Closure). Check network or endpoint configuration.';
            }
            this.onError(errorMessage);
            this.onStatusChange('Error');
        }
    }

    async disconnect() {
        if (this.audioRecorder) {
            this.audioRecorder.stop();
        }
        if (this.subscription) {
            await this.subscription.close();
        }
        if (this.session) {
            await this.session.disconnect();
            await this.session.dispose();
        }
        this.onStatusChange('Disconnected');
    }

    async sendAudio(data: Int16Array) {
        if (this.session) {
            try {
                // Convert Int16Array to Uint8Array (bytes)
                const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
                await this.session.sendAudio(bytes);
            } catch (e) {
                // If session is dead, stop recording to prevent flood of errors
                console.warn("Failed to send audio, stopping recorder", e);
                this.audioRecorder?.stop();
            }
        }
    }
}
