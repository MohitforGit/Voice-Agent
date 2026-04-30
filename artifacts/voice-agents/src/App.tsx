import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { AppShell } from "@/components/app-shell";

import Dashboard from "@/pages/dashboard";
import AgentsList from "@/pages/agents";
import AgentNew from "@/pages/agents/new";
import AgentDetail from "@/pages/agents/detail";
import CampaignsList from "@/pages/campaigns";
import CampaignNew from "@/pages/campaigns/new";
import CampaignDetail from "@/pages/campaigns/detail";
import CallsList from "@/pages/calls";
import PhoneNumbersList from "@/pages/phone-numbers";
import KnowledgeList from "@/pages/knowledge";
import AnalyticsDashboard from "@/pages/analytics";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppShell>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/agents" component={AgentsList} />
        <Route path="/agents/new" component={AgentNew} />
        <Route path="/agents/:id" component={AgentDetail} />
        <Route path="/campaigns" component={CampaignsList} />
        <Route path="/campaigns/new" component={CampaignNew} />
        <Route path="/campaigns/:id" component={CampaignDetail} />
        <Route path="/calls" component={CallsList} />
        <Route path="/phone-numbers" component={PhoneNumbersList} />
        <Route path="/knowledge" component={KnowledgeList} />
        <Route path="/analytics" component={AnalyticsDashboard} />
        <Route path="/settings" component={SettingsPage} />
        <Route component={NotFound} />
      </Switch>
    </AppShell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster richColors />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
