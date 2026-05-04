import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, Users, Megaphone, Phone, PhoneCall, 
  BookOpen, BarChart3, Settings, Bell, Search, Moon, Sun, Mic
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { VoiceTestModal } from "@/components/voice-test-modal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { theme, setTheme } = useTheme();
  const [isTestCallOpen, setIsTestCallOpen] = useState(false);
  const [isCmdkOpen, setIsCmdkOpen] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsCmdkOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/agents", label: "Agents", icon: Users },
    { href: "/campaigns", label: "Campaigns", icon: Megaphone },
    { href: "/calls", label: "Call History", icon: PhoneCall },
    { href: "/phone-numbers", label: "Numbers", icon: Phone },
    { href: "/knowledge", label: "Knowledge", icon: BookOpen },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-sidebar text-sidebar-foreground flex flex-col transition-all duration-300">
        <div className="p-4 border-b h-14 flex items-center">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg text-primary cursor-pointer">
            <div className="bg-primary/10 p-1.5 rounded-md">
              <Mic className="w-5 h-5" />
            </div>
            <span>VocalHQ</span>
          </Link>
        </div>
        
        <ScrollArea className="flex-1 py-4">
          <nav className="space-y-1 px-2">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <div className={`flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors ${isActive ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"}`}>
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>
        
        <div className="p-4 border-t">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>JD</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">Jane Doe</p>
              <p className="text-xs text-muted-foreground truncate">Acme Corp</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 border-b bg-background flex items-center justify-between px-4 lg:px-6 shrink-0">
          <div className="flex items-center gap-4 flex-1">
            <div 
              className="relative w-64 hidden md:flex items-center cursor-pointer"
              onClick={() => setIsCmdkOpen(true)}
            >
              <Search className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
              <div className="flex-1 h-9 w-full rounded-md border border-input bg-muted/50 px-3 py-1.5 pl-9 text-sm shadow-sm flex items-center text-muted-foreground">
                Search (Cmd+K)...
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="hidden sm:flex items-center gap-2" onClick={() => setIsTestCallOpen(true)}>
              <Phone className="w-3.5 h-3.5" />
              Test Call
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon">
              <Bell className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <ScrollArea className="flex-1 p-4 lg:p-8">
          <div className="max-w-6xl mx-auto pb-20">
            {children}
          </div>
        </ScrollArea>
      </main>

      {/* Voice Test Modal */}
      <VoiceTestModal open={isTestCallOpen} onOpenChange={setIsTestCallOpen} />
      
      {/* Command Palette */}
      <CommandDialog open={isCmdkOpen} onOpenChange={setIsCmdkOpen}>
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            {navItems.map((item) => (
              <CommandItem 
                key={item.href}
                onSelect={() => {
                  setLocation(item.href);
                  setIsCmdkOpen(false);
                }}
              >
                <item.icon className="mr-2 h-4 w-4" />
                <span>{item.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
}
