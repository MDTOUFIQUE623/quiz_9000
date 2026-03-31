import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 30000,
});

export const uploadFile = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/api/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const uploadText = (text, title = 'Pasted Text') =>
  api.post('/api/upload/text', { text, title });

export const startGeneration = (documentId) =>
  api.post('/api/generate', { document_id: documentId });

export const getStatus = (sessionId) =>
  api.get(`/api/status/${sessionId}`);

export const getSessionInfo = (sessionId) =>
  api.get(`/api/quiz/session/${sessionId}`);

export const getRoundQuestions = (sessionId, roundNumber) =>
  api.get(`/api/quiz/session/${sessionId}/round/${roundNumber}`);

export const submitRound = (sessionId, roundNumber, answers) =>
  api.post(`/api/quiz/session/${sessionId}/round/${roundNumber}/submit`, { answers });

export const getRoundResults = (sessionId, roundNumber) =>
  api.get(`/api/quiz/session/${sessionId}/round/${roundNumber}/results`);

export const getSessionSummary = (sessionId) =>
  api.get(`/api/quiz/session/${sessionId}/summary`);

export const listSessions = () =>
  api.get('/api/quiz/sessions');
