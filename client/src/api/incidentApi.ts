import api from './axios';
import type {
  CreateIncidentPayload,
  DeleteIncidentResponse,
  IncidentListResponse,
  IncidentQueryParams,
  IncidentResponse,
  IncidentStatsResponse,
  UpdateIncidentPayload,
} from '../types';

export const fetchIncidents = async (
  params: IncidentQueryParams = {}
): Promise<IncidentListResponse> => {
  const query: Record<string, string | number> = {};

  if (params.search && params.search.trim()) {
    query.search = params.search.trim();
  }
  if (params.priority) {
    query.priority = params.priority;
  }
  if (params.status) {
    query.status = params.status;
  }
  if (params.page) {
    query.page = params.page;
  }
  if (params.limit) {
    query.limit = params.limit;
  }

  const { data } = await api.get<IncidentListResponse>('/incidents', { params: query });
  return data;
};

export const fetchIncidentStats = async (): Promise<IncidentStatsResponse> => {
  const { data } = await api.get<IncidentStatsResponse>('/incidents/stats');
  return data;
};

export const fetchIncidentById = async (id: string): Promise<IncidentResponse> => {
  const { data } = await api.get<IncidentResponse>(`/incidents/${id}`);
  return data;
};

export const createIncident = async (
  payload: CreateIncidentPayload
): Promise<IncidentResponse> => {
  const { data } = await api.post<IncidentResponse>('/incidents', payload);
  return data;
};

export const updateIncident = async (
  id: string,
  payload: UpdateIncidentPayload
): Promise<IncidentResponse> => {
  const { data } = await api.put<IncidentResponse>(`/incidents/${id}`, payload);
  return data;
};

export const deleteIncident = async (id: string): Promise<DeleteIncidentResponse> => {
  const { data } = await api.delete<DeleteIncidentResponse>(`/incidents/${id}`);
  return data;
};
