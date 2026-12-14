import { FilePenLine, UserX } from 'lucide-react';
import type { PatientPlan } from '../types/bmp';

interface ManageTabProps {
  patient: PatientPlan;
  onEditPlan: (patientId: string) => void;
  onConfirmDischarge: (patientId: string) => void;
}

export function ManageTab({ patient, onEditPlan, onConfirmDischarge }: ManageTabProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Edit Plan Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="w-12 h-12 rounded-xl bg-clinical-50 text-clinical-600 flex items-center justify-center mb-4">
          <FilePenLine className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-1">編輯行為修正計劃</h3>
        <p className="text-sm text-slate-500 mb-5">
          調整此個案的計劃目的、新增或修改行為任務、評分頻率及獎勵兌換項目。
        </p>
        <button
          type="button"
          onClick={() => onEditPlan(patient.id)}
          className="px-5 py-2.5 rounded-xl bg-clinical-600 hover:bg-clinical-700 text-white text-sm font-semibold transition"
        >
          開啟計劃編輯器 (Edit Plan)
        </button>
      </div>

      {/* Discharge & Permanent Wipe Card */}
      <div className="bg-white p-6 rounded-2xl border border-rose-200 shadow-xs">
        <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
          <UserX className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-rose-700 mb-1">出院並徹底清除資料</h3>
        <p className="text-sm text-slate-500 mb-5">
          當個案出院或結束計劃時，永久從本機瀏覽器刪除此個案的所有計劃與評分紀錄，以保障病人私隱。
        </p>
        <button
          type="button"
          onClick={() => onConfirmDischarge(patient.id)}
          className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition"
        >
          出院並徹底清除 (Discharge &amp; Wipe)
        </button>
      </div>
    </div>
  );
}
