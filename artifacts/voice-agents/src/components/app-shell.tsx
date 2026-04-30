import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, Users, Megaphone, Phone, PhoneCall, 
  BookOpen, BarChart3, Settings, Bell, Search, Moon, Sun, 
  Mic, X, Loader2
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { motion, AnimatePresence } from "framer-motion";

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

      {/* Test Call Modal */}
      <TestCallModal open={isTestCallOpen} onOpenChange={setIsTestCallOpen} />
      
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

function TestCallModal({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
  const [callState, setCallState] = useState<"idle" | "calling" | "connected">("idle");
  const [messages, setMessages] = useState<{role: "agent" | "user", text: string}[]>([]);

  useEffect(() => {
    if (!open) {
      setCallState("idle");
      setMessages([]);
    }
  }, [open]);

  const startCall = () => {
    setCallState("calling");
    setTimeout(() => {
      setCallState("connected");
      setMessages([{ role: "agent", text: "Hi there! I'm your AI assistant. How can I help you today?" }]);
    }, 1500);
  };

  const endCall = () => {
    setCallState("idle");
    setMessages([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Test your agents</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col items-center justify-center py-8">
          {callState === "idle" ? (
            <div className="text-center space-y-6">
              <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                <Mic className="w-10 h-10 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Ready to test?</h3>
                <p className="text-sm text-muted-foreground max-w-[250px] mx-auto">
                  Experience your agent's voice and behavior exactly as your customers will.
                </p>
              </div>
              <Button onClick={startCall} size="lg" className="rounded-full px-8">
                Start Call
              </Button>
            </div>
          ) : callState === "calling" ? (
            <div className="text-center space-y-6">
              <div className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center mx-auto animate-pulse">
                <Phone className="w-10 h-10 text-primary animate-bounce" />
              </div>
              <h3 className="text-lg font-medium">Connecting...</h3>
              <Button variant="destructive" onClick={endCall} size="lg" className="rounded-full px-8">
                Cancel
              </Button>
            </div>
          ) : (
            <div className="w-full space-y-6">
              <div className="flex justify-center">
                <Waveform active />
              </div>
              
              <div className="bg-muted/30 rounded-lg p-4 h-64 overflow-y-auto space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border shadow-sm"}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex justify-center gap-4">
                <Button variant="outline" size="icon" className="rounded-full h-12 w-12">
                  <Mic className="h-5 w-5" />
                </Button>
                <Button variant="destructive" size="icon" onClick={endCall} className="rounded-full h-12 w-12">
                  <Phone className="h-5 w-5 rotate-[135deg]" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Waveform({ active }: { active: boolean }) {
  return (
    <div className="flex items-center justify-center gap-1 h-12">
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="w-1.5 bg-primary rounded-full"
          animate={active ? { height: ["12px", "40px", "12px"] } : { height: "12px" }}
          transition={{
            duration: 1,
            repeat: Infinity,
            delay: i * 0.1,
            ease: "easeInOut"
          }}
        />
      ))}
    </div>
  );
}
