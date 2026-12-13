export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

export interface CurrentUserResponse {
  success: boolean;
  user: User;
}

export interface ApiValidationError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ApiValidationError[];
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  register: (payload: RegisterPayload) => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
}

export type IncidentPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type IncidentStatus = 'Open' | 'In Progress' | 'Resolved';

export const INCIDENT_PRIORITIES: readonly IncidentPriority[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export const INCIDENT_STATUSES: readonly IncidentStatus[] = [
  'Open',
  'In Progress',
  'Resolved',
];

export interface Incident {
  _id: string;
  title: string;
  description: string;
  service: string;
  priority: IncidentPriority;
  status: IncidentStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface IncidentListResponse {
  success: boolean;
  incidents: Incident[];
  pagination: IncidentPagination;
}

export interface IncidentResponse {
  success: boolean;
  incident: Incident;
}

export interface DeleteIncidentResponse {
  success: boolean;
  message: string;
  deletedId: string;
}

export interface IncidentQueryParams {
  search?: string;
  priority?: IncidentPriority | '';
  status?: IncidentStatus | '';
  page?: number;
  limit?: number;
}

export interface CreateIncidentPayload {
  title: string;
  description: string;
  service: string;
  priority: IncidentPriority;
  status: IncidentStatus;
}

export interface UpdateIncidentPayload {
  title?: string;
  description?: string;
  service?: string;
  priority?: IncidentPriority;
  status?: IncidentStatus;
}

export interface IncidentStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  critical: number;
  byPriority: Record<IncidentPriority, number>;
  byStatus: Record<IncidentStatus, number>;
}

export interface IncidentStatsResponse {
  success: boolean;
  stats: IncidentStats;
}

export interface CommentAuthor {
  _id: string;
  name: string;
}

export interface Comment {
  _id: string;
  incident: string;
  author: CommentAuthor;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentListResponse {
  success: boolean;
  comments: Comment[];
}

export interface CommentResponse {
  success: boolean;
  comment: Comment;
}

export interface DeleteCommentResponse {
  success: boolean;
  message: string;
  deletedId: string;
}

export interface CreateCommentPayload {
  content: string;
}
