import { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Phone, PhoneOff, Mic, Bot } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAudioPlayback } from "@workspace/integrations-openai-ai-react";
import { useAgents } from "@/hooks/use-data";
import type { Agent } from "@/types";

const WORKLET_PATH = import.meta.env.BASE_URL + "audio-playback-worklet.js";

const LANGUAGE_FLAGS: Record<string, string> = {
  English: "🇺🇸",
  Hindi: "🇮🇳",
  Telugu: "🇮🇳",
  Marathi: "🇮🇳",
  Spanish: "🇪🇸",
  French: "🇫🇷",
  German: "🇩🇪",
};

const VAD_THRESHOLD = 0.012;
const SILENCE_MS = 1400;
const MIN_SPEECH_MS = 300;

type CallPhase = "idle" | "connecting" | "listening" | "user_speaking" | "processing" | "agent_speaking";

interface Message {
  role: "agent" | "user";
  text: string;
  partial?: boolean;
}

interface VoiceTestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialAgent?: Agent;
}

export function VoiceTestModal({ open, onOpenChange, initialAgent }: VoiceTestModalProps) {
  const { data: agents = [] } = useAgents();
  const [selectedAgentId, setSelectedAgentId] = useState<string>(initialAgent?.id ?? "");
  const [phase, setPhase] = useState<CallPhase>("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);

  const conversationIdRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // VAD
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const vadRef = useRef<"waiting" | "speaking" | "silence">("waiting");
  const silenceStartRef = useRef(0);
  const speechStartRef = useRef(0);
  const rafRef = useRef(0);
  const isBusyRef = useRef(false);
  const mimeTypeRef = useRef("audio/webm");

  const playback = useAudioPlayback(WORKLET_PATH);

  const selectedAgent: Agent | undefined =
    initialAgent ?? (agents as Agent[]).find((a: Agent) => a.id === selectedAgentId);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Keep busy ref in sync
  useEffect(() => {
    isBusyRef.current = phase === "processing" || phase === "agent_speaking";
  }, [phase]);

  // Track playback → when done go back to listening
  useEffect(() => {
    if (phase === "agent_speaking" && playback.state === "idle") {
      setPhase("listening");
    }
  }, [playback.state, phase]);

  const stopMic = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try { mediaRecorderRef.current.stop(); } catch { /* ignore */ }
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    vadRef.current = "waiting";
    setMicLevel(0);
  }, []);

  const sendBlob = useCallback(
    async (blob: Blob) => {
      if (!selectedAgent || conversationIdRef.current === null || blob.size < 1500) return;

      setPhase("processing");
      isBusyRef.current = true;

      const base64Audio = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const r = reader.result as string;
          resolve(r.slice(r.indexOf(",") + 1));
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const abort = new AbortController();
      abortRef.current = abort;
      playback.clear();

      const knowledgeCollectionIds = (selectedAgent.knowledgeIds ?? [])
        .map((id) => parseInt(id, 10))
        .filter((n) => !isNaN(n));

      let agentText = "";

      try {
        const res = await fetch(
          `/api/voice-agents/${selectedAgent.id}/conversations/${conversationIdRef.current}/voice-messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
            body: JSON.stringify({
              audio: base64Audio,
              systemPrompt: selectedAgent.prompt,
              agentName: selectedAgent.name,
              greeting: selectedAgent.greeting,
              voiceId: selectedAgent.voiceId,
              language: selectedAgent.language,
              knowledgeCollectionIds,
            }),
            signal: abort.signal,
          }
        );

        if (!res.ok) {
          const txt = await res.text().catch(() => "");
          throw new Error(txt || `HTTP ${res.status}`);
        }

        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        let buf = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const parts = buf.split(/\r?\n\r?\n/);
          buf = parts.pop() ?? "";
          for (const part of parts) {
            const line = part.split(/\r?\n/).find((l) => l.startsWith("data:"));
            if (!line) continue;
            try {
              const ev = JSON.parse(line.slice(5).trim());
              if (ev.done) {
                playback.signalComplete();
                setPhase("agent_speaking");
              } else if (ev.type === "user_transcript" && ev.data) {
                setMessages((prev) => [...prev, { role: "user", text: ev.data }]);
              } else if (ev.type === "transcript" && ev.data) {
                agentText += ev.data;
                setMessages((prev) => {
                  const last = prev[prev.length - 1];
                  if (last?.role === "agent" && last.partial) {
                    return [...prev.slice(0, -1), { role: "agent", text: agentText, partial: true }];
                  }
                  return [...prev, { role: "agent", text: agentText, partial: true }];
                });
              } else if (ev.type === "audio" && ev.data) {
                playback.pushAudio(ev.data);
              } else if (ev.type === "error") {
                throw new Error(ev.error);
              }
            } catch { /* skip malformed */ }
          }
        }
        reader.releaseLock();

        // Finalize partial agent message
        if (agentText) {
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (last?.partial) return [...prev.slice(0, -1), { role: "agent", text: agentText }];
            return prev;
          });
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError("Something went wrong. Please try again.");
        setPhase("listening");
        isBusyRef.current = false;
      }
    },
    [selectedAgent, playback]
  );

  const startVAD = useCallback(() => {
    if (!analyserRef.current) return;
    const analyser = analyserRef.current;
    const data = new Float32Array(analyser.fftSize);

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      analyser.getFloatTimeDomainData(data);
      const rms = Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length);
      setMicLevel(Math.min(1, rms / 0.08));

      if (isBusyRef.current) {
        vadRef.current = "waiting";
        return;
      }

      const now = Date.now();
      if (vadRef.current === "waiting") {
        if (rms > VAD_THRESHOLD) {
          vadRef.current = "speaking";
          speechStartRef.current = now;
          chunksRef.current = [];
          if (mediaRecorderRef.current?.state === "inactive") {
            mediaRecorderRef.current.start(80);
          }
          setPhase("user_speaking");
        }
      } else if (vadRef.current === "speaking") {
        if (rms < VAD_THRESHOLD) {
          vadRef.current = "silence";
          silenceStartRef.current = now;
        }
      } else if (vadRef.current === "silence") {
        if (rms > VAD_THRESHOLD) {
          vadRef.current = "speaking";
        } else if (now - silenceStartRef.current >= SILENCE_MS) {
          const speechDuration = silenceStartRef.current - speechStartRef.current;
          vadRef.current = "waiting";
          setPhase("listening");
          if (speechDuration >= MIN_SPEECH_MS && mediaRecorderRef.current?.state !== "inactive") {
            mediaRecorderRef.current?.stop();
          } else {
            chunksRef.current = [];
          }
        }
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startCall = useCallback(async () => {
    if (!selectedAgent) return;
    setPhase("connecting");
    setError(null);
    try {
      const res = await fetch(`/api/voice-agents/${selectedAgent.id}/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `Test – ${selectedAgent.name}`, agentName: selectedAgent.name }),
      });
      if (!res.ok) throw new Error("Conversation start failed");
      const data = await res.json();
      conversationIdRef.current = data.id;
      await playback.init();

      if (selectedAgent.greeting) {
        setMessages([{ role: "agent", text: selectedAgent.greeting }]);
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg"].find((m) =>
        MediaRecorder.isTypeSupported(m)
      ) ?? "audio/webm";
      mimeTypeRef.current = mime;

      const mr = new MediaRecorder(stream, { mimeType: mime });
      mediaRecorderRef.current = mr;
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
        chunksRef.current = [];
        vadRef.current = "waiting";
        if (blob.size > 1500) void sendBlob(blob);
      };

      setPhase("listening");
      startVAD();
    } catch {
      setError("Could not access microphone. Check browser permissions.");
      setPhase("idle");
    }
  }, [selectedAgent, playback, sendBlob, startVAD]);

  const endCall = useCallback(() => {
    abortRef.current?.abort();
    stopMic();
    setPhase("idle");
    setMessages([]);
    setError(null);
    conversationIdRef.current = null;
    onOpenChange(false);
  }, [stopMic, onOpenChange]);

  // Auto-start when opened with agent
  useEffect(() => {
    if (open && initialAgent && phase === "idle") {
      void startCall();
    }
  }, [open]); // eslint-disable-line

  // Cleanup on close
  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      stopMic();
      setPhase("idle");
      setMessages([]);
      setError(null);
      conversationIdRef.current = null;
    }
  }, [open, stopMic]);

  const phaseLabel = {
    idle: "",
    connecting: "Connecting…",
    listening: "Listening…",
    user_speaking: "Hearing you…",
    processing: "Thinking…",
    agent_speaking: "Speaking…",
  }[phase];

  const isAgentSpeaking = phase === "agent_speaking";
  const isUserSpeaking = phase === "user_speaking";
  const isProcessing = phase === "processing";
  const isLive = phase !== "idle" && phase !== "connecting";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden border-0 shadow-2xl">
        <div className="flex flex-col h-[620px] bg-background">

          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b bg-card">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                <Bot className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm leading-tight">
                  {selectedAgent?.name ?? "Voice Test"}
                </p>
                <p className="text-xs text-muted-foreground leading-tight">
                  {selectedAgent?.role ?? "Select an agent"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {selectedAgent?.language && (
                <Badge variant="secondary" className="text-xs gap-1">
                  {LANGUAGE_FLAGS[selectedAgent.language] ?? ""} {selectedAgent.language}
                </Badge>
              )}
              {isLive && (
                <Badge variant="default" className="text-xs bg-green-500 hover:bg-green-500 gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  Live
                </Badge>
              )}
            </div>
          </div>

          {/* Main area */}
          {phase === "idle" ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-6 px-8">
              {!initialAgent && (
                <div className="w-full space-y-2">
                  <p className="text-sm text-muted-foreground text-center">Select an agent to test</p>
                  <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose an agent…" />
                    </SelectTrigger>
                    <SelectContent>
                      {(agents as Agent[]).map((a: Agent) => (
                        <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex flex-col items-center gap-4 text-center">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                  <Mic className="w-9 h-9 text-primary" />
                </div>
                {selectedAgent ? (
                  <div>
                    <p className="text-sm font-medium">{selectedAgent.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      The conversation starts automatically — just speak naturally.
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Pick an agent above to begin.</p>
                )}
              </div>

              {error && <p className="text-sm text-destructive text-center">{error}</p>}

              <Button
                onClick={() => void startCall()}
                size="lg"
                className="rounded-full px-10 gap-2"
                disabled={!selectedAgent}
              >
                <Phone className="w-4 h-4" /> Start Call
              </Button>
            </div>

          ) : phase === "connecting" ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-5">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
                  <Bot className="w-12 h-12 text-primary" />
                </div>
              </div>
              <p className="text-base font-medium text-muted-foreground">Connecting…</p>
            </div>

          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Agent avatar + status */}
              <div className="flex flex-col items-center gap-3 pt-5 pb-4 px-5">
                <div className="relative">
                  {/* Pulse rings when agent speaking */}
                  {isAgentSpeaking && (
                    <>
                      <motion.div
                        className="absolute inset-0 rounded-full bg-primary/20"
                        animate={{ scale: [1, 1.5, 1.5], opacity: [0.6, 0, 0] }}
                        transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                      />
                      <motion.div
                        className="absolute inset-0 rounded-full bg-primary/15"
                        animate={{ scale: [1, 1.9, 1.9], opacity: [0.4, 0, 0] }}
                        transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut", delay: 0.3 }}
                      />
                    </>
                  )}
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors duration-300 ${
                      isAgentSpeaking
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    <Bot className="w-8 h-8" />
                  </div>
                </div>

                {/* Mic level bars + status */}
                <div className="flex flex-col items-center gap-1.5 w-full">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={phase}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className={`text-xs font-medium ${
                        isUserSpeaking ? "text-primary" : isAgentSpeaking ? "text-green-600" : "text-muted-foreground"
                      }`}
                    >
                      {phaseLabel}
                    </motion.p>
                  </AnimatePresence>

                  {/* Waveform bars */}
                  <div className="flex items-end gap-0.5 h-8">
                    {Array.from({ length: 20 }).map((_, i) => {
                      const variedLevel = micLevel * (0.5 + Math.abs(Math.sin(i * 1.3)) * 0.5);
                      const peakHeight = 10 + Math.abs(Math.sin(i * 0.9)) * 20;
                      return (
                        <motion.div
                          key={i}
                          className={`w-1 rounded-full transition-colors duration-200 ${
                            isUserSpeaking ? "bg-primary" : isAgentSpeaking ? "bg-green-500" : "bg-muted-foreground/30"
                          }`}
                          animate={
                            isAgentSpeaking
                              ? { height: ["4px", `${peakHeight}px`, "4px"] }
                              : isUserSpeaking
                              ? { height: `${4 + variedLevel * 26}px` }
                              : { height: "4px" }
                          }
                          transition={
                            isAgentSpeaking
                              ? { duration: 0.5 + (i % 5) * 0.12, repeat: Infinity, ease: "easeInOut", delay: i * 0.04 }
                              : { duration: 0.08, ease: "easeOut" }
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Transcript */}
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-4 pb-2"
              >
                <div className="space-y-3">
                  {messages.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">
                      Conversation will appear here…
                    </p>
                  )}
                  {messages.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div className="flex flex-col gap-0.5 max-w-[80%]">
                        <span className={`text-[10px] font-medium ${msg.role === "user" ? "text-right text-muted-foreground" : "text-muted-foreground"}`}>
                          {msg.role === "user" ? "You" : selectedAgent?.name ?? "Agent"}
                        </span>
                        <div
                          className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                            msg.role === "user"
                              ? "bg-primary text-primary-foreground rounded-tr-sm"
                              : "bg-muted rounded-tl-sm"
                          } ${msg.partial ? "opacity-80" : ""}`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    </motion.div>
                  ))}

                  {/* Thinking indicator */}
                  {isProcessing && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-start"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-medium text-muted-foreground">
                          {selectedAgent?.name ?? "Agent"}
                        </span>
                        <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1.5 items-center">
                          {[0, 0.15, 0.3].map((delay) => (
                            <motion.div
                              key={delay}
                              className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50"
                              animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
                              transition={{ duration: 0.8, repeat: Infinity, delay }}
                            />
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {error && (
                <p className="text-xs text-destructive text-center px-4 pb-2">{error}</p>
              )}

              {/* End call button */}
              <div className="flex flex-col items-center gap-2 py-4 border-t bg-card/50">
                <Button
                  variant="destructive"
                  onClick={endCall}
                  className="rounded-full px-8 gap-2"
                  size="lg"
                >
                  <PhoneOff className="w-4 h-4" /> End Call
                </Button>
                <p className="text-[11px] text-muted-foreground">
                  {isUserSpeaking
                    ? "Listening to you…"
                    : isAgentSpeaking
                    ? "Agent is speaking…"
                    : isProcessing
                    ? "Processing your message…"
                    : "Speak naturally — conversation is live"}
                </p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
