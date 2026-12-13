import api from './axios';
import type {
  CommentListResponse,
  CommentResponse,
  CreateCommentPayload,
  DeleteCommentResponse,
} from '../types';

export const fetchComments = async (incidentId: string): Promise<CommentListResponse> => {
  const { data } = await api.get<CommentListResponse>(`/incidents/${incidentId}/comments`);
  return data;
};

export const createComment = async (
  incidentId: string,
  payload: CreateCommentPayload
): Promise<CommentResponse> => {
  const { data } = await api.post<CommentResponse>(`/incidents/${incidentId}/comments`, payload);
  return data;
};

export const deleteComment = async (
  incidentId: string,
  commentId: string
): Promise<DeleteCommentResponse> => {
  const { data } = await api.delete<DeleteCommentResponse>(
    `/incidents/${incidentId}/comments/${commentId}`
  );
  return data;
};
