import axios from "axios";
import { API_URL } from "./config.js";

const api = axios.create({
  baseURL: `${API_URL}/api/leave`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

const throwNormalized = (error) => {
  if (error?.response) {
    throw {
      ...(error.response.data || {}),
      status: error.response.status,
    };
  }
  throw error;
};

// Worker - leave request bhejo
export const applyLeave = async ({ startDate, days, reason }) => {
  try {
    const response = await api.post("/apply", { startDate, days, reason });
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};

// Worker - apni current leave status
export const getMyLeave = async () => {
  try {
    const response = await api.get("/me");
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};

// Worker - pending request cancel karo
export const cancelLeave = async () => {
  try {
    const response = await api.patch("/cancel");
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};

// Manager - team ki pending + approved leaves
export const getTeamLeaves = async () => {
  try {
    const response = await api.get("/team");
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};

// Manager - approve / reject
export const approveLeave = async (workerId) => {
  try {
    const response = await api.patch(
      `/${encodeURIComponent(workerId)}/approve`
    );
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};

export const rejectLeave = async (workerId) => {
  try {
    const response = await api.patch(
      `/${encodeURIComponent(workerId)}/reject`
    );
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};
