import {
  inviteWorker,
  inviteManager,
  acceptInvite,
  rejectInvite,
  leaveTeam,
} from "../api/invitation.api.js";
import toast from "react-hot-toast";
import { useContext } from "react";
import { context } from "../context/context.jsx";

// Har invitation action ka pending UI us card/button par dikhta hai jo action
// trigger karta hai — is liye yahan global loader nahi chhua jata.
const useInvitation = () => {
  const {
    user,
    syncUser,
    fetchRoleData,
    setMyInvitations,
    setManagerInvitations,
    setManagerReceivedInvitations,
  } = useContext(context);

  const handleInviteWorker = async (workerId) => {
    try {
      const response = await inviteWorker(workerId);
      toast.success(response.message || "Invitation sent successfully");
      return response;
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Error sending invitation"
      );
    }
  };

  // Worker kisi bhi manager ko invite bhej sakta hai (chahe pehle se team mein ho).
  const handleInviteManager = async (managerId) => {
    try {
      const response = await inviteManager(managerId);
      toast.success(response.message || "Invitation sent successfully");

      if (fetchRoleData) {
        await fetchRoleData("worker");
      }

      return response;
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Error sending invitation"
      );
    }
  };

  const handleAcceptInvite = async (inviteId) => {
    try {
      const response = await acceptInvite(inviteId);
      toast.success(response.message || "Invitation accepted successfully");

      if (user?.role === "manager") {
        if (setManagerReceivedInvitations) {
          setManagerReceivedInvitations((list) =>
            (list || []).filter((i) => i._id !== inviteId)
          );
        }

        if (setManagerInvitations) {
          setManagerInvitations((list) =>
            (list || []).filter((i) => i._id !== inviteId)
          );
        }

        if (fetchRoleData) {
          await fetchRoleData("manager");
        }
      } else {
        if (syncUser) {
          await syncUser();
        }

        if (setMyInvitations) {
          setMyInvitations((list) =>
            (list || []).filter((i) => i._id !== inviteId)
          );
        }
      }

      return response;
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Error accepting invitation"
      );
    }
  };

  const handleRejectInvite = async (inviteId) => {
    try {
      const response = await rejectInvite(inviteId);
      toast.success(response.message || "Invitation rejected successfully");

      if (user?.role === "manager") {
        if (setManagerReceivedInvitations) {
          setManagerReceivedInvitations((list) =>
            (list || []).filter((i) => i._id !== inviteId)
          );
        }

        if (setManagerInvitations) {
          setManagerInvitations((list) =>
            (list || []).filter((i) => i._id !== inviteId)
          );
        }
      } else if (setMyInvitations) {
        setMyInvitations((list) =>
          (list || []).filter((i) => i._id !== inviteId)
        );
      }

      return response;
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Error rejecting invitation"
      );
    }
  };

  const handleLeaveTeam = async () => {
    try {
      const response = await leaveTeam();
      toast.success(response.message || "Left the team successfully");
      if (syncUser) {
        await syncUser();
      }
      return response;
    } catch (error) {
      toast.error(error.response?.data?.message || "Error leaving team");
    }
  };

  return {
    handleInviteWorker,
    handleInviteManager,
    handleAcceptInvite,
    handleRejectInvite,
    handleLeaveTeam,
  };
};

export default useInvitation;
