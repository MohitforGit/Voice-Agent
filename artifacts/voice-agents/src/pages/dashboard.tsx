import { useAgents, useCampaigns, useCalls } from "@/hooks/use-data";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, PhoneCall, Megaphone, TrendingUp, Clock, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, isToday } from "date-fns";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: agents } = useAgents();
  const { data: campaigns } = useCampaigns();
  const { data: calls } = useCalls();

  const activeAgents = agents?.filter(a => a.status === "active").length || 0;
  const callsToday = calls?.filter(c => isToday(new Date(c.startedAt))).length || 0;
  const activeCampaigns = campaigns?.filter(c => c.status === "running").length || 0;
  
  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{greeting}, Jane.</h1>
          <p className="text-muted-foreground mt-1">Here's what your agents are up to today.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button className="gap-2 shadow-sm">
            <PlayCircle className="w-4 h-4" />
            Quick Test
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Active Agents" value={activeAgents} icon={Users} description="Ready to take calls" />
        <StatCard title="Calls Today" value={callsToday} icon={PhoneCall} description="Across all agents" />
        <StatCard title="Active Campaigns" value={activeCampaigns} icon={Megaphone} description="Running right now" />
        <StatCard title="Conversion Rate" value="12.5%" icon={TrendingUp} description="+2.1% from yesterday" />
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="col-span-2 shadow-sm border-border/50">
          <CardHeader>
            <CardTitle>Recent Conversations</CardTitle>
            <CardDescription>The latest interactions across your workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {calls?.slice(0, 5).map((call, i) => {
                const agent = agents?.find(a => a.id === call.agentId);
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={call.id} 
                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-2 h-2 rounded-full ${call.outcome === 'answered' ? 'bg-green-500' : 'bg-amber-500'}`} />
                      <div>
                        <p className="font-medium text-sm flex items-center gap-2">
                          {call.to} 
                          <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                            {agent?.name || "Agent"}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 truncate max-w-[200px] sm:max-w-md">
                          {call.summary}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground flex items-center justify-end gap-1">
                        <Clock className="w-3 h-3" />
                        {Math.floor(call.durationSec / 60)}m {call.durationSec % 60}s
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(call.startedAt), "h:mm a")}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border/50">
          <CardHeader>
            <CardTitle>Today's Schedule</CardTitle>
            <CardDescription>Campaigns running today.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {campaigns?.slice(0, 3).map(campaign => (
                <div key={campaign.id} className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-sm">{campaign.name}</p>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary">
                      {campaign.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{campaign.stats.answered} / {campaign.stats.total} called</span>
                    <span>{campaign.schedule.callingWindow}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5 mt-3">
                    <div className="bg-primary h-1.5 rounded-full" style={{ width: `${(campaign.stats.answered / campaign.stats.total) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, description }: any) {
  return (
    <Card className="shadow-sm border-border/50 hover-elevate transition-all">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-primary">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  );
}
