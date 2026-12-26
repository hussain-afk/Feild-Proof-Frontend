import axios from "axios";
import { API_URL } from "./config.js";

const api = axios.create({
  baseURL: `${API_URL}/api/warnings`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Public — visitors and every logged-in role can read active warnings
export const getWarnings = async () => {
  try {
    const response = await api.get("/");
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Admin only — publish a new warning for everyone
export const createWarning = async (message) => {
  try {
    const response = await api.post("/", { message });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Admin only — remove a warning for everyone
export const deleteWarning = async (warningId) => {
  try {
    const response = await api.delete(`/${warningId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
