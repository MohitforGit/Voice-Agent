import { useState } from "react";
import { useCreateCampaign, useAgents } from "@/hooks/use-data";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, Check, UploadCloud, FileSpreadsheet, Plus } from "lucide-react";
import { Campaign } from "@/types";

export default function CampaignNew() {
  const [, setLocation] = useLocation();
  const createCampaign = useCreateCampaign();
  const { data: agents } = useAgents();
  
  const [step, setStep] = useState(1);
  
  const [formData, setFormData] = useState<Partial<Campaign>>({
    name: "",
    agentId: "",
    contacts: [],
    goal: "",
    scriptTemplate: "Hi {{name}}, I'm calling from...",
    schedule: {
      startAt: new Date().toISOString(),
      timezone: "America/New_York",
      recurrence: "none",
      callingWindow: "09:00-17:00",
    },
    throttlePerMinute: 10,
    retryRules: "retry 1 after 2h",
    status: "scheduled",
  });

  const handleNext = () => setStep(s => Math.min(s + 1, 3));
  const handlePrev = () => setStep(s => Math.max(s - 1, 1));
  
  const handleAddFakeContacts = () => {
    const fakes = Array.from({ length: 50 }).map((_, i) => ({
      id: `c_${Date.now()}_${i}`,
      name: `Demo User ${i + 1}`,
      phone: `+1555000${(1000 + i).toString().slice(1)}`,
      customFields: {},
      status: 'pending' as const,
    }));
    setFormData({ ...formData, contacts: [...(formData.contacts || []), ...fakes] });
  };

  const handleSubmit = async () => {
    createCampaign.mutate(formData as Omit<Campaign, "id" | "createdAt" | "stats">, {
      onSuccess: (campaign) => {
        setLocation(`/campaigns/${campaign.id}`);
      }
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Create Campaign</h1>
        <p className="text-muted-foreground mt-1">Schedule outbound calls to a list of contacts.</p>
      </div>

      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2 flex-1">
            <div className={`h-2 rounded-full w-full transition-colors ${step >= i ? 'bg-primary' : 'bg-muted'}`} />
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
                <CardTitle>Campaign Basics</CardTitle>
                <CardDescription>Name your campaign and select the agent.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Campaign Name</Label>
                  <Input 
                    id="name" 
                    placeholder="e.g. Q3 Webinar Invites" 
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="agent">Assigned Agent</Label>
                  <Select value={formData.agentId} onValueChange={(v) => setFormData({ ...formData, agentId: v })}>
                    <SelectTrigger id="agent" className="bg-card">
                      <SelectValue placeholder="Select an agent" />
                    </SelectTrigger>
                    <SelectContent>
                      {agents?.map(agent => (
                        <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="goal">Goal</Label>
                  <Input 
                    id="goal" 
                    placeholder="e.g. Get them to RSVP for the webinar" 
                    value={formData.goal}
                    onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-end border-t border-border/50 pt-6">
                <Button onClick={handleNext} disabled={!formData.name || !formData.agentId} className="gap-2">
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
                <CardTitle>Contacts & Script</CardTitle>
                <CardDescription>Upload who to call and what to say.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <Label>Contact List</Label>
                  {formData.contacts?.length ? (
                    <div className="p-4 border rounded-lg bg-muted/30 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileSpreadsheet className="w-6 h-6 text-green-600" />
                        <div>
                          <p className="font-medium text-sm">Contacts loaded</p>
                          <p className="text-xs text-muted-foreground">{formData.contacts.length} rows ready to call</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setFormData({ ...formData, contacts: [] })}>Clear</Button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-border/60 rounded-xl p-8 flex flex-col items-center justify-center text-center bg-card hover:bg-muted/50 transition-colors cursor-pointer" onClick={handleAddFakeContacts}>
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-3">
                        <UploadCloud className="w-6 h-6 text-primary" />
                      </div>
                      <p className="font-medium text-sm">Click to upload CSV</p>
                      <p className="text-xs text-muted-foreground mt-1">or drag and drop here (Loads demo data)</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="script">Opening Script</Label>
                  <Textarea 
                    id="script" 
                    className="h-32"
                    value={formData.scriptTemplate}
                    onChange={(e) => setFormData({ ...formData, scriptTemplate: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">Use {"{{name}}"} to inject variables from your contacts list.</p>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between border-t border-border/50 pt-6">
                <Button variant="outline" onClick={handlePrev} className="gap-2">
                  <ArrowLeft className="w-4 h-4" /> Back
                </Button>
                <Button onClick={handleNext} disabled={!formData.contacts?.length} className="gap-2">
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
                <CardTitle>Schedule & Settings</CardTitle>
                <CardDescription>Control when and how fast calls are made.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Calling Window</Label>
                    <Select 
                      value={formData.schedule?.callingWindow} 
                      onValueChange={(v) => setFormData({...formData, schedule: {...formData.schedule!, callingWindow: v}})}
                    >
                      <SelectTrigger className="bg-card">
                        <SelectValue placeholder="Select hours" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="09:00-17:00">9:00 AM - 5:00 PM</SelectItem>
                        <SelectItem value="10:00-18:00">10:00 AM - 6:00 PM</SelectItem>
                        <SelectItem value="08:00-20:00">8:00 AM - 8:00 PM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Timezone</Label>
                    <Select 
                      value={formData.schedule?.timezone} 
                      onValueChange={(v) => setFormData({...formData, schedule: {...formData.schedule!, timezone: v}})}
                    >
                      <SelectTrigger className="bg-card">
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                        <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                        <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                        <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Speed (Calls per minute)</Label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="range" 
                      min="1" max="50" 
                      value={formData.throttlePerMinute} 
                      onChange={(e) => setFormData({ ...formData, throttlePerMinute: parseInt(e.target.value) })}
                      className="flex-1 accent-primary"
                    />
                    <span className="w-12 text-right font-medium">{formData.throttlePerMinute}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between border-t border-border/50 pt-6">
                <Button variant="outline" onClick={handlePrev} className="gap-2">
                  <ArrowLeft className="w-4 h-4" /> Back
                </Button>
                <Button onClick={handleSubmit} disabled={createCampaign.isPending} className="gap-2">
                  {createCampaign.isPending ? <Check className="w-4 h-4 animate-pulse" /> : <Check className="w-4 h-4" />}
                  Schedule Campaign
                </Button>
              </CardFooter>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  );
}
