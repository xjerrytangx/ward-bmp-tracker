import { useEffect, useRef, useState } from 'react';
import { Shield, Unlock } from 'lucide-react';

interface PrivacyOverlayProps {
  requirePin: boolean;
  expectedPin: string;
  lockReason?: string;
  onUnlock: () => void;
}

export function PrivacyOverlay({
  requirePin,
  expectedPin,
  lockReason,
  onUnlock,
}: PrivacyOverlayProps) {
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (requirePin) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(timer);
    }
  }, [requirePin]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (requirePin) {
      if (pinInput.trim() !== expectedPin) {
        setError(true);
        return;
      }
    }
    setError(false);
    setPinInput('');
    onUnlock();
  };

  return (
    <div
      id="privacy-overlay"
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-md flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 sm:p-8 text-center border border-slate-200"
      >
        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto mb-4">
          <Shield className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 mb-1">私隱保護模式已啟動</h2>
        <p className="text-sm text-slate-500 mb-2">
          Privacy Screen Active • 所有個案資料已遮蔽
        </p>
        {lockReason && (
          <p className="text-xs font-medium text-clinical-700 bg-clinical-50 border border-clinical-200 rounded-lg px-3 py-1.5 mb-5">
            {lockReason}
          </p>
        )}

        {requirePin && (
          <div className="mb-5 mt-4">
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              請輸入 4 位職員密碼 (Staff PIN)
            </label>
            <input
              ref={inputRef}
              type="password"
              maxLength={4}
              inputMode="numeric"
              placeholder="••••"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setError(false);
              }}
              className="w-40 mx-auto text-center text-2xl tracking-[0.5em] font-bold px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-clinical-500 focus:border-clinical-500 outline-none"
            />
            {error && (
              <p className="text-xs text-rose-600 mt-2">密碼不正確，請重試 (預設: 0000)</p>
            )}
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white font-semibold shadow-xs transition flex items-center justify-center gap-2 mt-2"
        >
          <Unlock className="w-4 h-4" />
          <span>解除遮蔽 (Unlock)</span>
        </button>
      </form>
    </div>
  );
}
