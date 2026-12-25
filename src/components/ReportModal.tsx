import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  REPORT_REASON_OPTIONS,
  type ReportReason,
  type RpwProfile,
} from '../types';

interface ReportModalProps {
  target: RpwProfile;
  onClose: () => void;
  onSubmit: (reason: ReportReason, details: string) => Promise<void>;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  target,
  onClose,
  onSubmit,
}) => {
  const [reason, setReason] = useState<ReportReason>('Harassment');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(reason, details);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="theme-surface w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-ink shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="report-dialog-title" className="font-display text-2xl font-semibold">
              Report {target.rpName}
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Flag any violation of the Falling Game RPW Rules &amp; Regulations.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="report-reason" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Reason
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="theme-surface min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            >
              {REPORT_REASON_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Details (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={500}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Briefly describe what happened..."
              className="theme-surface w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink placeholder:text-ink-muted resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="theme-surface inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink hover:bg-accent-hover disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
