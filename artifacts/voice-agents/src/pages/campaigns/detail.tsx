import { useCampaign, useCalls } from "@/hooks/use-data";
import { useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PauseCircle, PlayCircle, Phone, Users, Clock, ArrowUpRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function CampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: campaign, isLoading: isLoadingCampaign } = useCampaign(id);
  const { data: calls, isLoading: isLoadingCalls } = useCalls();

  if (isLoadingCampaign || isLoadingCalls || !campaign) {
    return <div className="p-8 space-y-4">
      <div className="h-10 w-48 bg-muted animate-pulse rounded-md" />
      <div className="h-[200px] bg-muted animate-pulse rounded-xl" />
    </div>;
  }

  const campaignCalls = calls?.filter(c => c.campaignId === campaign.id) || [];
  const progress = campaign.stats.total > 0 ? (campaign.stats.answered + campaign.stats.voicemail + campaign.stats.noAnswer) / campaign.stats.total * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{campaign.name}</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
              campaign.status === 'running' ? 'bg-green-500/10 text-green-600' : 'bg-amber-500/10 text-amber-600'
            }`}>
              {campaign.status}
            </span>
          </div>
          <p className="text-muted-foreground mt-1">Goal: {campaign.goal}</p>
        </div>
        <div className="flex gap-2">
          {campaign.status === 'running' ? (
            <Button variant="outline" className="gap-2">
              <PauseCircle className="w-4 h-4" /> Pause
            </Button>
          ) : (
            <Button className="gap-2">
              <PlayCircle className="w-4 h-4" /> Resume
            </Button>
          )}
        </div>
      </div>

      <Card className="shadow-sm border-border/50">
        <CardContent className="p-6">
          <div className="space-y-2 mb-6">
            <div className="flex justify-between text-sm font-medium">
              <span>Campaign Progress</span>
              <span>{Math.round(progress)}% ({campaign.stats.answered + campaign.stats.voicemail + campaign.stats.noAnswer} / {campaign.stats.total})</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6 border-t border-border/50">
            <div>
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4" /> Answered
              </p>
              <p className="text-3xl font-bold mt-2 text-primary">{campaign.stats.answered}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Phone className="w-4 h-4" /> Voicemail
              </p>
              <p className="text-3xl font-bold mt-2">{campaign.stats.voicemail}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Clock className="w-4 h-4" /> No Answer
              </p>
              <p className="text-3xl font-bold mt-2">{campaign.stats.noAnswer}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4" /> Conversions
              </p>
              <p className="text-3xl font-bold mt-2 text-green-500">{campaign.stats.conversions}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-border/50">
        <CardHeader>
          <CardTitle>Recent Calls</CardTitle>
          <CardDescription>Live call logs for this campaign.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground bg-muted/50 border-b">
                <tr>
                  <th className="px-4 py-3 font-medium">To</th>
                  <th className="px-4 py-3 font-medium">Date & Time</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Outcome</th>
                  <th className="px-4 py-3 font-medium text-right"></th>
                </tr>
              </thead>
              <tbody>
                {campaignCalls.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No calls have been made yet.
                    </td>
                  </tr>
                ) : (
                  campaignCalls.map((call, i) => (
                    <tr key={call.id} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{call.to}</td>
                      <td className="px-4 py-3 text-muted-foreground">{format(new Date(call.startedAt), "MMM d, h:mm a")}</td>
                      <td className="px-4 py-3 text-muted-foreground">{Math.floor(call.durationSec / 60)}m {call.durationSec % 60}s</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="capitalize font-normal">{call.outcome}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" className="h-8">View</Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
