import { useContext, useState } from "react";
import VerificationCard from "../components/VerificationCard";
import LiveTrackingModal from "../components/LiveTrackingModal";
import { context } from "../../../context/context";
import { ShieldCheck, Inbox } from "lucide-react";
import useVerification from "../../../hooks/useVerification";
import LoadingState from "../../LoadingState.jsx";

function VerificationPage() {
  const { deleteVerification, onApprove, onReject } = useVerification();
  const { verificationStatus, isLoading } = useContext(context);

  const [liveTask, setLiveTask] = useState(null);

  // Manager Approve Handler
  const handleApprove = async (record) => {
    console.log("Approve Verification ID:", record._id);
    await onApprove(record._id);
  };

  // Manager Reject Handler
  const handleReject = async (record, reason) => {
    console.log("Reject Verification ID:", record._id, "Reason:", reason);
    await onReject(record._id, reason);
  };

  // Manager Delete Handler
  const handleDeleteVerification = async (record) => {
    console.log("Delete Verification ID:", record._id);
    await deleteVerification(record._id);
  };

  // Live tracking — verification record ke task se modal kholta hai
  const handleSeeLive = (record) => {
    const taskRef = record?.task;
    const taskId = taskRef?._id || taskRef;

    if (!taskId) return;

    setLiveTask({
      _id: String(taskId),
      title: taskRef?.title || "Field task",
      siteLocation: taskRef?.siteLocation || null,
    });
  };

  if (isLoading) {
    return (
      <LoadingState
        message="Loading verifications"
        subtext="Syncing verification requests"
      />
    );
  }

  return (
    <div className="min-h-screen text-slate-200 p-4 sm:p-6 lg:p-8">
      {/* PAGE HEADER */}
      <div className="max-w-5xl mx-auto mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Work Verification Hub
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Review and audit field worker check-in and check-out submission
              proofs.
            </p>
          </div>
        </div>
      </div>

      {/* CONTENT LAYOUT / EMPTY STATE */}
      <div className="max-w-5xl mx-auto">
        {verificationStatus && verificationStatus.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-1 xl:grid-cols-2 gap-8 items-start">
            {verificationStatus.map((item) => (
              <VerificationCard
                key={item._id}
                verificationData={item}
                onApprove={handleApprove}
                onReject={handleReject}
                onDeleteVerification={handleDeleteVerification}
                onSeeLive={handleSeeLive}
              />
            ))}
          </div>
        ) : (
          <div className="w-full max-w-md mx-auto mt-12 bg-[#111827] border border-slate-800 rounded-2xl p-8 text-center shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mx-auto text-slate-500 mb-4">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-white mb-1">
              No Verifications Available
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              There are currently no active worker check-in or check-out records
              waiting for review.
            </p>
          </div>
        )}
      </div>

      {/* LIVE TRACKING MODAL */}
      <LiveTrackingModal
        isOpen={Boolean(liveTask)}
        task={liveTask}
        onClose={() => setLiveTask(null)}
      />
    </div>
  );
}

export default VerificationPage;