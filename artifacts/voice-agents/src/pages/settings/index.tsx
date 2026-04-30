import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, CreditCard, Users, Key, Copy, Plus } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Settings saved successfully");
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your workspace, billing, and team.</p>
      </div>

      <Tabs defaultValue="workspace" className="space-y-6">
        <TabsList className="bg-card border w-full justify-start h-auto p-1 rounded-lg overflow-x-auto">
          <TabsTrigger value="workspace" className="rounded-md py-2 px-4 gap-2"><Building2 className="w-4 h-4" /> Workspace</TabsTrigger>
          <TabsTrigger value="billing" className="rounded-md py-2 px-4 gap-2"><CreditCard className="w-4 h-4" /> Billing</TabsTrigger>
          <TabsTrigger value="team" className="rounded-md py-2 px-4 gap-2"><Users className="w-4 h-4" /> Team</TabsTrigger>
          <TabsTrigger value="api" className="rounded-md py-2 px-4 gap-2"><Key className="w-4 h-4" /> API Keys</TabsTrigger>
        </TabsList>

        <TabsContent value="workspace" className="space-y-4 outline-none">
          <Card className="shadow-sm border-border/50">
            <CardHeader>
              <CardTitle>Workspace Profile</CardTitle>
              <CardDescription>This information is visible within your agents' default context.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4 max-w-2xl">
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input defaultValue="Acme Corp" />
                </div>
                <div className="space-y-2">
                  <Label>Default Business Hours</Label>
                  <Input defaultValue="Mon-Fri 9AM-5PM EST" />
                </div>
                <div className="space-y-2">
                  <Label>Support Email</Label>
                  <Input defaultValue="support@acme.com" type="email" />
                </div>
                <Button type="submit" className="mt-4">Save Changes</Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-4 outline-none">
          <Card className="shadow-sm border-border/50">
            <CardHeader>
              <CardTitle>Current Plan</CardTitle>
              <CardDescription>You are currently on the Pro plan.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-6 border rounded-xl bg-primary/5 border-primary/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-primary mb-1">Pro Plan</h3>
                  <p className="text-sm text-muted-foreground">$99/mo + $0.05 per minute of AI talk time</p>
                </div>
                <Button>Manage Billing</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="team" className="space-y-4 outline-none">
          <Card className="shadow-sm border-border/50">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Team Members</CardTitle>
                <CardDescription>Manage who has access to your workspace.</CardDescription>
              </div>
              <Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> Invite</Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg bg-card">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-medium">J</div>
                    <div>
                      <p className="font-medium text-sm">Jane Doe (You)</p>
                      <p className="text-xs text-muted-foreground">jane@acme.com</p>
                    </div>
                  </div>
                  <span className="text-xs px-2 py-1 bg-muted rounded">Owner</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api" className="space-y-4 outline-none">
          <Card className="shadow-sm border-border/50">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>API Keys</CardTitle>
                <CardDescription>Authenticate your API requests.</CardDescription>
              </div>
              <Button size="sm" variant="outline">Generate New Key</Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg bg-card">
                  <div>
                    <p className="font-medium text-sm">Production Key</p>
                    <p className="text-xs font-mono text-muted-foreground mt-1">sk_prod_*********************8a9f</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => toast.success("Copied to clipboard")}>
                    <Copy className="w-4 h-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
