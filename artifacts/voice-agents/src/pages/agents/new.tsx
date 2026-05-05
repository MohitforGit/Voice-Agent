import { useState } from "react";
import { useCreateAgent, useVoices, useKnowledgeCollections } from "@/hooks/use-data";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Square, Mic, ArrowRight, ArrowLeft, Check, Sparkles, BookOpen } from "lucide-react";
import { Agent } from "@/types";

const LANGUAGES = [
  { value: "English", label: "English", flag: "🇺🇸" },
  { value: "Hindi", label: "Hindi (हिंदी)", flag: "🇮🇳" },
  { value: "Telugu", label: "Telugu (తెలుగు)", flag: "🇮🇳" },
  { value: "Marathi", label: "Marathi (मराठी)", flag: "🇮🇳" },
  { value: "Spanish", label: "Spanish (Español)", flag: "🇪🇸" },
  { value: "French", label: "French (Français)", flag: "🇫🇷" },
  { value: "German", label: "German (Deutsch)", flag: "🇩🇪" },
];

export default function AgentNew() {
  const [, setLocation] = useLocation();
  const createAgent = useCreateAgent();
  const { data: voices } = useVoices();
  const { data: knowledgeCollections = [] } = useKnowledgeCollections();

  const [step, setStep] = useState(1);
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<Agent>>({
    name: "",
    role: "Custom",
    voiceId: "",
    language: "English",
    greeting: "",
    prompt: "",
    knowledgeIds: [],
    tools: {
      transfer: false,
      bookAppointment: false,
      sendSms: false,
      collectPayment: false,
    },
    businessHours: "Mon-Fri 9AM-5PM",
    status: "active",
    color: "#10B981",
  });

  const handleNext = () => setStep((s) => Math.min(s + 1, 3));
  const handlePrev = () => setStep((s) => Math.max(s - 1, 1));

  const handleSubmit = async () => {
    createAgent.mutate(formData as Omit<Agent, "id" | "createdAt">, {
      onSuccess: (agent) => {
        setLocation(`/agents/${agent.id}`);
      },
    });
  };

  const togglePlayVoice = (id: string) => {
    if (playingVoice === id) {
      setPlayingVoice(null);
    } else {
      setPlayingVoice(id);
      setTimeout(() => setPlayingVoice(null), 3000);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Agent</h1>
        <p className="text-muted-foreground mt-1">Configure a new AI voice assistant.</p>
      </div>

      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2 flex-1">
            <div className={`h-2 rounded-full w-full transition-colors ${step >= i ? "bg-primary" : "bg-muted"}`} />
          </div>
        ))}
      </div>

      <Card className="shadow-sm border-border/50">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <CardHeader>
                <CardTitle>Basics</CardTitle>
                <CardDescription>Give your agent an identity.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Agent Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g. Sales Sarah"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Select value={formData.role} onValueChange={(v: any) => setFormData({ ...formData, role: v })}>
                      <SelectTrigger id="role" className="bg-card">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Receptionist">Receptionist</SelectItem>
                        <SelectItem value="Sales SDR">Sales SDR</SelectItem>
                        <SelectItem value="Appointment Setter">Appointment Setter</SelectItem>
                        <SelectItem value="Support">Support</SelectItem>
                        <SelectItem value="Survey Caller">Survey Caller</SelectItem>
                        <SelectItem value="Custom">Custom</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select value={formData.language} onValueChange={(v) => setFormData({ ...formData, language: v })}>
                      <SelectTrigger id="language" className="bg-card">
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map((l) => (
                          <SelectItem key={l.value} value={l.value}>
                            <span className="flex items-center gap-2">
                              <span>{l.flag}</span>
                              <span>{l.label}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      The agent will always respond in this language only.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Voice</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {voices?.slice(0, 6).map((voice) => (
                      <div
                        key={voice.id}
                        className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${formData.voiceId === voice.id ? "border-primary bg-primary/5" : "bg-card hover:bg-muted/50"}`}
                        onClick={() => setFormData({ ...formData, voiceId: voice.id })}
                      >
                        <div>
                          <p className="font-medium text-sm">{voice.name}</p>
                          <p className="text-xs text-muted-foreground">{voice.accent} • {voice.gender}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-full"
                          onClick={(e) => { e.stopPropagation(); togglePlayVoice(voice.id); }}
                        >
                          {playingVoice === voice.id ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-end border-t border-border/50 pt-6">
                <Button onClick={handleNext} disabled={!formData.name || !formData.voiceId} className="gap-2">
                  Next Step <ArrowRight className="w-4 h-4" />
                </Button>
              </CardFooter>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <CardHeader>
                <CardTitle>Behavior & Knowledge</CardTitle>
                <CardDescription>Tell the agent how to act and what it knows.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="greeting">Greeting Message</Label>
                  <Textarea
                    id="greeting"
                    placeholder="e.g. Hi, thanks for calling! How can I help you today?"
                    className="resize-none h-20"
                    value={formData.greeting}
                    onChange={(e) => setFormData({ ...formData, greeting: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">The first thing the agent says when answering or calling.</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="prompt">System Prompt</Label>
                    <Button variant="ghost" size="sm" className="h-6 text-xs gap-1 text-primary">
                      <Sparkles className="w-3 h-3" /> Optimize
                    </Button>
                  </div>
                  <Textarea
                    id="prompt"
                    placeholder="Describe the agent's personality, goals, and rules..."
                    className="h-40"
                    value={formData.prompt}
                    onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-primary" />
                    <Label>Knowledge Collections</Label>
                  </div>
                  {knowledgeCollections.length === 0 ? (
                    <p className="text-sm text-muted-foreground border rounded-lg p-4 bg-muted/20">
                      No knowledge collections yet. Create one in the{" "}
                      <a href="/knowledge" className="text-primary underline underline-offset-2">Knowledge</a> page to give your agent grounded answers.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {knowledgeCollections.map((collection) => (
                        <div key={collection.id} className="flex items-center space-x-3 p-3 rounded-lg border bg-card">
                          <Switch
                            id={`k-${collection.id}`}
                            checked={formData.knowledgeIds?.includes(String(collection.id))}
                            onCheckedChange={(checked) => {
                              const current = formData.knowledgeIds || [];
                              setFormData({
                                ...formData,
                                knowledgeIds: checked
                                  ? [...current, String(collection.id)]
                                  : current.filter((id) => id !== String(collection.id)),
                              });
                            }}
                          />
                          <div className="flex flex-col flex-1 min-w-0">
                            <Label htmlFor={`k-${collection.id}`} className="font-medium cursor-pointer">
                              {collection.name}
                            </Label>
                            <span className="text-xs text-muted-foreground">
                              {collection.description || "No description"} • {collection.documentCount} document{collection.documentCount !== 1 ? "s" : ""}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex justify-between border-t border-border/50 pt-6">
                <Button variant="outline" onClick={handlePrev} className="gap-2">
                  <ArrowLeft className="w-4 h-4" /> Back
                </Button>
                <Button onClick={handleNext} disabled={!formData.prompt} className="gap-2">
                  Next Step <ArrowRight className="w-4 h-4" />
                </Button>
              </CardFooter>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <CardHeader>
                <CardTitle>Tools & Settings</CardTitle>
                <CardDescription>Enable capabilities for your agent.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <Label>Capabilities</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
                      <div className="space-y-0.5">
                        <Label>Transfer Calls</Label>
                        <p className="text-xs text-muted-foreground">Route to human</p>
                      </div>
                      <Switch
                        checked={formData.tools?.transfer}
                        onCheckedChange={(c) => setFormData({ ...formData, tools: { ...formData.tools!, transfer: c } })}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
                      <div className="space-y-0.5">
                        <Label>Book Appointments</Label>
                        <p className="text-xs text-muted-foreground">Calendar integration</p>
                      </div>
                      <Switch
                        checked={formData.tools?.bookAppointment}
                        onCheckedChange={(c) => setFormData({ ...formData, tools: { ...formData.tools!, bookAppointment: c } })}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
                      <div className="space-y-0.5">
                        <Label>Send SMS</Label>
                        <p className="text-xs text-muted-foreground">Follow-up texts</p>
                      </div>
                      <Switch
                        checked={formData.tools?.sendSms}
                        onCheckedChange={(c) => setFormData({ ...formData, tools: { ...formData.tools!, sendSms: c } })}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
                      <div className="space-y-0.5">
                        <Label>Collect Payment</Label>
                        <p className="text-xs text-muted-foreground">Secure IVR payments</p>
                      </div>
                      <Switch
                        checked={formData.tools?.collectPayment}
                        onCheckedChange={(c) => setFormData({ ...formData, tools: { ...formData.tools!, collectPayment: c } })}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hours">Business Hours</Label>
                  <Input
                    id="hours"
                    placeholder="e.g. Mon-Fri 9AM-5PM"
                    value={formData.businessHours}
                    onChange={(e) => setFormData({ ...formData, businessHours: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">When this agent should be active for inbound calls.</p>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between border-t border-border/50 pt-6">
                <Button variant="outline" onClick={handlePrev} className="gap-2">
                  <ArrowLeft className="w-4 h-4" /> Back
                </Button>
                <Button onClick={handleSubmit} disabled={createAgent.isPending} className="gap-2">
                  {createAgent.isPending ? <Mic className="w-4 h-4 animate-pulse" /> : <Check className="w-4 h-4" />}
                  Create Agent
                </Button>
              </CardFooter>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  );
}
