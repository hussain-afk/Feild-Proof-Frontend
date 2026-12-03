import axios from 'axios';
import { API_URL } from './config.js';

const api = axios.create({
  baseURL: `${API_URL}/api/admin`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Include cookies in requests
});

export const getAdminInfos = async () => {
    try {
        const response = await api.get('/admin-info');
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const getAllPlans = async () => {
    try {
        const response = await api.get('/all-plans');
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const updateProfileByAdmin = async (userId, name, email, phone, hourlyRate, role, isVerified) => {
    try {
        const response = await api.put(`/update-user/${userId}`, {
            name,
            email,
            phone,
            hourlyRate,
            role,
            isVerified
        });
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const addPlan = async (planData) => {
    try {
        const response = await api.post('/add-plan', planData);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const getManagerRequests = async () => {
    try {
        const response = await api.get('/manager-requests');
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const updateRequestStatus = async (requestId, status) => {
    console.log("Updating request status:", requestId, status);
    try {
        const response = await api.put(`/update-manager-request/${requestId}`,{
            status
        });
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const banUser = async (userId) => {
    try {
        const response = await api.put(`/ban-user/${userId}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}