import axios from "axios";
import { API_URL } from "./config.js";

const api = axios.create({
  baseURL: `${API_URL}/api/verify`,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

/**
 * Monthly work report.
 * @param {string} month - "YYYY-MM"
 * @param {boolean} includePending - whether to include pending/rejected rows
 */
export const getMonthlyReportAPI = async (month, includePending = false) => {
  const response = await api.get("/monthly", {
    params: { month, includePending },
  });
  return response.data;
};
