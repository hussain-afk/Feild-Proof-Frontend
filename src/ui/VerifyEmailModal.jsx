import { useEffect, useState } from "react";
import { Loader2, AlertCircle, CheckCircle2, Mail, KeyRound } from "lucide-react";
import Modal from "./Modal.jsx";
import useAuth from "../hooks/useAuth.jsx";
import {
  clearPendingVerification,
  getPendingVerification,
  savePendingVerification,
} from "../services/verification.storage.js";


const RESEND_SECONDS = 60;
const CODE_LENGTH = 6;

const inputClass =
  "w-full h-11 rounded-xl bg-[var(--color-white)] border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:rounded-lg";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

function VerifyEmailModal({ isOpen, onClose, email, onVerified }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Verify your email"
      subtitle="We will send a 6 digit code to confirm this email is yours."
      maxWidth="max-w-lg"
    >
      {/* Band hone par form hat jata hai, is liye har baar fresh shuru hota hai */}
      {isOpen && <VerifyForm email={email} onClose={onClose} onVerified={onVerified} />}
    </Modal>
  );
}

function VerifyForm({ email, onClose, onVerified }) {
  const { sendEmailVerificationCode, verifyEmail } = useAuth();

  // Pehle se code bheja hua hai? (jaise page reload ke baad) To seedha step 2 se shuru karo
  const [pending] = useState(() => getPendingVerification(email));

  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(Boolean(pending)); // step 2 tab khulta hai jab code chala jaye
  const [secondsLeft, setSecondsLeft] = useState(() =>
    pending ? Math.max(0, RESEND_SECONDS - Math.floor((Date.now() - pending.sentAt) / 1000)) : 0
  ); // resend ka countdown
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(
    pending ? `A code was already sent to ${email}. Enter it below, or resend it.` : ""
  );

  // Countdown: har second ek kam
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const handleSendCode = async () => {
    setError("");
    setInfo("");
    setIsSending(true);

    try {
      await sendEmailVerificationCode(email);
      savePendingVerification(email); // wapas aane par yahin se shuru hoga
      setCodeSent(true);
      setSecondsLeft(RESEND_SECONDS);
      setInfo(`We sent a ${CODE_LENGTH} digit code to ${email}. It may take a minute to arrive.`);
    } catch (err) {
      setError(getErrorMessage(err, "Could not send the code. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault(); // page reload na ho
    setError("");
    setIsVerifying(true);

    try {
      await verifyEmail(email, code);
      clearPendingVerification();
      onVerified?.();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Wrong or expired code. Please try again."));
    } finally {
      setIsVerifying(false);
    }
  };

  // Cancel dabane ka matlab: ab verify nahi karna, to yaad rakha hua code bhi hata do
  const handleCancel = () => {
    clearPendingVerification();
    onClose();
  };

  const canSend = !isSending && secondsLeft === 0;
  const canVerify = codeSent && code.length === CODE_LENGTH && !isVerifying;

  return (
    <form onSubmit={handleVerify} className="space-y-3.5 sm:space-y-4">
      {/* ===== Step 1: email aur "Send code" ===== */}
      <div>
        <label htmlFor="verify-email" className="mb-1.5 block text-[13px] font-medium text-slate-800 sm:text-sm">
          Email address
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          {/* Sirf aapki apni account wali email verify hoti hai, is liye ye badli nahi ja sakti */}
          <input id="verify-email" type="email" value={email || ""} disabled className={`${inputClass} pl-10`} />
        </div>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500 sm:text-xs">
          To verify a different email, change it in your profile and save first.
        </p>
      </div>

      <button
        type="button"
        onClick={handleSendCode}
        disabled={!canSend}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-medium text-white transition active:scale-[0.99] hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:rounded-lg"
      >
        {isSending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending...
          </>
        ) : codeSent ? (
          secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"
        ) : (
          "Send verification code"
        )}
      </button>

      {/* ===== Step 2: code aur "Verify" (code bhejne ke baad khulte hain) ===== */}
      <div className="border-t border-slate-200 pt-4">
        <label htmlFor="verify-code" className="mb-1.5 block text-[13px] font-medium text-slate-800 sm:text-sm">
          Verification code
        </label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            id="verify-code"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            value={code}
            // Sirf digits chalte hain
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
            placeholder={codeSent ? "Enter the 6 digit code" : "Send the code first"}
            disabled={!codeSent}
            className={`${inputClass} pl-10 font-mono tracking-widest`}
          />
        </div>
      </div>

      {info && !error && (
        <p className="flex items-start gap-2 rounded-xl border border-blue-500/20 bg-blue-600/10 px-3 py-2.5 text-xs leading-relaxed text-blue-700 sm:rounded-lg">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="min-w-0 break-words">{info}</span>
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs leading-relaxed text-red-700 sm:rounded-lg"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="min-w-0 break-words">{error}</span>
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
        <button
          type="button"
          onClick={handleCancel}
          className="h-11 flex-1 rounded-xl border border-slate-300 bg-slate-100 text-sm font-medium text-slate-500 transition hover:bg-slate-200 active:scale-[0.99] sm:h-10 sm:rounded-lg sm:text-slate-400"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={!canVerify}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-medium text-white transition active:scale-[0.99] hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:rounded-lg"
        >
          {isVerifying ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            "Verify code"
          )}
        </button>
      </div>
    </form>
  );
}

export default VerifyEmailModal;