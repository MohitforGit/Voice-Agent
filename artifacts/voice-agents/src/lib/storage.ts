import { Agent, Voice, Campaign, Call, PhoneNumber, KnowledgeCollection } from '@/types';
import { subDays, addDays, subHours, subMinutes } from 'date-fns';

const generateId = () => Math.random().toString(36).substring(2, 9);

const seedVoices: Voice[] = [
  { id: 'v1', name: 'Sarah', gender: 'female', accent: 'American' },
  { id: 'v2', name: 'Marcus', gender: 'male', accent: 'American' },
  { id: 'v3', name: 'Emma', gender: 'female', accent: 'British' },
  { id: 'v4', name: 'James', gender: 'male', accent: 'British' },
  { id: 'v5', name: 'Priya', gender: 'female', accent: 'Indian' },
  { id: 'v6', name: 'David', gender: 'male', accent: 'Australian' },
  { id: 'v7', name: 'Isabella', gender: 'female', accent: 'Spanish' },
  { id: 'v8', name: 'Mateo', gender: 'male', accent: 'Spanish' },
  { id: 'v9', name: 'Sophie', gender: 'female', accent: 'American (Southern)' },
  { id: 'v10', name: 'Wei', gender: 'male', accent: 'Chinese' },
  { id: 'v11', name: 'Chloe', gender: 'female', accent: 'French' },
  { id: 'v12', name: 'Liam', gender: 'male', accent: 'Irish' },
];

const seedAgents: Agent[] = [
  {
    id: 'a1',
    name: 'Front Desk Sarah',
    role: 'Receptionist',
    voiceId: 'v1',
    language: 'English',
    greeting: 'Hi, thanks for calling Bright Smile Dental! I am Sarah, the virtual assistant. How can I help you today?',
    prompt: 'You are a friendly and polite dental receptionist. Answer questions about clinic hours and location. If they want to book an appointment, ask for their preferred day and time.',
    knowledgeIds: ['k1'],
    tools: {
      transfer: true,
      bookAppointment: true,
      sendSms: false,
      collectPayment: false,
    },
    businessHours: 'Mon-Fri 9AM-5PM',
    status: 'active',
    color: '#F97316',
    avatarSeed: 'Sarah',
    createdAt: subDays(new Date(), 30).toISOString(),
  },
  {
    id: 'a2',
    name: 'Sales Marcus',
    role: 'Sales SDR',
    voiceId: 'v2',
    language: 'English',
    greeting: 'Hi, this is Marcus calling from Northwood Realty. I saw you were looking at some properties online.',
    prompt: 'You are a confident, warm real estate sales agent. Ask if they are still looking to buy a home, and try to schedule a showing.',
    knowledgeIds: [],
    tools: {
      transfer: true,
      bookAppointment: true,
      sendSms: true,
      collectPayment: false,
    },
    businessHours: 'Mon-Sat 10AM-6PM',
    status: 'active',
    color: '#0EA5E9',
    avatarSeed: 'Marcus',
    createdAt: subDays(new Date(), 15).toISOString(),
  },
  {
    id: 'a3',
    name: 'Support Emma',
    role: 'Support',
    voiceId: 'v3',
    language: 'English',
    greeting: 'Hello, Sunset Auto Care support. I am Emma. How can I assist with your vehicle today?',
    prompt: 'You are a helpful auto repair support agent. Provide status updates on cars in the shop and answer basic service questions.',
    knowledgeIds: ['k2'],
    tools: {
      transfer: true,
      bookAppointment: false,
      sendSms: true,
      collectPayment: true,
    },
    businessHours: 'Mon-Fri 8AM-6PM',
    status: 'paused',
    color: '#10B981',
    avatarSeed: 'Emma',
    createdAt: subDays(new Date(), 5).toISOString(),
  },
];

const seedKnowledge: KnowledgeCollection[] = [
  {
    id: 'k1',
    name: 'Clinic Information',
    description: 'Basic details about Bright Smile Dental',
    items: [
      { id: 'ki1', title: 'Location', content: 'We are located at 123 Main St, Suite 400. There is free parking in the back.' },
      { id: 'ki2', title: 'Insurance', content: 'We accept Delta Dental, Cigna, and MetLife. We do not accept Medicaid at this time.' },
    ],
  },
  {
    id: 'k2',
    name: 'Auto Care Services',
    description: 'Common services and pricing',
    items: [
      { id: 'ki3', title: 'Oil Change', content: 'A standard oil change is $49.99 and takes about 45 minutes.' },
      { id: 'ki4', title: 'Tire Rotation', content: 'Tire rotation is $29.99 or free with the purchase of 4 new tires.' },
    ],
  },
];

