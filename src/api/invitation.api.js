import axios from "axios";
import { API_URL } from "./config.js";

const api = axios.create({
    baseURL: `${API_URL}/api/invitations/`,
    headers: {
        "Content-Type": "application/json",
    },
    withCredentials: true,
});

export const getWorkerInvitations = async () => {
    try {
        const res = await api.get("/worker-invitations");
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const getWorkerSentInvitations = async () => {
    try {
        const res = await api.get("/worker-sent-invitations");
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const getAvailableManagers = async () => {
    try {
        const res = await api.get("/available-managers");
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const getManagerInvitations = async () => {
    try {
        const res = await api.get("/manager-invitations");
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const getManagerReceivedInvitations = async () => {
    try {
        const res = await api.get("/manager-received-invitations");
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const inviteWorker = async (workerId) => {
    try {
        const res = await api.post("/invite", { workerId });
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const inviteManager = async (managerId) => {
    try {
        const res = await api.post("/invite", { managerId });
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const acceptInvite = async (invitationId) => {
    try {
        const res = await api.post("/accept-invite",{ invitationId });
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const rejectInvite = async (invitationId) => {
    try {
        const res = await api.post("/reject-invite",{ invitationId });
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}

export const leaveTeam = async () => {
    try {
        const res = await api.put("/leave-team");
        return res.data;
    } catch (error) {
        throw error.response?.data || error;
    }
}