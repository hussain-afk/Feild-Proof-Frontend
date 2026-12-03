import {
  updateProfileByAdmin,
  updateRequestStatus,
  banUser,
  addPlan
} from "../api/admin.api.js";
import toast from "react-hot-toast";
import { useContext } from "react";
import { context } from "../context/context.jsx";

const useAdmin = () => {
  const { setIsLoading } = useContext(context);

  const updateUserProfileByAdmin = async (
    userId,
    name,
    email,
    phone,
    hourlyRate,
    role,
    isVerified
  ) => {
    try {
      setIsLoading(true);
      const response = await updateProfileByAdmin(
        userId,
        name,
        email,
        phone,
        hourlyRate,
        role,
        isVerified
      );
      toast.success("User profile updated successfully");
      return response;
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to update user profile"
      );
      console.error("Error updating user profile:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const updateManagerRequestStatus = async (requestId, status) => {
    try {
      setIsLoading(true);
      const response = await updateRequestStatus(requestId, status);
      toast.success("Request status updated successfully");
      return response;
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to update request status"
      );
      console.error("Error updating request status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBanUser = async (userId) => {
    try {
      setIsLoading(true);
      const response = await banUser(userId);
      toast.success("User banned successfully");
      return response;
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to ban user"
      );
      console.error("Error banning user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPlan = async (planData) => {
    try {
      setIsLoading(true);
      const response = await addPlan(planData);
      toast.success("Plan added successfully");
      return response;
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to add plan"
      );
      console.error("Error adding plan:", error);
    } finally {
      setIsLoading(false);
    }
  }

  return {
    updateUserProfileByAdmin,
    updateManagerRequestStatus,
    handleBanUser,
    handleAddPlan,
  };
};

export default useAdmin;