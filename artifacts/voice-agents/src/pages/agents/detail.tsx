import { useState } from "react";
import { useAgent, useUpdateAgent } from "@/hooks/use-data";
import { useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Save, Mic, Phone, Clock, FileText } from "lucide-react";
import { VoiceTestModal } from "@/components/voice-test-modal";

export default function AgentDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: agent, isLoading } = useAgent(id);
  const updateAgent = useUpdateAgent();
  
  const [formData, setFormData] = useState(agent || null);
  const [isDirty, setIsDirty] = useState(false);
  const [isTestOpen, setIsTestOpen] = useState(false);

  if (agent && !formData) {
    setFormData(agent);
  }

  if (isLoading || !formData) {
    return <div className="p-8 space-y-4">
      <div className="h-10 w-48 bg-muted animate-pulse rounded-md" />
      <div className="h-[400px] bg-muted animate-pulse rounded-xl" />
    </div>;
  }

  const handleSave = () => {
    updateAgent.mutate({ id, data: formData }, {
      onSuccess: () => setIsDirty(false)
    });
  };

  const updateField = (field: string, value: any) => {
    setFormData({ ...formData, [field]: value });
    setIsDirty(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{formData.name}</h1>
          <p className="text-muted-foreground mt-1">{formData.role} • {formData.language}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setIsTestOpen(true)}>
            <Mic className="w-4 h-4" />
            Test Call
          </Button>
          <Button onClick={handleSave} disabled={!isDirty || updateAgent.isPending} className="gap-2">
            <Save className="w-4 h-4" />
            Save Changes
          </Button>
        </div>
      </div>

      <Tabs defaultValue="behavior" className="space-y-6">
        <TabsList className="bg-card border w-full justify-start h-auto p-1 rounded-lg">
          <TabsTrigger value="overview" className="rounded-md py-2 px-4">Overview</TabsTrigger>
          <TabsTrigger value="behavior" className="rounded-md py-2 px-4">Behavior</TabsTrigger>
          <TabsTrigger value="tools" className="rounded-md py-2 px-4">Tools & Routing</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 outline-none">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="shadow-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Calls</CardTitle>
                <Phone className="h-4 w-4 text-muted-foreground absolute top-4 right-4" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">1,248</div>
              </CardContent>
            </Card>
            <Card className="shadow-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Avg Handle Time</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground absolute top-4 right-4" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">2m 14s</div>
              </CardContent>
            </Card>
            <Card className="shadow-sm border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Data Extracted</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground absolute top-4 right-4" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">84%</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="behavior" className="space-y-6 outline-none">
          <Card className="shadow-sm border-border/50">
            <CardHeader>
              <CardTitle>System Prompt</CardTitle>
              <CardDescription>The core instructions that define how the agent behaves.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Greeting</Label>
                <Input 
                  value={formData.greeting}
                  onChange={(e) => updateField('greeting', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Prompt</Label>
                <Textarea 
                  className="min-h-[200px] font-mono text-sm leading-relaxed"
                  value={formData.prompt}
                  onChange={(e) => updateField('prompt', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tools" className="space-y-6 outline-none">
          <Card className="shadow-sm border-border/50">
            <CardHeader>
              <CardTitle>Capabilities</CardTitle>
              <CardDescription>Actions this agent is allowed to take during a call.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
                <div className="space-y-0.5">
                  <Label>Transfer Calls</Label>
                  <p className="text-xs text-muted-foreground">Route to human</p>
                </div>
                <Switch 
                  checked={formData.tools?.transfer}
                  onCheckedChange={(c) => updateField('tools', { ...formData.tools, transfer: c })}
                />
              </div>
              <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
                <div className="space-y-0.5">
                  <Label>Book Appointments</Label>
                  <p className="text-xs text-muted-foreground">Calendar integration</p>
                </div>
                <Switch 
                  checked={formData.tools?.bookAppointment}
                  onCheckedChange={(c) => updateField('tools', { ...formData.tools, bookAppointment: c })}
                />
              </div>
              <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
                <div className="space-y-0.5">
                  <Label>Send SMS</Label>
                  <p className="text-xs text-muted-foreground">Follow-up texts</p>
                </div>
                <Switch 
                  checked={formData.tools?.sendSms}
                  onCheckedChange={(c) => updateField('tools', { ...formData.tools, sendSms: c })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <VoiceTestModal
        open={isTestOpen}
        onOpenChange={setIsTestOpen}
        initialAgent={formData}
      />
    </div>
  );
}
