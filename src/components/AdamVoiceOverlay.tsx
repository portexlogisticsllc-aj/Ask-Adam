import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookMarked,
  MessageSquareText,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../services/api';
import { AppLang, AskResponse, ChatMessage, VoiceOrbState, VoiceSessionDescriptor } from '../types';

interface Props {
  open: boolean;
  lang: AppLang;
  onChangeLang: (l: AppLang) => void;
  history: ChatMessage[];
  onCommitTurn: (userText: string, response: AskResponse) => void;
  onCloseToText: () => void;
}

const GREETINGS: Record<AppLang, string> = {
  EN: 'As-salamu alaykum. I am Adam. Ask me anything about the Quran, authentic Hadith, or Islamic guidance.',
  AR: 'السلام عليكم ورحمة الله وبركاته. أنا آدم، كيف يمكنني مساعدتك اليوم؟',
  UR: 'السلام علیکم۔ میں آدم ہوں۔ قرآن، صحیح احادیث یا اسلامی رہنمائی کے بارے میں اپنا سوال پوچھیں۔',
  HI: 'अस्सलामु अलैकुम। मैं आदम हूँ। क़ुरआन, सहीह हदीस या इस्लामी मार्गदर्शन के बारे में अपना सवाल पूछें।',
};

const STATE_LABELS: Record<VoiceOrbState, string> = {
  ready: 'Ready · Speak naturally or tap below',
  listening: 'Listening · Speak naturally (pause to send)',
  understanding: 'Transcribing your voice…',
  retrieving: 'Retrieving verified Qur’an & Hadith…',
  speaking: 'Adam is speaking · Speak or tap orb to interrupt',
  muted: 'Microphone muted',
  paused: 'Conversation paused',
  reconnecting: 'Connecting to Adam Voice…',
  error: 'Microphone notice · You can also type below to hear Adam',
};

