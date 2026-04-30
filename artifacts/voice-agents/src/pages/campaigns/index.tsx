import { useCampaigns, useAgents } from "@/hooks/use-data";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus, Megaphone, PlayCircle, PauseCircle, Trash2, Edit, MoreVertical, Search, Clock, Users, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useState } from "react";
import { format } from "date-fns";

export default function CampaignsList() {
  const { data: campaigns, isLoading: isLoadingCampaigns } = useCampaigns();
  const { data: agents, isLoading: isLoadingAgents } = useAgents();
  const [search, setSearch] = useState("");

  if (isLoadingCampaigns || isLoadingAgents) {
    return <div className="p-8 space-y-4">
      <div className="h-10 w-48 bg-muted animate-pulse rounded-md" />
      <div className="h-32 bg-muted animate-pulse rounded-xl" />
      <div className="h-32 bg-muted animate-pulse rounded-xl" />
    </div>;
  }

  const filteredCampaigns = campaigns?.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-muted-foreground mt-1">Manage outbound calling campaigns.</p>
        </div>
        <Link href="/campaigns/new" className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 gap-2">
          <Plus className="w-4 h-4" />
          Create Campaign
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search campaigns..." 
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {!filteredCampaigns?.length ? (
        <div className="flex flex-col items-center justify-center py-20 bg-card rounded-xl border border-dashed border-border/60">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Megaphone className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No campaigns found</h3>
          <p className="text-muted-foreground text-center max-w-sm mb-6">
            Create an outbound campaign to have your agents automatically call a list of contacts.
          </p>
          <Link href="/campaigns/new" className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-md bg-primary px-8 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90">
            Create Campaign
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCampaigns.map((campaign, i) => {
            const agent = agents?.find(a => a.id === campaign.agentId);
            const progress = campaign.stats.total > 0 ? (campaign.stats.answered + campaign.stats.voicemail + campaign.stats.noAnswer) / campaign.stats.total * 100 : 0;
            
            return (
              <motion.div
                key={campaign.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="hover-elevate transition-all overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1.5 h-full" style={{ backgroundColor: agent?.color || 'var(--primary)' }} />
                  <CardContent className="p-0">
                    <div className="p-5 flex flex-col md:flex-row gap-6 items-start md:items-center pl-6">
                      <div className="flex-1 space-y-3 w-full">
                        <div className="flex justify-between items-start">
                          <div>
                            <Link href={`/campaigns/${campaign.id}`} className="text-lg font-semibold hover:underline decoration-primary">
                              {campaign.name}
                            </Link>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                              <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {agent?.name || 'Unknown Agent'}</span>
                              <span>•</span>
                              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {format(new Date(campaign.createdAt), 'MMM d, yyyy')}</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                              campaign.status === 'running' ? 'bg-green-500/10 text-green-600 dark:text-green-400' : 
                              campaign.status === 'completed' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                              campaign.status === 'scheduled' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' :
                              'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            }`}>
                              {campaign.status}
                            </span>
                            
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                  <Link href={`/campaigns/${campaign.id}`}>View Details</Link>
                                </DropdownMenuItem>
                                {campaign.status === 'running' ? (
                                  <DropdownMenuItem>Pause Campaign</DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem>Resume Campaign</DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-2 border-y border-border/50 border-dashed">
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">Contacts</p>
                            <p className="font-semibold">{campaign.stats.total}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">Answered</p>
                            <p className="font-semibold">{campaign.stats.answered}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">Conversions</p>
                            <p className="font-semibold text-primary">{campaign.stats.conversions}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">Conv. Rate</p>
                            <p className="font-semibold flex items-center gap-1">
                              {campaign.stats.total ? Math.round((campaign.stats.conversions / campaign.stats.total) * 100) : 0}%
                              <TrendingUp className="w-3 h-3 text-green-500" />
                            </p>
                          </div>
                        </div>
                        
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Progress</span>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                            <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
