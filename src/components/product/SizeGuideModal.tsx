"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { GarmentMeasurementGuide } from "@/components/product/TshirtMeasurementGuide";
import { SIZE_GUIDE_DATA } from "@/data/editorial";
import type { ProductSize } from "@/types/product";

export type SizeGuideTab = "shirt" | "tshirt" | "pant";
export type SizeUnitMode = "both" | "in" | "cm";

const GUIDE_TABS: { id: SizeGuideTab; label: string }[] = [
  { id: "tshirt", label: "T-Shirt Guide" },
  { id: "shirt", label: "Shirt Guide" },
  { id: "pant", label: "Pant Guide" },
];

const UNIT_OPTIONS: { id: SizeUnitMode; label: string }[] = [
  { id: "in", label: "Inches" },
  { id: "cm", label: "CM" },
];

function inchesToCmString(inchSpec: string): string {
  const cleaned = inchSpec.replace(/"/g, "").trim();
  const rangeParts = cleaned.split(/[–-]/).map((s) => Number(s.trim()));
  if (rangeParts.length === 2 && rangeParts.every((n) => Number.isFinite(n))) {
    const low = Math.round(rangeParts[0] * 2.54);
    const high = Math.round(rangeParts[1] * 2.54);
    return `${low}–${high} cm`;
  }
  const single = Number(cleaned);
  if (Number.isFinite(single)) {
    const cm = Math.round(single * 2.54 * 10) / 10;
    return `${cm} cm`;
  }
  return cleaned;
}

function FormattedMeasurement({
  inches,
  unitMode,
}: {
  inches: string;
  unitMode: SizeUnitMode;
}) {
  const cm = inchesToCmString(inches);
  if (unitMode === "in") {
    return <span>{inches}</span>;
  }
  if (unitMode === "cm") {
    return <span>{cm}</span>;
  }
  return (
    <span className="inline-flex flex-col leading-tight whitespace-nowrap">
      <span className="font-medium text-[var(--iterate-ink)]">{inches}</span>
      <span className="text-[11px] sm:text-[10px] text-[var(--iterate-ink-muted)]">{cm}</span>
    </span>
  );
}

function TopGarmentSizeTable({
  caption,
  selectedSize,
  unitMode,
}: {
  caption: string;
  selectedSize?: ProductSize | string | null;
  unitMode: SizeUnitMode;
}) {
  const unitSuffix =
    unitMode === "cm" ? "(cm)" : unitMode === "in" ? "(in)" : "(in / cm)";

  return (
    <table className="w-full text-left border-collapse text-xs">
      <caption className="visually-hidden">{caption}</caption>
      <thead>
        <tr className="border-b border-[var(--iterate-border-strong)] bg-[var(--iterate-surface-alt)] text-[10px] text-[var(--iterate-ink-muted)]">
          <th scope="col" className="py-2 px-2.5 font-semibold uppercase tracking-wider">
            Size
          </th>
          <th scope="col" className="py-2 px-2.5 font-semibold uppercase tracking-wider">
            Chest {unitSuffix}
          </th>
          <th scope="col" className="py-2 px-2.5 font-semibold uppercase tracking-wider">
            Shoulder {unitSuffix}
          </th>
          <th scope="col" className="py-2 px-2.5 font-semibold uppercase tracking-wider">
            Length {unitSuffix}
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-[var(--iterate-border)] tabular-price">
        {SIZE_GUIDE_DATA.map((row) => {
          const isSelected = selectedSize === row.size;
          return (
            <tr
              key={row.size}
              data-selected={isSelected ? "true" : undefined}
              className={
                isSelected
                  ? "bg-[var(--iterate-burgundy-soft)] border-l-2 border-l-[var(--iterate-burgundy)]"
                  : "odd:bg-[var(--iterate-surface)] even:bg-[var(--iterate-bg)]"
              }
            >
              <th scope="row" className="py-1.5 px-2.5 font-semibold whitespace-nowrap">
                <span>{row.size}</span>
                {isSelected && (
                  <span className="ml-2 inline-block px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider bg-[var(--iterate-burgundy)] text-[var(--iterate-sand)]">
                    Selected
                  </span>
                )}
              </th>
              <td className="py-1.5 px-2.5">
                <FormattedMeasurement inches={row.chestIn} unitMode={unitMode} />
              </td>
              <td className="py-1.5 px-2.5">
                <FormattedMeasurement
                  inches={row.shoulderIn}
                  unitMode={unitMode}
                />
              </td>
              <td className="py-1.5 px-2.5">
                <FormattedMeasurement
                  inches={row.lengthTopIn}
                  unitMode={unitMode}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function SizeGuideModal({
  open,
  onClose,
  initialTab = "tshirt",
  selectedSize = null,
}: {
  open: boolean;
  onClose: () => void;
  initialTab?: SizeGuideTab;
  selectedSize?: ProductSize | string | null;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tabOverride, setTabOverride] = useState<SizeGuideTab | null>(null);
  const [unitMode, setUnitMode] = useState<SizeUnitMode>("in");
  const activeTab = tabOverride ?? initialTab;

  const handleClose = useCallback(() => {
    setTabOverride(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      handleClose();
    };

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        handleClose();
      }
    };

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [handleClose]);

  const unitSuffix =
    unitMode === "cm" ? "(cm)" : unitMode === "in" ? "(in)" : "(in / cm)";

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="catalog-size-guide-title"
      className="m-auto w-[min(94vw,820px)] max-h-[88dvh] bg-[var(--iterate-bg)] text-[var(--iterate-ink)] border border-[var(--iterate-border-strong)] p-3.5 sm:p-5 shadow-2xl overflow-y-auto"
    >
      <div className="flex items-start justify-between gap-3 pb-2.5 sm:pb-3 border-b border-[var(--iterate-border)]">
        <div>
          <p className="it-eyebrow text-[10px]">Garment Sizing</p>
          <h2
            id="catalog-size-guide-title"
            className="it-heading text-2xl sm:text-3xl mt-0.5"
          >
            Size Guide
          </h2>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close size guide"
          autoFocus
          className="it-icon-btn w-9 h-9 rounded-full border border-[var(--iterate-border-strong)] bg-[rgb(251_247_241/0.7)] backdrop-blur-md hover:border-[var(--iterate-charcoal)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 3 Category Tabs + Unit Toggle */}
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Garment size guide categories"
          className="grid grid-cols-3 gap-1.5 flex-1"
        >
          {GUIDE_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTabOverride(tab.id)}
                className="it-chip w-full min-h-8 sm:min-h-9 px-1.5 sm:px-2 text-[11px] font-semibold tracking-[0.08em] sm:tracking-[0.1em] uppercase whitespace-nowrap"
              >
                <span className="sm:hidden">{tab.label.replace(" Guide", "")}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Measurement unit"
          className="inline-flex rounded-full overflow-hidden border border-[var(--iterate-border-strong)] bg-[rgb(251_247_241/0.75)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] self-start sm:self-auto"
        >
          {UNIT_OPTIONS.map((u) => {
            const active = unitMode === u.id;
            return (
              <button
                key={u.id}
                type="button"
                aria-pressed={active}
                onClick={() => setUnitMode(u.id)}
                className={`px-3 py-1.5 min-h-8 rounded-full text-[10px] font-semibold tracking-[0.1em] uppercase transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--iterate-charcoal)] text-[var(--iterate-sand)]"
                    : "text-[var(--iterate-ink-muted)] hover:text-[var(--iterate-ink)]"
                }`}
              >
                {u.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Size Table */}
      <div className="mt-3 overflow-x-auto">
        {activeTab === "shirt" && (
          <TopGarmentSizeTable
            caption="Shirt size chart in inches and centimeters"
            selectedSize={selectedSize}
            unitMode={unitMode}
          />
        )}

        {activeTab === "tshirt" && (
          <TopGarmentSizeTable
            caption="T-Shirt size chart in inches and centimeters"
            selectedSize={selectedSize}
            unitMode={unitMode}
          />
        )}

        {activeTab === "pant" && (
          <table className="w-full text-left border-collapse text-xs">
            <caption className="visually-hidden">
              Pant size chart in inches and centimeters
            </caption>
            <thead>
              <tr className="border-b border-[var(--iterate-border-strong)] bg-[var(--iterate-surface-alt)] text-[10px] text-[var(--iterate-ink-muted)]">
                <th scope="col" className="py-2 px-2.5 font-semibold uppercase tracking-wider">
                  Size
                </th>
                <th scope="col" className="py-2 px-2.5 font-semibold uppercase tracking-wider">
                  Waist {unitSuffix}
                </th>
                <th scope="col" className="py-2 px-2.5 font-semibold uppercase tracking-wider">
                  Inseam {unitSuffix}
                </th>
                <th scope="col" className="py-2 px-2.5 font-semibold uppercase tracking-wider">
                  Hip / Fit Note
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--iterate-border)] tabular-price">
              {SIZE_GUIDE_DATA.map((row) => {
                const isSelected = selectedSize === row.size;
                return (
                  <tr
                    key={row.size}
                    data-selected={isSelected ? "true" : undefined}
                    className={
                      isSelected
                        ? "bg-[var(--iterate-burgundy-soft)] border-l-2 border-l-[var(--iterate-burgundy)]"
                        : "odd:bg-[var(--iterate-surface)] even:bg-[var(--iterate-bg)]"
                    }
                  >
                    <th scope="row" className="py-1.5 px-2.5 font-semibold whitespace-nowrap">
                      <span>{row.size}</span>
                      {isSelected && (
                        <span className="ml-2 inline-block px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider bg-[var(--iterate-burgundy)] text-[var(--iterate-sand)]">
                          Selected
                        </span>
                      )}
                    </th>
                    <td className="py-1.5 px-2.5">
                      <FormattedMeasurement
                        inches={row.waistIn}
                        unitMode={unitMode}
                      />
                    </td>
                    <td className="py-1.5 px-2.5">
                      <FormattedMeasurement
                        inches={row.inseamIn}
                        unitMode={unitMode}
                      />
                    </td>
                    <td className="py-1.5 px-2.5 text-[var(--iterate-ink-muted)]">
                      Tailored ease (side-tab / drawcord adjustable)
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Category-Specific Illustrated Measurement Guide */}
      <div className="mt-4 pt-3.5 border-t border-[var(--iterate-border)]">
        <GarmentMeasurementGuide category={activeTab} />
      </div>

      <p className="mt-3 text-[11px] text-[var(--iterate-ink-subtle)] leading-snug">
        Measurements are shown in both inches and centimetres across S–XXL. If
        you are between sizes or unsure, message us on WhatsApp (+91 7339550013)
        for quick fit advice.
      </p>
    </dialog>
  );
}