// Downsample browser AudioContext float32 chunks to crisp 16 kHz 16-bit mono RIFF/WAVE
function encodeWav16kBase64(chunks: Float32Array[], sourceSampleRate: number): string {
  let totalLen = 0;
  for (const c of chunks) totalLen += c.length;
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  const targetRate = 16000;
  const ratio = sourceSampleRate / targetRate;
  const newLen = Math.max(1, Math.round(merged.length / ratio));
  const pcm = new Int16Array(newLen);
  for (let i = 0; i < newLen; i++) {
    const idx = Math.min(merged.length - 1, Math.floor(i * ratio));
    const s = Math.max(-1, Math.min(1, merged[idx]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  const buffer = new ArrayBuffer(44 + pcm.length * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    view.setInt16(44 + i * 2, pcm[i], true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

export const AdamVoiceOverlay: React.FC<Props> = ({
  open,
  lang,
  onChangeLang,
  history,
  onCommitTurn,
  onCloseToText,
}) => {
  const [orbState, setOrbState] = useState<VoiceOrbState>('ready');
  const [audioLevel, setAudioLevel] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isHearingSpeech, setIsHearingSpeech] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [spokenReply, setSpokenReply] = useState('');
  const [lastResponse, setLastResponse] = useState<AskResponse | null>(null);
  const [showRefs, setShowRefs] = useState(false);
  const [sessionInfo, setSessionInfo] = useState<VoiceSessionDescriptor | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [micPermission, setMicPermission] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [quickPrompt, setQuickPrompt] = useState('');

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const playerRef = useRef<HTMLAudioElement | null>(null);
  const audioQueueRef = useRef<{ b64: string; mime: string }[]>([]);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);

  const activeRef = useRef(false);
  const pausedRef = useRef(false);
  const mutedRef = useRef(false);
  const speakerMutedRef = useRef(false);
  const speakingRef = useRef(false);
  const busyRef = useRef(false);
  const hasCommittedTurnRef = useRef(false);
  const sessionModeRef = useRef<string | undefined>(undefined);
  const historyRef = useRef(history);
  const onCommitTurnRef = useRef(onCommitTurn);

  // Real VAD PCM capture refs (with 600ms pre-roll ring buffer, adaptive noise floor & echo cooldown)
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const preRollRef = useRef<Float32Array[]>([]);
  const noiseFloorRef = useRef(0.004);
  const postSpeechUntilRef = useRef(0);
  const speechDetectedRef = useRef(false);
  const speechStartTsRef = useRef(0);
  const lastLoudTsRef = useRef(0);
  const sampleRateRef = useRef(48000);

  pausedRef.current = paused;
  mutedRef.current = muted;
  speakerMutedRef.current = speakerMuted;
  historyRef.current = history;
  onCommitTurnRef.current = onCommitTurn;
  sessionModeRef.current = sessionInfo?.mode;

  const stopPlayback = useCallback(() => {
    audioQueueRef.current = [];
    if (playerRef.current) {
      playerRef.current.pause();
      playerRef.current.currentTime = 0;
      playerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    speakingRef.current = false;
  }, []);

  const stopAllAudioAndSession = useCallback(() => {
    activeRef.current = false;
    busyRef.current = false;
    speechDetectedRef.current = false;
    pcmChunksRef.current = [];
    stopPlayback();

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (dcRef.current) {
      try {
        if (dcRef.current.readyState === 'open' && sessionModeRef.current === 'gemini_live') {
          dcRef.current.send(JSON.stringify({ event_type: 'interaction.complete' }));
        }
        dcRef.current.close();
      } catch {
        // ignore
      }
      dcRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {
        // ignore
      }
      pcRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
    setIsHearingSpeech(false);
  }, [stopPlayback]);

  const interruptAdam = useCallback(() => {
    stopPlayback();
    if (dcRef.current && dcRef.current.readyState === 'open') {
      if (sessionInfo?.mode === 'gemini_live') {
        dcRef.current.send(
          JSON.stringify({
            event_type: 'input',
            content: [{ type: 'text', text: 'Pause and listen to my next question.' }],
            mode: 'immediate',
          })
        );
      } else {
        dcRef.current.send(JSON.stringify({ type: 'response.cancel' }));
      }
    }
    if (activeRef.current && !mutedRef.current && !pausedRef.current) {
      setOrbState('listening');
    }
  }, [sessionInfo?.mode, stopPlayback]);

  // Gapless streaming audio queue so Sentence 1 starts playing IMMEDIATELY while Sentences 2-4 stream!
  const playNextQueuedAudio = useCallback(() => {
    if (speakerMutedRef.current || !activeRef.current) {
      audioQueueRef.current = [];
      speakingRef.current = false;
      if (activeRef.current && !mutedRef.current && !pausedRef.current) setOrbState('listening');
      return;
    }
    const next = audioQueueRef.current.shift();
    if (!next) {
      speakingRef.current = false;
      postSpeechUntilRef.current = Date.now() + 350;
      playerRef.current = null;
      if (activeRef.current && !mutedRef.current && !pausedRef.current) {
        setOrbState('listening');
      }
      return;
    }
    const audio = new Audio(`data:${next.mime};base64,${next.b64}`);
    playerRef.current = audio;
    speakingRef.current = true;
    setOrbState('speaking');
    audio.onended = () => {
      playerRef.current = null;
      playNextQueuedAudio();
    };
    audio.onerror = () => {
      playerRef.current = null;
      playNextQueuedAudio();
    };
    audio.play().catch(() => {
      audioQueueRef.current = [];
      speakingRef.current = false;
      setErrorMsg('Audio autoplay was blocked — tap the Adam orb or Ask below to hear Adam speak.');
    });
  }, []);

  const enqueueNeuralAudio = useCallback(
    (audioB64: string, audioMime = 'audio/mpeg') => {
      if (!audioB64 || speakerMutedRef.current || !activeRef.current) return;
      audioQueueRef.current.push({ b64: audioB64, mime: audioMime });
      if (!speakingRef.current && !playerRef.current) {
        playNextQueuedAudio();
      }
    },
    [playNextQueuedAudio]
  );

  // Single-shot playback (used for greeting / replay)
  const playNeuralAudio = useCallback(
    (audioB64: string, audioMime = 'audio/mpeg', fallbackText = '') => {
      if (speakerMutedRef.current || !activeRef.current) {
        speakingRef.current = false;
        if (activeRef.current && !mutedRef.current && !pausedRef.current) setOrbState('listening');
        return;
      }
      stopPlayback();
      if (audioB64) {
        enqueueNeuralAudio(audioB64, audioMime);
        return;
      }
      if (fallbackText && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(fallbackText);
        speakingRef.current = true;
        setOrbState('speaking');
        u.onend = () => {
          speakingRef.current = false;
          if (activeRef.current && !mutedRef.current && !pausedRef.current) setOrbState('listening');
        };
        window.speechSynthesis.speak(u);
      }
    },
    [enqueueNeuralAudio, stopPlayback]
  );

  // Ultra-low-latency streaming voice turn: CUDA Whisper -> 20ms RAG -> Sentence-1 parallel TTS -> Gapless playback!
  const flushCapturedSpeech = useCallback(async () => {
    if (busyRef.current || !activeRef.current) return;
    const chunks = pcmChunksRef.current;
    pcmChunksRef.current = [];
    speechDetectedRef.current = false;
    setIsHearingSpeech(false);

    if (chunks.length < 4) return;
    busyRef.current = true;
    setErrorMsg('');
    setOrbState('understanding');

    try {
      const wavB64 = encodeWav16kBase64(chunks, sampleRateRef.current);
      const recentHistory = historyRef.current.slice(-6).map((m) => ({ role: m.role, text: m.text }));
      let heardText = '';
      let streamReply = '';

      await api.voiceStream(
        '/voice/audio-turn-stream',
        { audio_wav_b64: wavB64, language: lang, history: recentHistory },
        {
          onTranscript: (ev) => {
            if (!activeRef.current) return;
            heardText = ev.transcript || '';
            if (heardText) {
              hasCommittedTurnRef.current = true;
              setLiveTranscript(heardText);
              setOrbState('retrieving');
            }
          },
          onAudioChunk: (ev) => {
            if (!activeRef.current) return;
            streamReply = streamReply ? `${streamReply} ${ev.text}` : ev.text;
            setSpokenReply(streamReply);
            enqueueNeuralAudio(ev.audio_b64, ev.audio_mime || 'audio/mpeg');
          },
          onDone: (ev) => {
            if (!activeRef.current) return;
            if (!ev.transcript || !ev.response) {
              setOrbState('listening');
              setErrorMsg(
                ev.stt_error
                  ? 'Could not catch that clearly — speak closer to your microphone or type below to hear Adam.'
                  : 'Listening — speak your question clearly.'
              );
              return;
            }
            setLastResponse(ev.response);
            setSpokenReply(ev.response.speech_text);
            onCommitTurnRef.current(ev.transcript, ev.response);
          },
        }
      );
    } catch {
      setOrbState('error');
      setErrorMsg('Could not process voice audio right now. Try speaking again or type below.');
    } finally {
      busyRef.current = false;
    }
  }, [enqueueNeuralAudio, lang]);

  // Direct text-to-Adam-voice streaming turn inside Voice overlay
  const sendQuickVoiceText = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || busyRef.current) return;
      busyRef.current = true;
      hasCommittedTurnRef.current = true;
      setQuickPrompt('');
      setErrorMsg('');
      stopPlayback();
      setLiveTranscript(q);
      setOrbState('retrieving');
      try {
        const recentHistory = historyRef.current.slice(-6).map((m) => ({ role: m.role, text: m.text }));
        let streamReply = '';
        await api.voiceStream(
          '/voice/turn-stream',
          { query: q, language: lang, history: recentHistory },
          {
            onAudioChunk: (ev) => {
              if (!activeRef.current) return;
              streamReply = streamReply ? `${streamReply} ${ev.text}` : ev.text;
              setSpokenReply(streamReply);
              enqueueNeuralAudio(ev.audio_b64, ev.audio_mime || 'audio/mpeg');
            },
            onDone: (ev) => {
              if (!activeRef.current || !ev.response) return;
              setLastResponse(ev.response);
              setSpokenReply(ev.response.speech_text);
              onCommitTurnRef.current(q, ev.response);
            },
          }
        );
      } catch {
        setOrbState('error');
        setErrorMsg('Unable to reach AskAdam backend.');
      } finally {
        busyRef.current = false;
      }
    },
    [enqueueNeuralAudio, lang, stopPlayback]
  );

  // Connect Gemini Live 1 (v1beta WebRTC) when GEMINI_API_KEY is configured
  const startGeminiLiveWebRTC = useCallback(
    async (desc: VoiceSessionDescriptor, mediaStream: MediaStream) => {
      if (!desc.interaction_id || !desc.ephemeral_token) {
        throw new Error('Missing Gemini Live credentials');
      }
      const pc = new RTCPeerConnection();
      pcRef.current = pc;
      const remoteAudio = document.createElement('audio');
      remoteAudio.autoplay = true;
      pc.ontrack = (e) => {
        remoteAudio.srcObject = e.streams[0];
      };
      mediaStream.getTracks().forEach((tr) => pc.addTrack(tr, mediaStream));

      const dc = pc.createDataChannel('events');
      dcRef.current = dc;
      let userBuf = '';
      let modelBuf = '';

      dc.onmessage = async (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          const et = msg.event_type;
          if (et === 'output.transcript.delta' || et === 'output.transcript.stop') {
            if (msg.source === 'user' && msg.text) {
              userBuf = et === 'output.transcript.stop' ? msg.text : userBuf + msg.text;
              setLiveTranscript(userBuf);
              setOrbState('listening');
            } else if (msg.source === 'model' && msg.text) {
              modelBuf = et === 'output.transcript.stop' ? msg.text : modelBuf + msg.text;
              setSpokenReply(modelBuf);
              setOrbState('speaking');
            }
          } else if (et === 'output.interrupted') {
            speakingRef.current = false;
            modelBuf = '';
            if (!mutedRef.current && !pausedRef.current) setOrbState('listening');
          } else if (et === 'interaction.status_update') {
            if (msg.status === 'in_progress') setOrbState('understanding');
            else if (msg.status === 'idle') {
              speakingRef.current = false;
              userBuf = '';
              if (!mutedRef.current && !pausedRef.current) setOrbState('listening');
            }
          } else if (et === 'function_call' && msg.name === 'search_islamic_knowledge') {
            setOrbState('retrieving');
            const args = typeof msg.arguments === 'string' ? JSON.parse(msg.arguments || '{}') : msg.arguments || {};
            const qText = args.query || userBuf || liveTranscript;
            const recentHistory = history.slice(-6).map((m) => ({ role: m.role, text: m.text }));
            const grounded = await api.voiceTurn(qText, args.language || lang, recentHistory);
            setLastResponse(grounded);
            setSpokenReply(grounded.speech_text);
            onCommitTurn(qText, grounded);
            dc.send(
              JSON.stringify({
                event_type: 'function_result',
                call_id: msg.call_id,
                name: msg.name,
                is_error: false,
                result: {
                  verified_answer: grounded.speech_text,
                  quran_references: grounded.quran_cards.map((c) => c.citation),
                  hadith_references: grounded.hadith_cards.map((c) => c.citation),
                  scholarly_references: grounded.scholarly_cards.map((c) => c.citation),
                  abstained: grounded.abstained,
                },
              })
            );
          }
        } catch {
          // ignore
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const { answer_sdp } = await api.exchangeGeminiWebRtc(desc.interaction_id, desc.ephemeral_token, offer.sdp || '');
      if (!answer_sdp) throw new Error('Empty answer_sdp');
      await pc.setRemoteDescription({ type: 'answer', sdp: answer_sdp });
      setOrbState('listening');
    },
    [history, lang, liveTranscript, onCommitTurn]
  );

  // Connect OpenAI Realtime WebRTC when OPENAI_API_KEY is configured
  const startOpenAIRealtime = useCallback(
    async (desc: VoiceSessionDescriptor, mediaStream: MediaStream) => {
      const pc = new RTCPeerConnection();
      pcRef.current = pc;
      const remoteAudio = document.createElement('audio');
      remoteAudio.autoplay = true;
      pc.ontrack = (e) => {
        remoteAudio.srcObject = e.streams[0];
      };
      mediaStream.getTracks().forEach((tr) => pc.addTrack(tr, mediaStream));
      const dc = pc.createDataChannel('oai-events');
      dcRef.current = dc;

      dc.onmessage = async (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'input_audio_buffer.speech_started') setOrbState('listening');
          else if (msg.type === 'conversation.item.input_audio_transcription.completed' && msg.transcript) {
            setLiveTranscript(msg.transcript);
            setOrbState('understanding');
          } else if (msg.type === 'response.audio.delta') setOrbState('speaking');
          else if (msg.type === 'response.done') {
            if (!mutedRef.current && !pausedRef.current) setOrbState('listening');
          } else if (msg.type === 'response.function_call_arguments.done' && msg.name === 'search_islamic_knowledge') {
            setOrbState('retrieving');
            const args = JSON.parse(msg.arguments || '{}');
            const recentHistory = history.slice(-6).map((m) => ({ role: m.role, text: m.text }));
            const grounded = await api.voiceTurn(args.query || liveTranscript, args.language || lang, recentHistory);
            setLastResponse(grounded);
            setSpokenReply(grounded.speech_text);
            onCommitTurn(args.query || liveTranscript, grounded);
            dc.send(
              JSON.stringify({
                type: 'conversation.item.create',
                item: {
                  type: 'function_call_output',
                  call_id: msg.call_id,
                  output: JSON.stringify({
                    verified_answer: grounded.speech_text,
                    quran_references: grounded.quran_cards.map((c) => c.citation),
                    hadith_references: grounded.hadith_cards.map((c) => c.citation),
                    scholarly_references: grounded.scholarly_cards.map((c) => c.citation),
                  }),
                },
              })
            );
            dc.send(JSON.stringify({ type: 'response.create' }));
          }
        } catch {
          // ignore
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const sdpRes = await fetch(desc.realtime_url || 'https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview', {
        method: 'POST',
        body: offer.sdp,
        headers: { Authorization: `Bearer ${desc.ephemeral_token}`, 'Content-Type': 'application/sdp' },
      });
      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
      setOrbState('listening');
    },
    [history, lang, liveTranscript, onCommitTurn]
  );

  // Boot real voice session + Adam's warm Neural Greeting + Real 16 kHz WAV VAD capture
  useEffect(() => {
    if (!open) {
      stopAllAudioAndSession();
      return;
    }

    let cancelled = false;
    activeRef.current = true;
    hasCommittedTurnRef.current = false;
    setErrorMsg('');
    setOrbState('reconnecting');

    const boot = async () => {
      try {
        const desc = await api.createVoiceSession(lang);
        if (cancelled) return;
        sessionModeRef.current = desc.mode;
        setSessionInfo(desc);

        // 1. Play Adam's warm Neural greeting immediately in local_duplex mode!
        if (desc.mode === 'local_duplex' && !hasCommittedTurnRef.current) {
          const greet = GREETINGS[lang] || GREETINGS.EN;
          setSpokenReply(greet);
          api
            .voiceTts(greet, lang)
            .then((tts) => {
              if (!cancelled && activeRef.current && !hasCommittedTurnRef.current) {
                playNeuralAudio(tts.audio_b64, tts.audio_mime, greet);
              }
            })
            .catch(() => {});
        }

        // 2. Request live microphone stream & attach Web Audio Analyser + 16 kHz PCM VAD Recorder
        if (!navigator.mediaDevices?.getUserMedia) {
          setMicPermission('denied');
          setOrbState('ready');
          setErrorMsg('No browser microphone API detected — type below and Adam will answer you aloud.');
          return;
        }

        let mediaStream: MediaStream;
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          });
          if (cancelled) {
            mediaStream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = mediaStream;
          setMicPermission('granted');
        } catch {
          setMicPermission('denied');
          setOrbState('ready');
          setErrorMsg('Microphone permission declined — allow mic access or type below to talk with Adam aloud.');
          return;
        }

        // Branch A: Gemini Live 1 WebRTC
        if (desc.mode === 'gemini_live' && desc.ephemeral_token && desc.interaction_id) {
          await startGeminiLiveWebRTC(desc, mediaStream);
          return;
        }

        // Branch B: OpenAI Realtime WebRTC
        if (desc.mode === 'openai_realtime' && desc.ephemeral_token) {
          await startOpenAIRealtime(desc, mediaStream);
          return;
        }

        // Branch C: Real Full-Duplex 16 kHz WAV VAD + Server STT + Grounded RAG + Neural MP3 Audio
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        sampleRateRef.current = ctx.sampleRate;

        const src = ctx.createMediaStreamSource(mediaStream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);

        // Connect through zero-gain sink so ScriptProcessorNode stays active WITHOUT echoing mic to speakers!
        const processor = ctx.createScriptProcessor(4096, 1, 1);
        const silentSink = ctx.createGain();
        silentSink.gain.value = 0;
        processorRef.current = processor;
        src.connect(processor);
        processor.connect(silentSink);
        silentSink.connect(ctx.destination);

        preRollRef.current = [];
        noiseFloorRef.current = 0.004;

        processor.onaudioprocess = (ev) => {
          if (!activeRef.current || mutedRef.current || pausedRef.current || busyRef.current) return;
          const now = Date.now();
          // Echo-safe gate: never capture Adam's own speaker audio or immediate room reverb
          if (speakingRef.current || now < postSpeechUntilRef.current) {
            preRollRef.current = [];
            speechDetectedRef.current = false;
            return;
          }

          const input = ev.inputBuffer.getChannelData(0);
          const copy = new Float32Array(input);
          let sq = 0;
          for (let i = 0; i < copy.length; i++) sq += copy[i] * copy[i];
          const rms = Math.sqrt(sq / copy.length);

          // Adaptive ambient room noise floor + sensitive laptop-mic voice threshold
          if (!speechDetectedRef.current) {
            noiseFloorRef.current = noiseFloorRef.current * 0.94 + Math.min(rms, 0.025) * 0.06;
            preRollRef.current.push(copy);
            if (preRollRef.current.length > 7) preRollRef.current.shift(); // ~600ms pre-roll!
          }
          const threshold = Math.max(0.011, Math.min(0.035, noiseFloorRef.current * 2.5));

          if (rms > threshold) {
            if (!speechDetectedRef.current) {
              speechDetectedRef.current = true;
              speechStartTsRef.current = now;
              // Prepend 600ms pre-roll so the user's very first syllable is NEVER clipped!
              pcmChunksRef.current = [...preRollRef.current];
              preRollRef.current = [];
              setIsHearingSpeech(true);
            }
            lastLoudTsRef.current = now;
            pcmChunksRef.current.push(copy);
          } else if (speechDetectedRef.current) {
            pcmChunksRef.current.push(copy);
            const silenceMs = now - lastLoudTsRef.current;
            const totalMs = now - speechStartTsRef.current;
            // Crisp 0.95s natural silence pause for snappy conversational turn-taking (max 22s continuous speech)
            if ((silenceMs >= 950 && totalMs >= 420) || totalMs >= 22000) {
              flushCapturedSpeech();
            }
          }
        };

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const tickMeter = () => {
          if (!activeRef.current) return;
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          for (let i = 0; i < freqData.length; i++) sum += freqData[i];
          const level = Math.min(1, sum / (freqData.length * 85));
          setAudioLevel(mutedRef.current || pausedRef.current ? 0 : level);
          rafRef.current = requestAnimationFrame(tickMeter);
        };
        rafRef.current = requestAnimationFrame(tickMeter);

        if (!speakingRef.current) setOrbState('listening');
      } catch {
        setOrbState('error');
        setErrorMsg('Voice session error. Please refresh or type below.');
      }
    };

    boot();
    return () => {
      cancelled = true;
      stopAllAudioAndSession();
    };
    // Session lifecycle strictly bound to open & lang so user turns never tear down/reboot the live session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lang]);

  if (!open) return null;

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((tr) => (tr.enabled = !next));
    }
    if (next) setOrbState('muted');
    else if (!paused) setOrbState(speakingRef.current ? 'speaking' : 'listening');
  };

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    if (next) {
      interruptAdam();
      setOrbState('paused');
    } else if (!muted) {
      setOrbState('listening');
    }
  };

  const dynamicScale = 1 + audioLevel * 0.26 + (isHearingSpeech ? 0.06 : 0);
  const orbAccent =
    orbState === 'error'
      ? 'from-rose-500 to-amber-600'
      : orbState === 'retrieving' || orbState === 'understanding'
      ? 'from-amber-400 via-emerald-500 to-teal-600'
      : orbState === 'speaking'
      ? 'from-emerald-400 via-teal-500 to-cyan-600'
      : orbState === 'muted' || orbState === 'paused'
      ? 'from-slate-500 to-slate-700'
      : 'from-emerald-500 via-teal-600 to-indigo-700';

  const totalRefs =
    (lastResponse?.quran_cards.length || 0) +
    (lastResponse?.hadith_cards.length || 0) +
    (lastResponse?.scholarly_cards.length || 0);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex flex-col justify-between px-5 py-6 overflow-y-auto"
      style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Top Bar */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${isHearingSpeech ? 'bg-amber-400 scale-125' : 'bg-emerald-500'} animate-pulse`} />
          <div>
            <p className="font-serif-display font-bold text-base leading-none">Adam Voice</p>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {sessionInfo?.mode === 'gemini_live'
                ? 'Gemini Live 1 · Real-Time WebRTC'
                : sessionInfo?.mode === 'openai_realtime'
                ? 'OpenAI Realtime · WebRTC'
                : 'Neural Voice · Real-Time WAV Duplex'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={lang}
            onChange={(e) => onChangeLang(e.target.value as AppLang)}
            className="text-xs font-bold px-2.5 py-1.5 rounded-xl card-glass outline-none"
            aria-label="Voice language"
          >
            <option value="EN" className="text-slate-900">EN</option>
            <option value="AR" className="text-slate-900">AR</option>
            <option value="UR" className="text-slate-900">UR</option>
            <option value="HI" className="text-slate-900">HI</option>
          </select>
          <button
            onClick={() => {
              stopAllAudioAndSession();
              onCloseToText();
            }}
            className="px-3 py-1.5 rounded-xl card-glass text-xs font-bold flex items-center gap-1.5"
          >
            <MessageSquareText className="w-3.5 h-3.5" /> Text
          </button>
        </div>
      </div>

      {/* Central Audio-Reactive Elysia Cosmic Orbital Adam Voice Orb */}
      <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center my-4 space-y-4">
        <div className="relative w-56 h-56 flex items-center justify-center">
          {/* Outer rotating golden-violet cosmic orbit */}
          <div
            className="absolute inset-0 rounded-full border border-amber-400/30 orbit-slow transition-transform duration-100"
            style={{ transform: `scale(${1 + audioLevel * 0.36})`, opacity: 0.35 + audioLevel * 0.6 }}
          >
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_12px_#F59E0B]" />
          </div>
          {/* Inner counter-rotating amethyst orbit */}
          <div
            className="absolute inset-5 rounded-full border border-violet-400/45 orbit-reverse transition-transform duration-100"
            style={{ transform: `scale(${1 + audioLevel * 0.24})`, opacity: 0.45 + audioLevel * 0.5 }}
          >
            <span className="absolute bottom-1 right-4 w-2 h-2 rounded-full bg-violet-400 shadow-[0_0_10px_#8B5CF6]" />
          </div>
          <button
            onClick={() => {
              if (orbState === 'speaking') interruptAdam();
              else if (isHearingSpeech) flushCapturedSpeech();
              else if (spokenReply) {
                api
                  .voiceTts(spokenReply, lang)
                  .then((tts) => playNeuralAudio(tts.audio_b64, tts.audio_mime, spokenReply))
                  .catch(() => {});
              }
            }}
            aria-label="Adam Voice Orb"
            className="relative w-36 h-36 rounded-full elysia-gradient shadow-[0_0_52px_-8px_rgba(124,92,252,0.75)] flex flex-col items-center justify-center text-white border-2 border-white/25 transition-transform duration-100"
            style={{ transform: `scale(${dynamicScale})` }}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-amber-200 mb-0.5 opacity-90" aria-hidden="true">
              <path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" />
            </svg>
            <span className="font-serif-display text-2xl font-bold tracking-tight leading-none">Adam</span>
            <span className="text-[9px] font-bold uppercase tracking-[0.16em] opacity-90 mt-1.5">
              {orbState === 'speaking'
                ? 'Tap to interrupt'
                : isHearingSpeech
                ? 'Hearing you · Tap'
                : micPermission === 'granted'
                ? 'Mic Live'
                : orbState}
            </span>
          </button>
        </div>

        <div className="px-4 py-1.5 rounded-full card-glass text-xs font-bold flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>{isHearingSpeech ? 'Hearing your voice… pause to send' : STATE_LABELS[orbState]}</span>
        </div>

        {errorMsg && (
          <div className="w-full rounded-2xl p-3 bg-amber-500/12 border border-amber-500/35 text-xs text-center">
            {errorMsg}
          </div>
        )}

        {/* Live Transcript & Spoken Answer */}
        <div className="w-full card-glass rounded-3xl p-4 space-y-2.5 text-xs">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              You Said
            </p>
            <p className="mt-1 font-semibold text-sm">
              {liveTranscript || 'Speak naturally — e.g. “What is the ruling on shortening prayer while traveling?”'}
            </p>
          </div>

          {spokenReply && (
            <div className="pt-2.5 border-t border-slate-300/25 dark:border-white/10">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Adam’s Spoken Response
              </p>
              <p className="mt-1 leading-relaxed">{spokenReply}</p>
            </div>
          )}

          {lastResponse && totalRefs > 0 && (
            <div className="pt-1.5">
              <button
                onClick={() => setShowRefs(!showRefs)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400"
              >
                <BookMarked className="w-3.5 h-3.5" />
                {showRefs ? 'Hide' : 'View'} {totalRefs} Verified Original Reference{totalRefs === 1 ? '' : 's'}
              </button>
              {showRefs && (
                <div className="mt-2 space-y-2 max-h-36 overflow-y-auto">
                  {[...lastResponse.quran_cards, ...lastResponse.hadith_cards, ...lastResponse.scholarly_cards].map((c, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5 text-[11px]">
                      <p className="font-bold text-emerald-700 dark:text-emerald-300">{c.citation}</p>
                      <p className="mt-0.5 opacity-85">{c.excerpt}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls + Quick Speak/Type Bar */}
      <div className="w-full max-w-md mx-auto space-y-3">
        {/* Instant Speak-or-Type Pill so Adam can talk to you even without a mic */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuickVoiceText(quickPrompt);
          }}
          className="card-glass rounded-2xl p-1.5 flex items-center gap-2 border border-emerald-500/25"
        >
          <input
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="Speak aloud — or type here to hear Adam reply…"
            className="flex-1 bg-transparent px-2.5 py-1.5 text-xs outline-none"
          />
          <button
            type="submit"
            disabled={!quickPrompt.trim()}
            className="w-8 h-8 rounded-xl bg-emerald-600 disabled:opacity-40 text-white flex items-center justify-center shrink-0"
            title="Ask Adam aloud"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="flex items-center justify-center gap-3.5">
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
            className={`w-12 h-12 rounded-full flex items-center justify-center card-glass transition ${
              muted ? 'bg-amber-500/20 text-amber-500 border-amber-500/40' : ''
            }`}
          >
            {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            onClick={togglePause}
            aria-label={paused ? 'Resume conversation' : 'Pause conversation'}
            className="w-12 h-12 rounded-full flex items-center justify-center card-glass transition"
          >
            {paused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
          </button>

          <button
            onClick={() => {
              const next = !speakerMuted;
              setSpeakerMuted(next);
              if (next) interruptAdam();
            }}
            aria-label={speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
            className="w-12 h-12 rounded-full flex items-center justify-center card-glass transition"
          >
            {speakerMuted ? <VolumeX className="w-5 h-5 text-amber-500" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            onClick={() => {
              stopAllAudioAndSession();
              onCloseToText();
            }}
            aria-label="End voice conversation"
            className="w-13 h-13 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg transition"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[10px] text-center opacity-60">
          Real-time Neural Voice active · Transcript & verified references sync automatically
        </p>
      </div>
    </div>,
    document.body
  );
};
