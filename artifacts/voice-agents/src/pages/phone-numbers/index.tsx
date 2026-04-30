import { usePhoneNumbers, useAgents } from "@/hooks/use-data";
import { Button } from "@/components/ui/button";
import { Plus, Phone, Globe, Shield, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function PhoneNumbersList() {
  const { data: numbers, isLoading: isLoadingNumbers } = usePhoneNumbers();
  const { data: agents, isLoading: isLoadingAgents } = useAgents();

  if (isLoadingNumbers || isLoadingAgents) {
    return <div className="p-8 space-y-4">
      <div className="h-10 w-48 bg-muted animate-pulse rounded-md" />
      <div className="h-32 bg-muted animate-pulse rounded-xl" />
    </div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Phone Numbers</h1>
          <p className="text-muted-foreground mt-1">Manage your incoming and outgoing numbers.</p>
        </div>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          Buy Number
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {numbers?.map(number => {
          const agent = agents?.find(a => a.id === number.assignedAgentId);
          return (
            <Card key={number.id} className="hover-elevate transition-all">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <Phone className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg tracking-wide">{number.e164}</h3>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                        <Globe className="w-3 h-3" /> {number.country} • {number.type}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4 border-t pt-4 border-border/50">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Assigned to</span>
                    {agent ? (
                      <Badge variant="outline" style={{ borderColor: agent.color }}>{agent.name}</Badge>
                    ) : (
                      <span className="text-muted-foreground italic">Unassigned</span>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Capabilities</span>
                    <div className="flex gap-2">
                      {number.inbound && <Badge variant="secondary" className="text-[10px]">INBOUND</Badge>}
                      {number.outbound && <Badge variant="secondary" className="text-[10px]">OUTBOUND</Badge>}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  );
}