const seedCampaigns: Campaign[] = [
  {
    id: 'c1',
    name: 'Summer Checkup Reminders',
    agentId: 'a1',
    contacts: Array.from({ length: 150 }).map((_, i) => ({
      id: `cont${i}`,
      name: `Patient ${i}`,
      phone: '+15550000000',
      customFields: {},
      status: i < 80 ? 'called' : 'pending',
    })),
    goal: 'Remind patients to book their 6-month cleaning.',
    scriptTemplate: 'Hi {{name}}, it has been 6 months since your last visit...',
    schedule: {
      startAt: subDays(new Date(), 2).toISOString(),
      timezone: 'America/New_York',
      recurrence: 'none',
      callingWindow: '10:00-16:00',
    },
    throttlePerMinute: 5,
    retryRules: 'Retry 1 time after 2 hours if no answer.',
    status: 'running',
    stats: {
      total: 150,
      answered: 45,
      voicemail: 20,
      noAnswer: 15,
      optedOut: 2,
      conversions: 12,
    },
    createdAt: subDays(new Date(), 3).toISOString(),
  },
];

const seedCalls: Call[] = Array.from({ length: 25 }).map((_, i) => ({
  id: `call${i}`,
  agentId: i % 3 === 0 ? 'a1' : i % 3 === 1 ? 'a2' : 'a3',
  campaignId: i % 5 === 0 ? 'c1' : undefined,
  direction: i % 2 === 0 ? 'inbound' : 'outbound',
  from: '+1555' + Math.floor(Math.random() * 10000000).toString().padStart(7, '0'),
  to: '+1555' + Math.floor(Math.random() * 10000000).toString().padStart(7, '0'),
  startedAt: subMinutes(new Date(), Math.floor(Math.random() * 10000)).toISOString(),
  durationSec: Math.floor(Math.random() * 300) + 30,
  outcome: i % 10 === 0 ? 'voicemail' : i % 15 === 0 ? 'missed' : 'answered',
  sentiment: i % 8 === 0 ? 'negative' : i % 4 === 0 ? 'neutral' : 'positive',
  summary: 'Caller wanted to know business hours and book an appointment.',
  transcript: [
    { speaker: 'agent', text: 'Hi, thanks for calling!', ts: 0 },
    { speaker: 'caller', text: 'Hello, when do you open tomorrow?', ts: 3 },
    { speaker: 'agent', text: 'We open at 9 AM tomorrow.', ts: 6 },
  ],
  extracted: {
    intent: 'book_appointment',
    nextStep: 'Send confirmation SMS',
  },
}));

const seedPhoneNumbers: PhoneNumber[] = [
  { id: 'pn1', e164: '+15551234567', country: 'US', type: 'local', assignedAgentId: 'a1', inbound: true, outbound: true },
  { id: 'pn2', e164: '+15559876543', country: 'US', type: 'local', assignedAgentId: 'a2', inbound: true, outbound: true },
  { id: 'pn3', e164: '+18005550000', country: 'US', type: 'toll-free', assignedAgentId: undefined, inbound: true, outbound: false },
];

type AppData = {
  voices: Voice[];
  agents: Agent[];
  knowledge: KnowledgeCollection[];
  campaigns: Campaign[];
  calls: Call[];
  phoneNumbers: PhoneNumber[];
};

export const initializeStorage = () => {
  const isInitialized = localStorage.getItem('app_initialized');
  if (!isInitialized) {
    localStorage.setItem('voices', JSON.stringify(seedVoices));
    localStorage.setItem('agents', JSON.stringify(seedAgents));
    localStorage.setItem('knowledge', JSON.stringify(seedKnowledge));
    localStorage.setItem('campaigns', JSON.stringify(seedCampaigns));
    localStorage.setItem('calls', JSON.stringify(seedCalls));
    localStorage.setItem('phoneNumbers', JSON.stringify(seedPhoneNumbers));
    localStorage.setItem('app_initialized', 'true');
  }
};

export const getStorageData = <T extends keyof AppData>(key: T): AppData[T] => {
  initializeStorage();
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

export const setStorageData = <T extends keyof AppData>(key: T, data: AppData[T]) => {
  localStorage.setItem(key, JSON.stringify(data));
};
