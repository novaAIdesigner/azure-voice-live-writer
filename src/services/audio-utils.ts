export class AudioRecorder {
    private mediaStream: MediaStream | null = null;
    private audioContext: AudioContext | null = null;
    private processor: ScriptProcessorNode | null = null;
    private source: MediaStreamAudioSourceNode | null = null;
    private onAudioData: (data: Int16Array) => void;
    private isRecording: boolean = false;

    constructor(onAudioData: (data: Int16Array) => void) {
        this.onAudioData = onAudioData;
    }

    async start() {
        if (this.isRecording) return;

        try {
            this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            // Azure Voice Live / OpenAI Realtime often expects 24kHz
            this.audioContext = new AudioContext({ sampleRate: 24000 });
            this.source = this.audioContext.createMediaStreamSource(this.mediaStream);
            
            // Use ScriptProcessor for raw audio access
            // Buffer size 4096 provides good balance between latency and performance for JS
            this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
            
            this.processor.onaudioprocess = (e) => {
                if (!this.isRecording) return;
                const inputData = e.inputBuffer.getChannelData(0);
                const pcm16 = this.floatTo16BitPCM(inputData);
                this.onAudioData(pcm16);
            };

            this.source.connect(this.processor);
            this.processor.connect(this.audioContext.destination);
            this.isRecording = true;
        } catch (error) {
            console.error("Error starting audio recording:", error);
            throw error;
        }
    }

    stop() {
        this.isRecording = false;
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
        if (this.processor) {
            this.processor.disconnect();
            this.processor = null;
        }
        if (this.source) {
            this.source.disconnect();
            this.source = null;
        }
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }
    }

    private floatTo16BitPCM(float32Array: Float32Array): Int16Array {
        const int16Array = new Int16Array(float32Array.length);
        for (let i = 0; i < float32Array.length; i++) {
            const s = Math.max(-1, Math.min(1, float32Array[i]));
            int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        return int16Array;
    }
}

export class AudioPlayer {
    private audioContext: AudioContext | null = null;
    private nextStartTime: number = 0;
    private activeSources: AudioBufferSourceNode[] = [];

    constructor() {
        // Initialize context lazily or on user interaction if possible, 
        // but here we prepare it.
        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            this.audioContext = new AudioContextClass({ sampleRate: 24000 });
        } catch (e) {
            console.error("AudioContext not supported", e);
        }
    }

    async play(pcm16Data: Int16Array) {
        if (!this.audioContext) {
            this.audioContext = new AudioContext({ sampleRate: 24000 });
        }
        if (this.audioContext.state === 'suspended') {
            await this.audioContext.resume();
        }

        const float32Data = this.int16ToFloat32(pcm16Data);
        const buffer = this.audioContext.createBuffer(1, float32Data.length, 24000);
        buffer.getChannelData(0).set(float32Data);

        const source = this.audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(this.audioContext.destination);

        const currentTime = this.audioContext.currentTime;
        // Schedule next chunk to play immediately after the previous one
        // If we fell behind (nextStartTime < currentTime), play immediately
        const startTime = Math.max(currentTime, this.nextStartTime);
        
        source.start(startTime);
        this.nextStartTime = startTime + buffer.duration;

        this.activeSources.push(source);
        source.onended = () => {
            this.activeSources = this.activeSources.filter(s => s !== source);
        };
    }

    clear() {
        // Stop all currently playing sources
        this.activeSources.forEach(source => {
            try {
                source.stop();
            } catch (e) {
                // Ignore errors if source already stopped
            }
        });
        this.activeSources = [];
        
        // Reset timing
        if (this.audioContext) {
            this.nextStartTime = this.audioContext.currentTime;
        }
    }

    reset() {
        // We don't close the context to allow reuse, but we reset timing
        if (this.audioContext) {
            this.nextStartTime = this.audioContext.currentTime;
        }
    }

    stop() {
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }
    }

    private int16ToFloat32(int16Array: Int16Array): Float32Array {
        const float32Array = new Float32Array(int16Array.length);
        for (let i = 0; i < int16Array.length; i++) {
            // Int16Array values are already signed (-32768 to 32767)
            // Just normalize to [-1.0, 1.0]
            float32Array[i] = int16Array[i] / 32768.0;
        }
        return float32Array;
    }
}
