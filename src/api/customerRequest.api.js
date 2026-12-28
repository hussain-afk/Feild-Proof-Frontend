import axios from "axios";
import { API_URL } from "./config.js";

const api = axios.create({
  baseURL: `${API_URL}/api/customer-requests`,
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

// Public — customer form link open hone par manager ka naam
export const getPublicFormInfo = async (managerId) => {
  try {
    const response = await api.get(`/form/${encodeURIComponent(managerId)}`);
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};

// Public — customer apni request bhejta hai
export const submitCustomerRequest = async (managerId, payload) => {
  try {
    const response = await api.post(
      `/form/${encodeURIComponent(managerId)}`,
      payload
    );
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};

// Manager — apni saari requests
export const getMyRequests = async () => {
  try {
    const response = await api.get("/");
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};

// Manager — request ko read mark karo
export const markRequestRead = async (requestId) => {
  try {
    const response = await api.patch(`/${requestId}/read`);
    return response.data;
  } catch (error) {
    throwNormalized(error);
  }
};
