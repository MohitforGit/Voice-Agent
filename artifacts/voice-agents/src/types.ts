export type Voice = {
  id: string;
  name: string;
  gender: 'male' | 'female';
  accent: string;
  sampleUrl?: string;
};

export type Agent = {
  id: string;
  name: string;
  role: 'Receptionist' | 'Sales SDR' | 'Appointment Setter' | 'Survey Caller' | 'Support' | 'Custom';
  voiceId: string;
  language: string;
  greeting: string;
  prompt: string;
  knowledgeIds: string[];
  tools: {
    transfer: boolean;
    bookAppointment: boolean;
    sendSms: boolean;
    collectPayment: boolean;
  };
  businessHours: string;
  status: 'active' | 'paused';
  color: string;
  avatarSeed: string;
  createdAt: string;
};

export type Contact = {
  id: string;
  name: string;
  phone: string;
  customFields: Record<string, string>;
  status: 'pending' | 'called' | 'failed';
};

export type Campaign = {
  id: string;
  name: string;
  agentId: string;
  contacts: Contact[];
  goal: string;
  scriptTemplate: string;
  schedule: {
    startAt: string;
    endAt?: string;
    timezone: string;
    recurrence: 'none' | 'daily' | 'weekly';
    callingWindow: string;
  };
  throttlePerMinute: number;
  retryRules: string;
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed';
  stats: {
    total: number;
    answered: number;
    voicemail: number;
    noAnswer: number;
    optedOut: number;
    conversions: number;
  };
  createdAt: string;
};

export type Call = {
  id: string;
  agentId: string;
  campaignId?: string;
  direction: 'inbound' | 'outbound';
  from: string;
  to: string;
  startedAt: string;
  durationSec: number;
  outcome: 'answered' | 'voicemail' | 'missed' | 'failed';
  sentiment: 'positive' | 'neutral' | 'negative';
  summary: string;
  transcript: { speaker: 'agent' | 'caller'; text: string; ts: number }[];
  extracted: Record<string, string>;
};

export type PhoneNumber = {
  id: string;
  e164: string;
  country: string;
  type: 'local' | 'toll-free';
  assignedAgentId?: string;
  inbound: boolean;
  outbound: boolean;
};

export type KnowledgeItem = {
  id: string;
  title: string;
  content: string;
};

export type KnowledgeCollection = {
  id: string;
  name: string;
  description: string;
  items: KnowledgeItem[];
};
