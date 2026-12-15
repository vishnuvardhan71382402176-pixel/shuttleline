import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, QrCode, ShieldCheck } from 'lucide-react';
import { formatInr } from '../data/courtRentalData';

interface UpiQrPaymentBoxProps {
  amountInr: number;
  title: string;
  purposeNote: string;
  paymentRef: string;
  onPaymentRefChange: (val: string) => void;
  submitLabel: string;
  submitting?: boolean;
  onCancel?: () => void;
  onConfirmPayment?: () => void;
  insideForm?: boolean;
}

const ARENA_UPI_ID = 'shuttleline.arena@okicici';
const ARENA_MERCHANT_NAME = 'ShuttleLine India Arena';

export const UpiQrPaymentBox: React.FC<UpiQrPaymentBoxProps> = ({
  amountInr,
  title,
  purposeNote,
  paymentRef,
  onPaymentRefChange,
  submitLabel,
  submitting = false,
  onCancel,
  onConfirmPayment,
  insideForm = false,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const upiUri = `upi://pay?pa=${encodeURIComponent(ARENA_UPI_ID)}&pn=${encodeURIComponent(
    ARENA_MERCHANT_NAME
  )}&am=${amountInr.toFixed(2)}&cu=INR&tn=${encodeURIComponent(purposeNote.slice(0, 48))}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 220,
      margin: 2,
      color: {
        dark: '#0E1A14',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [upiUri]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(ARENA_UPI_ID);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#0F7652]/40 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6E3] dark:border-[#243B2F] pb-3">
        <div>
          <p className="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] inline-flex items-center gap-1.5">
            <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
            <span>UPI QR Payment Procedure</span>
          </p>
          <h4 className="font-display text-lg font-bold text-[#0E1A14] dark:text-white mt-0.5">
            {title}
          </h4>
        </div>
        <div className="text-right">
          <span className="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] block">
            Payable Amount
          </span>
          <span className="font-mono text-xl font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
            {formatInr(amountInr)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        {/* High-contrast white QR card for reliable camera scanning in light & dark mode */}
        <div className="sm:col-span-5 flex flex-col items-center">
          <div className="p-2.5 bg-white rounded-xl border border-[#E2E6E3] w-40 h-40 flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`UPI Payment QR code for ${formatInr(amountInr)}`}
                className="w-36 h-36 object-contain"
              />
            ) : (
              <span className="text-xs text-[#5A6B62]">Generating QR...</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleCopyUpi()}
            className="mt-2 min-h-[32px] px-2.5 py-1 rounded-md border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-[11px] font-mono text-[#0E1A14] dark:text-[#F1F5F3] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#0F7652]"
          >
            <span>{ARENA_UPI_ID}</span>
            {copied ? (
              <Check className="w-3 h-3 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
            ) : (
              <Copy className="w-3 h-3 text-[#5A6B62] dark:text-[#9EB0A6]" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Step-by-step UPI Instructions */}
        <div className="sm:col-span-7 space-y-2.5">
          <ol className="space-y-1.5 text-xs text-[#4A5951] dark:text-[#C5D2CB]">
            <li>
              <strong className="text-[#0E1A14] dark:text-white">1. Scan QR Code:</strong> Open GPay, PhonePe, Paytm, or BHIM and scan this QR.
            </li>
            <li>
              <strong className="text-[#0E1A14] dark:text-white">2. Complete Payment:</strong> Verify recipient <em>{ARENA_MERCHANT_NAME}</em> and pay{' '}
              <span className="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-white">
                {formatInr(amountInr)}
              </span>.
            </li>
            <li>
              <strong className="text-[#0E1A14] dark:text-white">3. Enter UTR / Ref ID:</strong> Paste your 12-digit UPI transaction reference below to confirm.
            </li>
          </ol>

          <div>
            <label
              htmlFor={`upi-utr-${purposeNote.slice(0, 12)}`}
              className="block text-[11px] font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1"
            >
              UPI Transaction ID / UTR Reference *
            </label>
            <input
              id={`upi-utr-${purposeNote.slice(0, 12)}`}
              type="text"
              required
              minLength={6}
              maxLength={40}
              value={paymentRef}
              onChange={(e) => onPaymentRefChange(e.target.value)}
              placeholder="e.g. 434912345678 or UPI-REF"
              className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-mono text-[#0E1A14] dark:text-[#F1F5F3]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E6E3] dark:border-[#243B2F]">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] cursor-pointer"
          >
            Back to Details
          </button>
        ) : (
          <span className="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]" aria-hidden="true" />
            <span>Instant UPI QR Confirmation</span>
          </span>
        )}

        <button
          type={insideForm ? 'submit' : 'button'}
          disabled={submitting}
          onClick={!insideForm ? onConfirmPayment : undefined}
          className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{submitting ? 'Confirming...' : submitLabel}</span>
        </button>
      </div>
    </div>
  );
};
