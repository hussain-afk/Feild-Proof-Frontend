import {
  updateProfileByAdmin,
  updateRequestStatus,
  banUser,
  addPlan
} from "../api/admin.api.js";
import toast from "react-hot-toast";

// Admin actions ka loader unke apne button/item par hota hai (component state).
const useAdmin = () => {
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
    }
  };

  const updateManagerRequestStatus = async (requestId, status) => {
    try {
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
    }
  };

  const handleBanUser = async (userId) => {
    try {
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
    }
  };

  const handleAddPlan = async (planData) => {
    try {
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
    }
  };

  return {
    updateUserProfileByAdmin,
    updateManagerRequestStatus,
    handleBanUser,
    handleAddPlan,
  };
};

export default useAdmin;
