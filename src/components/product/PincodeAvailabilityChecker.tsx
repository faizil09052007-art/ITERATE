"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Check, MapPin } from "lucide-react";
import { useStore } from "@/context/StoreProvider";
import {
  formatDeliveryLocationSummary,
  isSixDigitIndianPincodeFormat,
  PINCODE_MESSAGES,
} from "@/lib/pincode";

export type PincodeCheckStatus =
  | "idle"
  | "checking"
  | "available"
  | "unavailable"
  | "invalid";

interface PincodeAvailabilityCheckerProps {
  inputId?: string;
  compact?: boolean;
  promptError?: string;
  onClearPromptError?: () => void;
  onStatusChange?: (status: PincodeCheckStatus) => void;
}

export function PincodeAvailabilityChecker({
  inputId = "delivery-pincode-input",
  compact = false,
  promptError = "",
  onClearPromptError,
  onStatusChange,
}: PincodeAvailabilityCheckerProps) {
  const { verifiedPincode, setVerifiedPincode, clearVerifiedPincode } =
    useStore();

  const [draftPincode, setDraftPincode] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    status: Exclude<PincodeCheckStatus, "idle" | "checking" | "available">;
    message: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);

  const pincode = draftPincode ?? verifiedPincode?.pincode ?? "";
  const matchesVerifiedPin = Boolean(
    verifiedPincode?.pincode &&
      pincode.trim() === verifiedPincode.pincode &&
      verifiedPincode.locality
  );

  const currentStatus: PincodeCheckStatus = checking
    ? "checking"
    : matchesVerifiedPin
    ? "available"
    : feedback
    ? feedback.status
    : "idle";

  useEffect(() => {
    onStatusChange?.(currentStatus);
  }, [currentStatus, onStatusChange]);

  const handleInputChange = (nextValue: string) => {
    setDraftPincode(nextValue);
    onClearPromptError?.();

    if (verifiedPincode && nextValue.trim() !== verifiedPincode.pincode) {
      clearVerifiedPincode();
    }
    if (feedback) {
      setFeedback(null);
    }
  };

  const handleLocalityChange = (nextLocality: string) => {
    if (!verifiedPincode) return;
    setVerifiedPincode({
      ...verifiedPincode,
      locality: nextLocality,
    });
  };

  const handleCheck = async () => {
    if (checking) return;
    onClearPromptError?.();

    const cleaned = pincode.trim();
    if (!isSixDigitIndianPincodeFormat(cleaned)) {
      clearVerifiedPincode();
      setFeedback({
        status: "invalid",
        message: PINCODE_MESSAGES.invalid,
      });
      return;
    }

    setChecking(true);
    try {
      const response = await fetch("/api/shipping/pincode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode: cleaned }),
      });
      const json = await response.json().catch(() => null);

      if (!response.ok || !json?.ok) {
        clearVerifiedPincode();
        setFeedback({
          status: "invalid",
          message: json?.error || PINCODE_MESSAGES.serviceUnavailable,
        });
        return;
      }

      if (json.data?.serviceable && json.data?.verificationToken) {
        const localities: string[] = Array.isArray(json.data.localities)
          ? json.data.localities
          : [];
        const primaryLocality =
          json.data.locality || localities[0] || "Tamil Nadu";
        setVerifiedPincode({
          pincode: json.data.pincode,
          state: "TAMIL NADU",
          district: json.data.district || "TAMIL NADU",
          locality: primaryLocality,
          localities,
          shippingCharge: Number(json.data.shippingCharge ?? 49),
          isFreeShipping: Boolean(json.data.isFreeShipping),
          verificationToken: json.data.verificationToken,
          verifiedAt: Date.now(),
        });
        setDraftPincode(null);
        setFeedback(null);
      } else {
        clearVerifiedPincode();
        setFeedback({
          status: "unavailable",
          message: PINCODE_MESSAGES.unavailable,
        });
      }
    } catch {
      clearVerifiedPincode();
      setFeedback({
        status: "invalid",
        message: PINCODE_MESSAGES.serviceUnavailable,
      });
    } finally {
      setChecking(false);
    }
  };

  const errorMessage =
    currentStatus !== "available"
      ? promptError || feedback?.message || null
      : null;

  const localities = verifiedPincode?.localities ?? [];

  return (
    <div
      className={`border border-[var(--iterate-border)] bg-[var(--iterate-surface)] ${
        compact ? "p-3.5 space-y-2.5" : "p-4 sm:p-5 space-y-3"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="it-label mb-0 inline-flex items-center gap-2 text-[var(--iterate-ink)]"
        >
          <MapPin className="w-3.5 h-3.5 text-[var(--iterate-burgundy)] shrink-0" />
          <span>Delivery PIN Code (Tamil Nadu Only)</span>
        </label>
      </div>

      <div
        className={
          compact
            ? "flex flex-col sm:flex-row sm:flex-wrap items-stretch gap-2"
            : "flex flex-col sm:flex-row items-stretch gap-2"
        }
      >
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={pincode}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleCheck();
            }
          }}
          placeholder="e.g. 638052"
          aria-label="Delivery PIN Code"
          className={`it-input text-base sm:text-sm font-mono ${
            compact ? "w-full sm:w-auto sm:min-w-[92px] sm:flex-1 min-h-11 sm:min-h-10" : "w-full min-w-0 sm:flex-1"
          }`}
        />
        <button
          type="button"
          disabled={checking}
          onClick={() => void handleCheck()}
          className={`btn btn-outline btn-sm whitespace-nowrap ${
            compact ? "w-full sm:w-auto sm:flex-[1_0_auto] px-3.5 min-h-11 sm:min-h-10" : "shrink-0 px-4 sm:min-h-12"
          }`}
        >
          {checking ? "Checking..." : "Check Availability"}
        </button>
      </div>

      {currentStatus === "available" && verifiedPincode && (
        <div className="space-y-2.5">
          <p
            role="status"
            className="text-xs leading-relaxed flex items-start gap-2 font-medium text-[var(--iterate-success)]"
          >
            <Check className="w-4 h-4 shrink-0 mt-0.5 text-[var(--iterate-charcoal)]" />
            <span>{formatDeliveryLocationSummary(verifiedPincode.locality)}</span>
          </p>

          {localities.length > 1 && (
            <div className="flex items-center gap-2 pt-0.5">
              <label
                htmlFor={`${inputId}-locality`}
                className="it-label mb-0 text-[10px] whitespace-nowrap"
              >
                Locality:
              </label>
              <select
                id={`${inputId}-locality`}
                aria-label="Select post office locality"
                value={verifiedPincode.locality}
                onChange={(e) => handleLocalityChange(e.target.value)}
                className="it-input text-base sm:text-xs min-h-9 py-1 px-2.5 flex-1 min-w-0"
              >
                {localities.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="it-notice it-notice-error font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </p>
      )}
    </div>
  );
}
