import axios from "axios";
import { API_URL } from "./config.js";

const api = axios.create({
  baseURL: `${API_URL}/api/notifications/`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
  timeout: 20000,
});

export const getPushPublicKey = async () => {
  const response = await api.get("/push/public-key");
  return response.data.publicKey;
};

export const subscribePush = async (subscription) => {
  const response = await api.post("/push/subscribe", { subscription });
  return response.data;
};

export const unsubscribePush = async (endpoint) => {
  const response = await api.post("/push/unsubscribe", { endpoint });
  return response.data;
};
