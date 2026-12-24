import axios from "axios";
import { API_URL } from "./config.js";

const api = axios.create({
  baseURL: `${API_URL}/api/tickets`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Worker / manager — open a new support ticket
export const createTicket = async (ticketData) => {
  try {
    const response = await api.post("/", ticketData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Admin only — these endpoints return 403 for every other role
export const getTickets = async (params = {}) => {
  try {
    const response = await api.get("/", { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getTicket = async (ticketId) => {
  try {
    const response = await api.get(`/${ticketId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const resolveTicket = async (ticketId, isResolved = true) => {
  try {
    const response = await api.patch(`/${ticketId}/resolve`, { isResolved });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const deleteTicket = async (ticketId) => {
  try {
    const response = await api.delete(`/${ticketId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
