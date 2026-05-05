import { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Mic, MicOff, Phone, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useVoiceRecorder, useAudioPlayback } from "@workspace/integrations-openai-ai-react";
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

interface Message {
  role: "agent" | "user";
  text: string;
}

interface VoiceTestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialAgent?: Agent;
}

export function VoiceTestModal({ open, onOpenChange, initialAgent }: VoiceTestModalProps) {
  const { data: agents = [] } = useAgents();
  const [selectedAgentId, setSelectedAgentId] = useState<string>(initialAgent?.id ?? "");
  const [callState, setCallState] = useState<"idle" | "connecting" | "connected" | "processing">("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const conversationIdRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { state: recordingState, startRecording, stopRecording } = useVoiceRecorder();
  const playback = useAudioPlayback(WORKLET_PATH);

  const selectedAgent: Agent | undefined =
    initialAgent ?? (agents as Agent[]).find((a: Agent) => a.id === selectedAgentId);

  useEffect(() => {
    if (initialAgent) setSelectedAgentId(initialAgent.id);
  }, [initialAgent]);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      setCallState("idle");
      setMessages([]);
      setError(null);
      conversationIdRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (open && initialAgent && callState === "idle") {
      void startCall();
    }
  }, [open, initialAgent, callState]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const startCall = async () => {
    if (!selectedAgent) return;
    setCallState("connecting");
    setError(null);
    try {
      const res = await fetch(`/api/voice-agents/${selectedAgent.id}/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `Test – ${selectedAgent.name}`, agentName: selectedAgent.name }),
      });
      if (!res.ok) throw new Error("Failed to start conversation");
      const data = await res.json();
      conversationIdRef.current = data.id;
      await playback.init();
      setCallState("connected");
      if (selectedAgent.greeting) {
        setMessages([{ role: "agent", text: selectedAgent.greeting }]);
      }
    } catch {
      setError("Could not connect. Please try again.");
      setCallState("idle");
    }
  };

  const endCall = () => {
    abortRef.current?.abort();
    setCallState("idle");
    setMessages([]);
    conversationIdRef.current = null;
    onOpenChange(false);
  };

  const sendVoiceMessage = useCallback(
    async (audioBlob: Blob) => {
      if (!selectedAgent || conversationIdRef.current === null) return;
      setCallState("processing");
      setError(null);

      const base64Audio = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.slice(result.indexOf(",") + 1));
        };
        reader.onerror = reject;
        reader.readAsDataURL(audioBlob);
      });

      const abortController = new AbortController();
      abortRef.current = abortController;
      playback.clear();

      let assistantTranscript = "";
      const knowledgeCollectionIds = (selectedAgent.knowledgeIds || [])
        .map((id) => parseInt(id, 10))
        .filter((n) => !isNaN(n));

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
            signal: abortController.signal,
          }
        );

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(text || `Request failed (${res.status})`);
        }

        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split(/\r?\n\r?\n/);
            buffer = parts.pop() ?? "";
            for (const part of parts) {
              const dataLine = part.split(/\r?\n/).find((l) => l.startsWith("data:"));
              if (!dataLine) continue;
              const raw = dataLine.slice(5).trim();
              try {
                const event = JSON.parse(raw);
                if (event.done) {
                  playback.signalComplete();
                } else if (event.type === "transcript") {
                  assistantTranscript += event.data;
                } else if (event.type === "audio") {
                  playback.pushAudio(event.data);
                } else if (event.type === "error") {
                  throw new Error(event.error);
                }
              } catch {
                // skip malformed
              }
            }
          }
        } finally {
          reader.releaseLock();
        }

        if (assistantTranscript) {
          setMessages((prev) => [...prev, { role: "agent", text: assistantTranscript }]);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError("Something went wrong. Please try again.");
      } finally {
        if (!abortController.signal.aborted) {
          setCallState("connected");
        }
      }
    },
    [selectedAgent, playback]
  );

  const handleMicPress = async () => {
    if (recordingState === "recording") {
      const blob = await stopRecording();
      if (blob.size > 0) {
        setMessages((prev) => [...prev, { role: "user", text: "🎙 Voice message" }]);
        await sendVoiceMessage(blob);
      }
    } else {
      await startRecording();
    }
  };

  const isRecording = recordingState === "recording";
  const isProcessing = callState === "processing" || playback.state === "playing";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Test Agent</DialogTitle>
        </DialogHeader>

        {callState === "idle" ? (
          <div className="flex flex-col items-center gap-6 py-6">
            {!initialAgent && (
              <div className="w-full space-y-2">
                <p className="text-sm text-muted-foreground">Select an agent to test</p>
                <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an agent..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(agents as Agent[]).map((a: Agent) => (
                      <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center">
              <Mic className="w-10 h-10 text-primary" />
            </div>

            {selectedAgent && (
              <div className="text-center space-y-1">
                <p className="font-medium">{selectedAgent.name}</p>
                <div className="flex items-center justify-center gap-2">
                  <p className="text-xs text-muted-foreground">{selectedAgent.role}</p>
                  {selectedAgent.language && (
                    <Badge variant="secondary" className="text-xs">
                      {LANGUAGE_FLAGS[selectedAgent.language] ?? ""} {selectedAgent.language}
                    </Badge>
                  )}
                </div>
                {selectedAgent.knowledgeIds && selectedAgent.knowledgeIds.length > 0 && (
                  <p className="text-xs text-primary">{selectedAgent.knowledgeIds.length} knowledge collection{selectedAgent.knowledgeIds.length !== 1 ? "s" : ""} active</p>
                )}
              </div>
            )}

            {error && <p className="text-sm text-destructive text-center">{error}</p>}

            {!initialAgent && (
              <Button
                onClick={startCall}
                size="lg"
                className="rounded-full px-8"
                disabled={!selectedAgent}
              >
                Start Call
              </Button>
            )}
          </div>
        ) : callState === "connecting" ? (
          <div className="flex flex-col items-center gap-6 py-10">
            <div className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center animate-pulse">
              <Phone className="w-10 h-10 text-primary" />
            </div>
            <p className="text-lg font-medium">Connecting...</p>
            <Button variant="destructive" onClick={endCall} size="lg" className="rounded-full px-8">
              Cancel
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <Waveform active={isRecording || isProcessing} />
              {selectedAgent && (
                <Badge variant="outline" className="text-xs gap-1">
                  {LANGUAGE_FLAGS[selectedAgent.language ?? ""] ?? ""} {selectedAgent.language ?? "English"}
                </Badge>
              )}
            </div>

            <ScrollArea className="h-56 rounded-lg border bg-muted/20 p-3" ref={scrollRef}>
              <div className="space-y-3 pr-2">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-card border shadow-sm"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isProcessing && (
                  <div className="flex justify-start">
                    <div className="bg-card border shadow-sm rounded-2xl px-4 py-2 text-sm flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span className="text-muted-foreground">Thinking...</span>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {error && <p className="text-xs text-destructive text-center">{error}</p>}

            <div className="flex justify-center gap-4">
              <Button
                variant={isRecording ? "default" : "outline"}
                size="icon"
                className={`rounded-full h-14 w-14 ${isRecording ? "bg-red-500 hover:bg-red-600 border-red-500" : ""}`}
                onClick={handleMicPress}
                disabled={isProcessing}
                title={isRecording ? "Stop & send" : "Start recording"}
              >
                {isRecording ? <MicOff className="h-6 w-6 text-white" /> : <Mic className="h-6 w-6" />}
              </Button>
              <Button
                variant="destructive"
                size="icon"
                onClick={endCall}
                className="rounded-full h-14 w-14"
                title="End call"
              >
                <Phone className="h-6 w-6 rotate-[135deg]" />
              </Button>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              {isRecording
                ? "Recording… tap mic again to send"
                : isProcessing
                ? "Agent is responding…"
                : "Tap mic to speak"}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Waveform({ active }: { active: boolean }) {
  return (
    <div className="flex items-center justify-center gap-1 h-10 flex-1">
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="w-1.5 bg-primary rounded-full"
          animate={active ? { height: ["8px", "32px", "8px"] } : { height: "8px" }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.1, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
