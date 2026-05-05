import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getStorageData, setStorageData } from '@/lib/storage';
import { Agent, Voice, Campaign, Call, PhoneNumber } from '@/types';
import { toast } from 'sonner';

export const useVoices = () => {
  return useQuery({
    queryKey: ['voices'],
    queryFn: () => getStorageData('voices'),
  });
};

export const useAgents = () => {
  return useQuery({
    queryKey: ['agents'],
    queryFn: () => getStorageData('agents'),
  });
};

export const useAgent = (id: string) => {
  return useQuery({
    queryKey: ['agents', id],
    queryFn: () => {
      const agents = getStorageData('agents');
      return agents.find((a) => a.id === id);
    },
    enabled: !!id,
  });
};

export const useCreateAgent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (newAgent: Omit<Agent, 'id' | 'createdAt'>) => {
      const agents = getStorageData('agents');
      const agent: Agent = {
        ...newAgent,
        id: Math.random().toString(36).substring(2, 9),
        createdAt: new Date().toISOString(),
      };
      setStorageData('agents', [...agents, agent]);
      return agent;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      toast.success('Agent created successfully');
    },
  });
};

export const useUpdateAgent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Agent> }) => {
      const agents = getStorageData('agents');
      const index = agents.findIndex((a) => a.id === id);
      if (index === -1) throw new Error('Agent not found');
      const updatedAgent = { ...agents[index], ...data };
      agents[index] = updatedAgent;
      setStorageData('agents', agents);
      return updatedAgent;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      queryClient.invalidateQueries({ queryKey: ['agents', data.id] });
      toast.success('Agent updated successfully');
    },
  });
};

export const useDeleteAgent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const agents = getStorageData('agents');
      setStorageData('agents', agents.filter((a) => a.id !== id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      toast.success('Agent deleted');
    },
  });
};

export const useCampaigns = () => {
  return useQuery({
    queryKey: ['campaigns'],
    queryFn: () => getStorageData('campaigns'),
  });
};

export const useCampaign = (id: string) => {
  return useQuery({
    queryKey: ['campaigns', id],
    queryFn: () => {
      const campaigns = getStorageData('campaigns');
      return campaigns.find((c) => c.id === id);
    },
    enabled: !!id,
  });
};

export const useCreateCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (newCampaign: Omit<Campaign, 'id' | 'createdAt' | 'stats'>) => {
      const campaigns = getStorageData('campaigns');
      const campaign: Campaign = {
        ...newCampaign,
        id: Math.random().toString(36).substring(2, 9),
        stats: { total: newCampaign.contacts.length, answered: 0, voicemail: 0, noAnswer: 0, optedOut: 0, conversions: 0 },
        createdAt: new Date().toISOString(),
      };
      setStorageData('campaigns', [...campaigns, campaign]);
      return campaign;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Campaign scheduled successfully');
    },
  });
};

export const useUpdateCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Campaign> }) => {
      const campaigns = getStorageData('campaigns');
      const index = campaigns.findIndex((c) => c.id === id);
      if (index === -1) throw new Error('Campaign not found');
      const updatedCampaign = { ...campaigns[index], ...data };
      campaigns[index] = updatedCampaign;
      setStorageData('campaigns', campaigns);
      return updatedCampaign;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns', data.id] });
    },
  });
};

export const useDeleteCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const campaigns = getStorageData('campaigns');
      setStorageData('campaigns', campaigns.filter((c) => c.id !== id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Campaign deleted');
    },
  });
};

export const useCalls = () => {
  return useQuery({
    queryKey: ['calls'],
    queryFn: () => getStorageData('calls'),
  });
};

export const usePhoneNumbers = () => {
  return useQuery({
    queryKey: ['phoneNumbers'],
    queryFn: () => getStorageData('phoneNumbers'),
  });
};

// ─── Knowledge (real API) ────────────────────────────────────────────────────

export interface KnowledgeDocument {
  id: number;
  collectionId: number;
  title: string;
  createdAt: string;
}

export interface KnowledgeCollectionApi {
  id: number;
  name: string;
  description: string;
  createdAt: string;
  documentCount: number;
  documents: KnowledgeDocument[];
}

async function apiFetch<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts?.headers },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const useKnowledgeCollections = () => {
  return useQuery<KnowledgeCollectionApi[]>({
    queryKey: ['knowledge-collections'],
    queryFn: () => apiFetch('/knowledge/collections'),
  });
};

export const useCreateKnowledgeCollection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description: string }) =>
      apiFetch<KnowledgeCollectionApi>('/knowledge/collections', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-collections'] });
      toast.success('Collection created');
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useDeleteKnowledgeCollection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/knowledge/collections/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-collections'] });
      toast.success('Collection deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useUploadDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      collectionId,
      title,
      content,
    }: {
      collectionId: number;
      title: string;
      content: string;
    }) =>
      apiFetch(`/knowledge/collections/${collectionId}/documents`, {
        method: 'POST',
        body: JSON.stringify({ title, content }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-collections'] });
      toast.success('Document added and indexed');
    },
    onError: (e: Error) => toast.error(`Upload failed: ${e.message}`),
  });
};

export const useDeleteDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/knowledge/documents/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-collections'] });
      toast.success('Document deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

// Keep legacy hook so old imports don't break
export const useKnowledge = useKnowledgeCollections;
