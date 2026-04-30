import { useCalls, useAgents } from "@/hooks/use-data";
import { Input } from "@/components/ui/input";
import { Search, Phone, ArrowDownLeft, ArrowUpRight, Filter, PlayCircle, Star, PhoneOff, Voicemail } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function CallsList() {
  const { data: calls, isLoading: isLoadingCalls } = useCalls();
  const { data: agents, isLoading: isLoadingAgents } = useAgents();
  const [search, setSearch] = useState("");
  const [filterOutcome, setFilterOutcome] = useState("all");

  if (isLoadingCalls || isLoadingAgents) {
    return <div className="p-8 space-y-4">
      <div className="h-10 w-48 bg-muted animate-pulse rounded-md" />
      <div className="h-64 bg-muted animate-pulse rounded-xl" />
    </div>;
  }

  const filteredCalls = calls?.filter(c => {
    const matchesSearch = c.to.includes(search) || c.from.includes(search) || c.summary.toLowerCase().includes(search.toLowerCase());
    const matchesOutcome = filterOutcome === "all" || c.outcome === filterOutcome;
    return matchesSearch && matchesOutcome;
  }).sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Call History</h1>
        <p className="text-muted-foreground mt-1">Review transcripts, sentiments, and outcomes.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search phone numbers or summaries..." 
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={filterOutcome} onValueChange={setFilterOutcome}>
          <SelectTrigger className="w-[180px] bg-card">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="All Outcomes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Outcomes</SelectItem>
            <SelectItem value="answered">Answered</SelectItem>
            <SelectItem value="voicemail">Voicemail</SelectItem>
            <SelectItem value="missed">Missed</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="shadow-sm border-border/50">
        <div className="rounded-md overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground bg-muted/50 border-b">
              <tr>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Agent</th>
                <th className="px-4 py-3 font-medium">Date & Time</th>
                <th className="px-4 py-3 font-medium">Duration</th>
                <th className="px-4 py-3 font-medium">Outcome</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredCalls?.map((call, i) => {
                const agent = agents?.find(a => a.id === call.agentId);
                return (
                  <tr key={call.id} className={`border-b border-border/50 hover:bg-muted/30 transition-colors ${i % 2 === 0 ? 'bg-card' : 'bg-card/50'}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {call.direction === 'inbound' ? (
                          <ArrowDownLeft className="w-4 h-4 text-blue-500" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4 text-green-500" />
                        )}
                        <span className="capitalize">{call.direction}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {call.direction === 'inbound' ? call.from : call.to}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="font-normal" style={{ borderColor: agent?.color }}>
                        {agent?.name || 'Unknown'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(call.startedAt), "MMM d, yyyy h:mm a")}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {Math.floor(call.durationSec / 60)}m {call.durationSec % 60}s
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {call.outcome === 'answered' && <Phone className="w-3.5 h-3.5 text-green-500" />}
                        {call.outcome === 'voicemail' && <Voicemail className="w-3.5 h-3.5 text-amber-500" />}
                        {call.outcome === 'missed' && <PhoneOff className="w-3.5 h-3.5 text-red-500" />}
                        <span className="capitalize">{call.outcome}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="text-primary hover:underline text-sm font-medium">View</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          {!filteredCalls?.length && (
            <div className="py-12 text-center text-muted-foreground">
              No calls found matching your filters.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
