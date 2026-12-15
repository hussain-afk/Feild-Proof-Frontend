import axios from "axios";
import { API_URL } from "./config";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

export const getMySubscription = async () => {
  const response = await api.get("/api/billing/my-subscription");
  return response.data;
};

export const cancelMySubscription = async () => {
  const response = await api.put("/api/billing/cancel-subscription");
  return response.data;
};

export const createCheckoutSession = async (planId) => {
  const response = await api.post("/api/billing/checkout", { planId });
  return response.data;
};

export const verifyPayment = async (tracker) => {
  const response = await api.get("/api/billing/verify-payment", {
    params: { tracker },
  });

  return response.data;
};

// --------------------------------------------------
// Manual payments (JazzCash / Easypaisa / bank transfer)
// --------------------------------------------------

// Kaunse payment raaste khule hain (Safepay button visible/hidden + manual methods)
export const getPaymentOptions = async () => {
  try {
    const response = await api.get("/api/billing/payment-options");
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getManualPaymentInstructions = async () => {
  try {
    const response = await api.get("/api/billing/manual-instructions");
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getMyPayments = async () => {
  try {
    const response = await api.get("/api/billing/my-payments");
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const submitManualPaymentRequest = async ({
  planId,
  method,
  reference,
  note,
  proofFile,
}) => {
  const formData = new FormData();

  formData.append("planId", planId);
  formData.append("method", method);
  formData.append("reference", reference);

  if (note) formData.append("note", note);
  if (proofFile) formData.append("proof", proofFile);

  // Axios khud multipart boundary set karta hai; JSON header yahan galat hoga.
  try {
    const response = await axios.post(
      `${API_URL}/api/billing/manual-request`,
      formData,
      { withCredentials: true }
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};