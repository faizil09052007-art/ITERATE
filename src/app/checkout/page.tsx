"use client";

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  MapPin,
  PhoneCall,
  ShieldCheck,
  X,
} from "lucide-react";
import { PincodeAvailabilityChecker } from "@/components/product/PincodeAvailabilityChecker";
import { useStore } from "@/context/StoreProvider";
import {
  formatINR,
  getDisplayOriginalPrice,
  PRODUCT_DISCOUNT_LABEL,
} from "@/lib/format";
import {
  generateOrderSummaryImage,
  preloadOrderImageAssets,
  type GeneratedOrderImage,
} from "@/lib/order-image";
import {
  formatDeliveryLocationSummary,
  isSixDigitIndianPincodeFormat,
  PINCODE_MESSAGES,
} from "@/lib/pincode";
import { calculateGuestOrderPricing } from "@/lib/pricing";
import {
  buildWhatsAppOrderUrl,
  createOrderReference,
  formatDeliveryAddress,
  formatOrderDate,
  isValidIndianPinCode,
  normalizeIndianPhone,
  type CheckoutCustomerDetails,
} from "@/lib/whatsapp";

type FieldErrors = Partial<Record<keyof CheckoutCustomerDetails, string>>;

interface WhatsAppHandoffState {
  orderRef: string;
  orderDate: string;
  url: string;
  message: string;
  customer: CheckoutCustomerDetails;
  totalAmount: number;
  image: GeneratedOrderImage | null;
  imageError: string | null;
}

const INITIAL_FORM: CheckoutCustomerDetails = {
  fullName: "",
  country: "India",
  streetAddress: "",
  apartmentOrLandmark: "",
  city: "",
  state: "",
  pinCode: "",
  phone: "",
};

const ENGLISH_VERIFICATION_MESSAGE =
  "Thank you for choosing THE ITERATE! Our team will contact you shortly to verify your order details through a confirmation call. Kindly wait for our call before we proceed with your order. Thank you for your patience and support!";

function validateCustomerDetails(form: CheckoutCustomerDetails): FieldErrors {
  const errors: FieldErrors = {};

  if (form.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name (at least 2 characters).";
  }

  if (!form.country.trim()) {
    errors.country = "Country is required (default: India).";
  }

  if (form.streetAddress.trim().length < 5) {
    errors.streetAddress = "Please enter your complete street address.";
  }

  if (form.city.trim().length < 2) {
    errors.city = "Please enter your town or city.";
  }

  if (form.state.trim().length < 2) {
    errors.state = "Please enter your state.";
  }

  if (!isValidIndianPinCode(form.pinCode)) {
    errors.pinCode =
      "Enter a valid 6-digit Indian PIN code (cannot start with 0).";
  }

  if (!normalizeIndianPhone(form.phone)) {
    errors.phone =
      "Enter a valid 10-digit Indian mobile number (starting with 6–9, optional +91).";
  }

  return errors;
}

function VerificationMessageCard() {
  return (
    <section
      aria-label="Order verification notice"
      className="border border-[var(--iterate-border)] bg-[var(--iterate-surface-alt)] p-6 sm:p-8 space-y-4"
    >
      <div className="flex items-start gap-3 border-b border-[var(--iterate-border)] pb-3.5">
        <PhoneCall className="w-4 h-4 text-[var(--iterate-burgundy)] mt-0.5 shrink-0" />
        <div>
          <p className="it-eyebrow">Order Verification Notice</p>
          <h3 className="it-heading text-xl sm:text-2xl mt-1">
            Confirmation Call Before Processing
          </h3>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-[var(--iterate-ink)] leading-relaxed bg-[var(--iterate-surface)] border border-[var(--iterate-border)] p-4 sm:p-5">
        {ENGLISH_VERIFICATION_MESSAGE}
      </p>
    </section>
  );
}

export default function CheckoutPage() {
  const pageIsHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const {
    cart,
    cartCount,
    isHydrated,
    clearCart,
    notify,
    verifiedPincode,
    setVerifiedPincode,
    clearVerifiedPincode,
    storeSettings,
  } = useStore();
  const ready = pageIsHydrated && isHydrated;

  const [form, setForm] = useState<CheckoutCustomerDetails>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formErrorBanner, setFormErrorBanner] = useState("");
  const [checkingCheckoutPin, setCheckingCheckoutPin] = useState(false);
  const [checkoutPinMessage, setCheckoutPinMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingCustomer, setPendingCustomer] =
    useState<CheckoutCustomerDetails | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [handoff, setHandoff] = useState<WhatsAppHandoffState | null>(null);
  const confirmingRef = useRef(false);
  const prefilledPinRef = useRef(false);

  const pricing = useMemo(
    () =>
      calculateGuestOrderPricing(cart, {
        ...verifiedPincode,
        freeShippingThresholdINR: storeSettings.freeShippingThresholdINR,
        standardShippingINR: storeSettings.standardShippingINR,
        districtShippingRates: storeSettings.districtShippingRates,
        orderDiscountThresholdINR: storeSettings.orderDiscountThresholdINR,
        orderDiscountPercent: storeSettings.orderDiscountPercent,
        discountActive: storeSettings.discountActive,
      }),
    [cart, verifiedPincode, storeSettings]
  );

  // Pre-fill verified Tamil Nadu PIN code and state once hydrated
  useEffect(() => {
    if (!ready || !verifiedPincode || prefilledPinRef.current) return;
    prefilledPinRef.current = true;
    setForm((prev) => ({
      ...prev,
      pinCode: prev.pinCode || verifiedPincode.pincode,
      state: prev.state || "Tamil Nadu",
    }));
    setCheckoutPinMessage({
      tone: "success",
      text: formatDeliveryLocationSummary(verifiedPincode.locality),
    });
  }, [ready, verifiedPincode]);

  useEffect(() => {
    const objectUrl = handoff?.image?.objectUrl;
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [handoff?.image?.objectUrl]);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !confirmingRef.current) {
        setConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen]);

  const isCheckoutPinVerified = Boolean(
    verifiedPincode &&
      form.pinCode.trim() === verifiedPincode.pincode &&
      verifiedPincode.state === "TAMIL NADU" &&
      verifiedPincode.verificationToken
  );

  const updateField = <K extends keyof CheckoutCustomerDetails>(
    field: K,
    value: CheckoutCustomerDetails[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "pinCode") {
      const nextPin = String(value).trim();
      if (verifiedPincode && nextPin === verifiedPincode.pincode) {
        setCheckoutPinMessage({
          tone: "success",
          text: formatDeliveryLocationSummary(verifiedPincode.locality),
        });
      } else {
        setCheckoutPinMessage({
          tone: "error",
          text: "PIN code changed — click Check Availability to verify Tamil Nadu delivery.",
        });
      }
    }
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (formErrorBanner) {
      setFormErrorBanner("");
    }
  };

  const handleVerifyCheckoutPincode = async () => {
    if (checkingCheckoutPin) return;
    const cleaned = form.pinCode.trim();
    if (!isSixDigitIndianPincodeFormat(cleaned)) {
      setCheckoutPinMessage({
        tone: "error",
        text: PINCODE_MESSAGES.invalid,
      });
      setFieldErrors((prev) => ({ ...prev, pinCode: PINCODE_MESSAGES.invalid }));
      return;
    }

    setCheckingCheckoutPin(true);
    try {
      const response = await fetch("/api/shipping/pincode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode: cleaned }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.ok) {
        setCheckoutPinMessage({
          tone: "error",
          text: json?.error || PINCODE_MESSAGES.serviceUnavailable,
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
        setCheckoutPinMessage({
          tone: "success",
          text: formatDeliveryLocationSummary(primaryLocality),
        });
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.pinCode;
          return next;
        });
      } else {
        setCheckoutPinMessage({
          tone: "error",
          text: PINCODE_MESSAGES.unavailable,
        });
        setFieldErrors((prev) => ({
          ...prev,
          pinCode: PINCODE_MESSAGES.unavailable,
        }));
      }
    } catch {
      setCheckoutPinMessage({
        tone: "error",
        text: PINCODE_MESSAGES.serviceUnavailable,
      });
    } finally {
      setCheckingCheckoutPin(false);
    }
  };

  const handleOpenConfirmPopup = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || confirmingRef.current) return;

    const errors = validateCustomerDetails(form);
    if (!errors.pinCode && !isCheckoutPinVerified) {
      errors.pinCode =
        checkoutPinMessage?.tone === "error"
          ? checkoutPinMessage.text
          : PINCODE_MESSAGES.checkRequired;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormErrorBanner(
        "Please fix the highlighted delivery details before placing your order."
      );
      return;
    }

    const sanitizedCustomer: CheckoutCustomerDetails = {
      fullName: form.fullName.trim(),
      country: form.country.trim() || "India",
      streetAddress: form.streetAddress.trim(),
      apartmentOrLandmark: form.apartmentOrLandmark?.trim() || "",
      city: form.city.trim(),
      state: form.state.trim(),
      pinCode: form.pinCode.trim(),
      phone: normalizeIndianPhone(form.phone) ?? form.phone.trim(),
    };

    // Warm image cache while customer reviews the popup so PNG generation is instant
    preloadOrderImageAssets(cart.map((item) => item.image));
    setPendingCustomer(sanitizedCustomer);
    setConfirmOpen(true);
  };

  const handleGoBackFromConfirm = () => {
    if (confirmingRef.current) return;
    setConfirmOpen(false);
  };

  const handleConfirmOrder = async () => {
    if (
      !pendingCustomer ||
      !verifiedPincode ||
      cart.length === 0 ||
      confirmingRef.current
    ) {
      return;
    }

    confirmingRef.current = true;
    setIsConfirming(true);

    // Backend revalidation of Tamil Nadu PIN code, locality, shipping, token, and item stock
    let serverPricing = pricing;
    let serverLocality: string | null = verifiedPincode.locality;

    try {
      const validateRes = await fetch("/api/orders/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: pendingCustomer,
          verifiedPincode: verifiedPincode.pincode,
          selectedLocality: verifiedPincode.locality,
          verificationToken: verifiedPincode.verificationToken,
          commitOrder: true,
          items: cart.map((item) => ({
            productId: item.productId,
            colorId: item.colorId,
            size: item.size,
            quantity: item.quantity,
          })),
        }),
      });
      const validateJson = await validateRes.json().catch(() => null);
      if (!validateRes.ok || !validateJson?.ok) {
        const serverError =
          validateJson?.error || PINCODE_MESSAGES.unavailable;
        setConfirmOpen(false);
        setFormErrorBanner(serverError);
        setFieldErrors((prev) => ({ ...prev, pinCode: serverError }));
        notify(serverError, "error");
        confirmingRef.current = false;
        setIsConfirming(false);
        return;
      }
      if (validateJson.data?.pricing) {
        serverPricing = validateJson.data.pricing;
      }
      if (validateJson.data?.locality) {
        serverLocality = validateJson.data.locality;
      }
    } catch {
      const netErr = PINCODE_MESSAGES.serviceUnavailable;
      setConfirmOpen(false);
      setFormErrorBanner(netErr);
      notify(netErr, "error");
      confirmingRef.current = false;
      setIsConfirming(false);
      return;
    }

    const now = new Date();
    const orderRef = createOrderReference(now);
    const orderDate = formatOrderDate(now);

    const { url, message } = buildWhatsAppOrderUrl({
      orderRef,
      orderDate,
      locality: serverLocality,
      customer: pendingCustomer,
      items: cart,
      pricing: serverPricing,
    });

    let generatedImage: GeneratedOrderImage | null = null;
    let imageError: string | null = null;

    try {
      generatedImage = await generateOrderSummaryImage({
        orderRef,
        orderDate,
        locality: serverLocality,
        customer: pendingCustomer,
        items: cart,
        pricing: serverPricing,
      });
    } catch (err) {
      imageError =
        err instanceof Error
          ? err.message
          : "Could not generate the order summary PNG image.";
    }

    const openedWindow = window.open(url, "_blank", "noopener,noreferrer");

    setConfirmOpen(false);
    setHandoff({
      orderRef,
      orderDate,
      url,
      message,
      customer: pendingCustomer,
      totalAmount: serverPricing.finalTotal,
      image: generatedImage,
      imageError,
    });

    confirmingRef.current = false;
    setIsConfirming(false);

    if (openedWindow) {
      notify(
        "WhatsApp opened — download and attach your order summary image, then press Send.",
        "success"
      );
    }
  };

  const handleConfirmSentAndClearCart = () => {
    clearCart(true);
    clearVerifiedPincode();
    setHandoff(null);
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setFormErrorBanner("");
    setPendingCustomer(null);
    setCheckoutPinMessage(null);
    setConfirmOpen(false);
    prefilledPinRef.current = false;
    notify("Shopping bag and checkout cleared.", "success");
  };

  return (
    <div className="it-container pt-5 sm:pt-12 pb-12 sm:pb-24">
      <div className="border-b border-[var(--iterate-border)] pb-4 sm:pb-6 mb-5 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1">
            <p className="it-eyebrow">
              Checkout · WhatsApp Order Confirmation
            </p>
            <span className="text-[var(--iterate-border-strong)]" aria-hidden="true">
              /
            </span>
            <p
              aria-hidden="true"
              className="text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--iterate-ink-subtle)]"
            >
              Bag →{" "}
              <span className="text-[var(--iterate-ink)] font-semibold">
                {handoff ? "Confirm on WhatsApp" : "Delivery"}
              </span>{" "}
              {!handoff && "→ Confirm on WhatsApp"}
            </p>
          </div>
          <h1 className="it-heading text-3xl sm:text-5xl lg:text-6xl mt-1.5 sm:mt-2">
            Complete Your Order
          </h1>
        </div>
        <Link href="/cart" className="it-link self-start sm:self-auto">
          ← Back to Shopping Bag
        </Link>
      </div>

      {!ready ? (
        <div className="h-72 it-skeleton" />
      ) : cart.length === 0 ? (
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="border border-[var(--iterate-border)] bg-[var(--iterate-surface)] p-8 sm:p-12 text-center space-y-4">
            <h2 className="it-heading text-3xl sm:text-4xl">
              {handoff ? "Order Handed Off to WhatsApp" : "Your Cart is Empty"}
            </h2>
            <p className="text-sm text-[var(--iterate-ink-muted)] leading-relaxed max-w-md mx-auto">
              {handoff
                ? `Your shopping bag has been cleared for Order ${handoff.orderRef}. Complete sending your order summary image inside WhatsApp (+91 7339550013) if you haven't already.`
                : "Add garments to your cart before proceeding to checkout."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {handoff?.image && (
                <a
                  href={handoff.image.dataUrl}
                  download={handoff.image.filename}
                  className="btn btn-outline"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Order Image</span>
                </a>
              )}
              {handoff && (
                <a
                  href={handoff.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-dark"
                >
                  <span>Open WhatsApp Chat</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <Link href="/shop" className="btn btn-primary">
                Continue Shopping
              </Link>
            </div>
          </div>

          {handoff && <VerificationMessageCard />}
        </div>
      ) : !verifiedPincode && !handoff ? (
          <div className="max-w-lg mx-auto border border-[var(--iterate-border)] bg-[var(--iterate-surface)] p-8 sm:p-10 text-center space-y-5">
            <div className="w-12 h-12 mx-auto border border-[var(--iterate-border-strong)] bg-[var(--iterate-bg)] flex items-center justify-center text-[var(--iterate-burgundy)]">
              <MapPin className="w-5 h-5" />
            </div>
            <h2 className="it-heading text-3xl sm:text-4xl">
              Tamil Nadu PIN Verification Required
            </h2>
            <p className="text-sm text-[var(--iterate-ink-muted)] leading-relaxed">
              Sorry! Delivery is currently available only in Tamil Nadu. Please
              verify your 6-digit Tamil Nadu delivery PIN code before proceeding
              to checkout.
            </p>
            <div className="text-left">
              <PincodeAvailabilityChecker inputId="checkout-gate-pincode" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link href="/shop" className="btn btn-outline">
                Continue Shopping
              </Link>
            </div>
          </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-start">
          {/* LEFT: Delivery Details Form OR Compact WhatsApp Handoff Panel */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-6">
            {handoff ? (
              <div className="space-y-6">
                <section
                  aria-label="WhatsApp order handoff"
                  className="border border-[var(--iterate-border)] bg-[var(--iterate-surface)] p-6 sm:p-8 space-y-5"
                >
                  <div className="space-y-2 border-b border-[var(--iterate-border)] pb-4">
                    <p className="it-eyebrow">
                      Order Ref {handoff.orderRef} · WhatsApp (+91 7339550013)
                    </p>
                    <h2 className="it-heading text-3xl sm:text-4xl">
                      Complete Your Order on WhatsApp
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] leading-relaxed">
                      Download your order image below, click{" "}
                      <strong className="text-[var(--iterate-ink)]">Open WhatsApp Chat</strong>, attach the downloaded
                      image, and press Send to{" "}
                      <span className="font-mono font-semibold text-[var(--iterate-ink)]">
                        +91 7339550013
                      </span>
                      .
                    </p>
                  </div>

                  {handoff.imageError && (
                    <div role="alert" className="it-notice it-notice-error">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>
                        {handoff.imageError} You can still send your order
                        details directly via <strong>Open WhatsApp Chat</strong>{" "}
                        below.
                      </p>
                    </div>
                  )}

                  {/* Compact Horizontal Bordered Bar (Download Order Image) + 2 Action Buttons */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 border border-[var(--iterate-border-strong)] bg-[var(--iterate-bg)] px-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-[var(--iterate-ink)] truncate">
                          {handoff.customer.fullName} · {handoff.orderRef}
                        </p>
                        <p className="text-[11px] font-mono text-[var(--iterate-ink-muted)] truncate tabular-price">
                          Total: {formatINR(handoff.totalAmount)} ·{" "}
                          {handoff.image?.filename ?? "Order summary ready"}
                        </p>
                      </div>

                      {handoff.image && (
                        <a
                          href={handoff.image.dataUrl}
                          download={handoff.image.filename}
                          className="btn btn-outline btn-sm shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download Order Image</span>
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <a
                        href={handoff.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-lg w-full"
                      >
                        <span>Open WhatsApp Chat</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      <button
                        type="button"
                        onClick={handleConfirmSentAndClearCart}
                        className="btn btn-dark btn-lg w-full"
                      >
                        <Check className="w-4 h-4" />
                        <span>Clear Bag</span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* English-Only Polite Verification Message */}
                <VerificationMessageCard />
              </div>
            ) : (
              <form
                id="guest-checkout-form"
                onSubmit={handleOpenConfirmPopup}
                noValidate
                className="checkout-compact space-y-4 sm:space-y-6"
              >
                {/* Customer Details & Delivery Address */}
                <section className="border border-[var(--iterate-border)] bg-[var(--iterate-surface)] p-3.5 sm:p-8 space-y-3 sm:space-y-5">
                  <div className="border-b border-[var(--iterate-border)] pb-2.5 sm:pb-4">
                    <h2 className="it-heading text-xl sm:text-3xl">
                      Customer &amp; Delivery Details
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] mt-0.5 sm:mt-1 leading-snug">
                      Enter your delivery details in India. Your order summary
                      will be prepared for WhatsApp confirmation.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* 1. Full Name */}
                    <div className="space-y-1 sm:space-y-1.5">
                      <label htmlFor="checkout-full-name" className="it-label mb-0">
                        Full Name{" "}
                        <span className="text-[var(--iterate-burgundy)]">*</span>
                      </label>
                      <input
                        id="checkout-full-name"
                        name="fullName"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="e.g., Arjun Mehta"
                        value={form.fullName}
                        onChange={(e) => updateField("fullName", e.target.value)}
                        aria-invalid={Boolean(fieldErrors.fullName)}
                        className="it-input text-base sm:text-sm"
                      />
                      {fieldErrors.fullName && (
                        <p className="text-[11px] text-[var(--iterate-burgundy)] flex items-start gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{fieldErrors.fullName}</span>
                        </p>
                      )}
                    </div>

                    {/* 2. Country (default India) */}
                    <div className="space-y-1 sm:space-y-1.5">
                      <label htmlFor="checkout-country" className="it-label mb-0">
                        Country{" "}
                        <span className="text-[var(--iterate-burgundy)]">*</span>
                      </label>
                      <input
                        id="checkout-country"
                        name="country"
                        type="text"
                        required
                        autoComplete="country-name"
                        value={form.country}
                        onChange={(e) => updateField("country", e.target.value)}
                        aria-invalid={Boolean(fieldErrors.country)}
                        className="it-input text-base sm:text-sm"
                      />
                      {fieldErrors.country && (
                        <p className="text-[11px] text-[var(--iterate-burgundy)] flex items-start gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{fieldErrors.country}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* 3. Street Address */}
                  <div className="space-y-1 sm:space-y-1.5">
                    <label
                      htmlFor="checkout-street-address"
                      className="it-label mb-0"
                    >
                      Street Address{" "}
                      <span className="text-[var(--iterate-burgundy)]">*</span>
                    </label>
                    <input
                      id="checkout-street-address"
                      name="streetAddress"
                      type="text"
                      required
                      autoComplete="street-address"
                      placeholder="House / Flat No., Street, Locality"
                      value={form.streetAddress}
                      onChange={(e) =>
                        updateField("streetAddress", e.target.value)
                      }
                      aria-invalid={Boolean(fieldErrors.streetAddress)}
                      className="it-input text-base sm:text-sm"
                    />
                    {fieldErrors.streetAddress && (
                      <p className="text-[11px] text-[var(--iterate-burgundy)] flex items-start gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{fieldErrors.streetAddress}</span>
                      </p>
                    )}
                  </div>

                  {/* 4. Apartment / Building / Landmark (Optional) */}
                  <div className="space-y-1 sm:space-y-1.5">
                    <label htmlFor="checkout-apartment" className="it-label mb-0">
                      Apartment / Building / Landmark{" "}
                      <span className="text-[var(--iterate-ink-subtle)] font-normal lowercase tracking-normal">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="checkout-apartment"
                      name="apartmentOrLandmark"
                      type="text"
                      autoComplete="address-line2"
                      placeholder="Floor, building, or landmark"
                      value={form.apartmentOrLandmark ?? ""}
                      onChange={(e) =>
                        updateField("apartmentOrLandmark", e.target.value)
                      }
                      className="it-input text-base sm:text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* 5. Town / City */}
                    <div className="space-y-1 sm:space-y-1.5">
                      <label htmlFor="checkout-city" className="it-label mb-0">
                        Town / City{" "}
                        <span className="text-[var(--iterate-burgundy)]">*</span>
                      </label>
                      <input
                        id="checkout-city"
                        name="city"
                        type="text"
                        required
                        autoComplete="address-level2"
                        placeholder="e.g., Chennai"
                        value={form.city}
                        onChange={(e) => updateField("city", e.target.value)}
                        aria-invalid={Boolean(fieldErrors.city)}
                        className="it-input text-base sm:text-sm"
                      />
                      {fieldErrors.city && (
                        <p className="text-[11px] text-[var(--iterate-burgundy)] flex items-start gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{fieldErrors.city}</span>
                        </p>
                      )}
                    </div>

                    {/* 6. State */}
                    <div className="space-y-1 sm:space-y-1.5">
                      <label htmlFor="checkout-state" className="it-label mb-0">
                        State{" "}
                        <span className="text-[var(--iterate-burgundy)]">*</span>
                      </label>
                      <input
                        id="checkout-state"
                        name="state"
                        type="text"
                        required
                        autoComplete="address-level1"
                        placeholder="e.g., Tamil Nadu"
                        value={form.state}
                        onChange={(e) => updateField("state", e.target.value)}
                        aria-invalid={Boolean(fieldErrors.state)}
                        className="it-input text-base sm:text-sm"
                      />
                      {fieldErrors.state && (
                        <p className="text-[11px] text-[var(--iterate-burgundy)] flex items-start gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{fieldErrors.state}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* 7. PIN Code (Tamil Nadu Only) */}
                    <div className="space-y-1 sm:space-y-1.5">
                      <label htmlFor="checkout-pincode" className="it-label mb-0">
                        PIN Code (Tamil Nadu Only){" "}
                        <span className="text-[var(--iterate-burgundy)]">*</span>
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="checkout-pincode"
                          name="pinCode"
                          type="text"
                          required
                          maxLength={6}
                          inputMode="numeric"
                          autoComplete="postal-code"
                          placeholder="e.g., 600001"
                          value={form.pinCode}
                          onChange={(e) => updateField("pinCode", e.target.value)}
                          aria-invalid={Boolean(fieldErrors.pinCode)}
                          className="it-input flex-1 min-w-0 font-mono text-base sm:text-sm"
                        />
                        <button
                          type="button"
                          disabled={checkingCheckoutPin}
                          onClick={() => void handleVerifyCheckoutPincode()}
                          className="btn btn-outline w-full sm:w-auto px-4 whitespace-nowrap shrink-0"
                        >
                          {checkingCheckoutPin ? "Checking..." : "Check Availability"}
                        </button>
                      </div>
                      {fieldErrors.pinCode ? (
                        <p className="text-[11px] text-[var(--iterate-burgundy)] flex items-start gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{fieldErrors.pinCode}</span>
                        </p>
                      ) : (
                        checkoutPinMessage && (
                          <div className="space-y-1.5">
                            <p
                              className={`text-[11px] flex items-start gap-1 ${
                                checkoutPinMessage.tone === "success"
                                  ? "text-[var(--iterate-ink)]"
                                  : "text-[var(--iterate-burgundy)]"
                              }`}
                            >
                              {checkoutPinMessage.tone === "success" ? (
                                <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              )}
                              <span>
                                {checkoutPinMessage.tone === "success" &&
                                verifiedPincode
                                  ? formatDeliveryLocationSummary(
                                      verifiedPincode.locality
                                    )
                                  : checkoutPinMessage.text}
                              </span>
                            </p>
                            {isCheckoutPinVerified &&
                              verifiedPincode &&
                              verifiedPincode.localities.length > 1 && (
                                <div className="flex items-center gap-2">
                                  <label
                                    htmlFor="checkout-locality"
                                    className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--iterate-ink-muted)] whitespace-nowrap"
                                  >
                                    Locality:
                                  </label>
                                  <select
                                    id="checkout-locality"
                                    aria-label="Select delivery locality"
                                    value={verifiedPincode.locality}
                                    onChange={(e) => {
                                      const nextLoc = e.target.value;
                                      setVerifiedPincode({
                                        ...verifiedPincode,
                                        locality: nextLoc,
                                      });
                                      setCheckoutPinMessage({
                                        tone: "success",
                                        text: formatDeliveryLocationSummary(
                                          nextLoc
                                        ),
                                      });
                                    }}
                                    className="it-input flex-1 min-h-9 h-9 px-2.5 text-xs"
                                  >
                                    {verifiedPincode.localities.map((loc) => (
                                      <option key={loc} value={loc}>
                                        {loc}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                          </div>
                        )
                      )}
                    </div>

                    {/* 8. Phone Number */}
                    <div className="space-y-1 sm:space-y-1.5">
                      <label htmlFor="checkout-phone" className="it-label mb-0">
                        Phone Number (India){" "}
                        <span className="text-[var(--iterate-burgundy)]">*</span>
                      </label>
                      <input
                        id="checkout-phone"
                        name="phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        placeholder="e.g. 9876543210"
                        value={form.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        className="it-input font-mono text-base sm:text-sm"
                      />
                      {fieldErrors.phone && (
                        <p className="text-[11px] text-[var(--iterate-burgundy)] flex items-start gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{fieldErrors.phone}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {/* WhatsApp Order Process Note */}
                <section className="border border-[var(--iterate-border)] bg-[var(--iterate-surface-alt)] p-5 sm:p-6 flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-[var(--iterate-burgundy)] mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <p className="it-eyebrow text-[var(--iterate-ink)]">
                      Direct WhatsApp Order Submission
                    </p>
                    <p className="text-xs text-[var(--iterate-ink-muted)] leading-relaxed">
                      Submit your order directly through WhatsApp (+91 7339550013).
                      Click <strong className="text-[var(--iterate-ink)]">Place Order</strong> to review your details
                      and generate your official order summary image.
                    </p>
                  </div>
                </section>
              </form>
            )}
          </div>

          {/* RIGHT: Order Summary */}
          <aside className="lg:col-span-4">
            <div className="bg-[var(--iterate-surface)] border border-[var(--iterate-border)] p-4 sm:p-8 space-y-3.5 sm:space-y-5 lg:sticky lg:top-28">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--iterate-border)] pb-3.5">
                <h2 className="it-eyebrow text-[var(--iterate-ink)]">
                  Order Summary ({cartCount})
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--iterate-burgundy)]">
                  {PRODUCT_DISCOUNT_LABEL}
                </span>
              </div>

              <ul className="divide-y divide-[var(--iterate-border)] max-h-80 overflow-y-auto">
                {cart.map((item) => {
                  const origUnit = getDisplayOriginalPrice(item.price);
                  return (
                    <li key={item.key} className="py-3 flex gap-3">
                      <div className="relative w-14 aspect-[3/4] shrink-0 bg-[var(--iterate-surface-alt)] border border-[var(--iterate-border)] overflow-hidden">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="56px"
                          className="object-cover object-top"
                        />
                      </div>
                      <div className="flex-1 min-w-0 text-xs">
                        <p className="font-semibold text-[var(--iterate-ink)] truncate">
                          {item.name}
                        </p>
                        <p className="text-[var(--iterate-ink-muted)] mt-0.5">
                          {item.colorName} · Size {item.size}
                        </p>
                        <p className="text-[var(--iterate-ink-muted)] mt-0.5 tabular-price flex items-baseline gap-1.5 flex-wrap">
                          <span>
                            {formatINR(item.price)} × {item.quantity}
                          </span>
                          {origUnit > item.price && (
                            <span className="text-[10px] text-[var(--iterate-ink-subtle)] line-through">
                              {formatINR(origUnit)}
                            </span>
                          )}
                        </p>
                        <p className="font-semibold text-[var(--iterate-ink)] tabular-price mt-1">
                          {formatINR(item.price * item.quantity)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="bg-[var(--iterate-surface-alt)] border border-[var(--iterate-border)] p-3.5 space-y-1 text-[10px]">
                <p className="font-semibold uppercase tracking-[0.1em] text-[var(--iterate-burgundy)]">
                  FREE SHIPPING ON ORDERS ABOVE ₹1,999
                </p>
                <p className="font-semibold uppercase tracking-[0.1em] text-[var(--iterate-ink)]">
                  GET EXTRA 5% OFF ON ORDERS ABOVE ₹2,499
                </p>
              </div>

              <dl className="space-y-2.5 text-xs border-t border-[var(--iterate-border)] pt-4 tabular-price">
                <div className="flex justify-between items-baseline gap-3">
                  <dt className="text-[var(--iterate-ink-muted)]">
                    Original Value
                  </dt>
                  <dd className="shrink-0 text-right text-[var(--iterate-ink-subtle)] line-through">
                    {formatINR(pricing.originalSubtotal)}
                  </dd>
                </div>
                <div className="flex justify-between items-baseline gap-3">
                  <dt className="text-[var(--iterate-ink-muted)]">
                    Product Subtotal
                  </dt>
                  <dd className="shrink-0 text-right font-medium text-[var(--iterate-ink)]">
                    {formatINR(pricing.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between items-baseline gap-3">
                  <dt
                    className={
                      pricing.discount > 0
                        ? "text-[var(--iterate-burgundy)] font-medium"
                        : "text-[var(--iterate-ink-muted)]"
                    }
                  >
                    Automatic Discount (5% OFF)
                  </dt>
                  <dd
                    className={`shrink-0 text-right ${
                      pricing.discount > 0
                        ? "font-semibold text-[var(--iterate-burgundy)]"
                        : "text-[var(--iterate-ink-muted)]"
                    }`}
                  >
                    {pricing.discount > 0
                      ? `-${formatINR(pricing.discount)}`
                      : formatINR(0)}
                  </dd>
                </div>
                <div className="flex justify-between items-baseline gap-3">
                  <dt className="text-[var(--iterate-ink-muted)]">
                    Shipping Charge
                  </dt>
                  <dd className="shrink-0 text-right font-medium">
                    {pricing.isFreeShipping ? (
                      <span className="inline-flex items-center gap-1 text-[var(--iterate-ink)] font-semibold">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>FREE</span>
                      </span>
                    ) : (
                      formatINR(pricing.shippingCharge)
                    )}
                  </dd>
                </div>
                <div className="flex justify-between items-baseline gap-3 pt-3.5 border-t border-[var(--iterate-border-strong)] text-base font-semibold text-[var(--iterate-ink)]">
                  <dt>Final Payable Amount</dt>
                  <dd className="shrink-0 text-right">
                    {formatINR(pricing.finalTotal)}
                  </dd>
                </div>
              </dl>

              {formErrorBanner && (
                <div role="alert" className="it-notice it-notice-error">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formErrorBanner}</span>
                </div>
              )}

              {!handoff && (
                <button
                  type="submit"
                  form="guest-checkout-form"
                  disabled={isConfirming || !isCheckoutPinVerified}
                  className="btn btn-primary btn-lg w-full"
                >
                  Place Order
                </button>
              )}

              <p className="text-[11px] text-[var(--iterate-ink-subtle)] text-center leading-relaxed">
                You will review and confirm your order before sharing via
                WhatsApp.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Order Confirmation Modal Popup */}
      {confirmOpen && pendingCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-order-title"
        >
          <div
            onClick={handleGoBackFromConfirm}
            className="fixed inset-0 bg-[rgb(37_35_33_/_0.62)] backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-lg bg-[var(--iterate-bg)] border border-[var(--iterate-border-strong)] shadow-2xl p-6 sm:p-8 space-y-5 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--iterate-border)] pb-4">
              <div>
                <p className="it-eyebrow">Order Review</p>
                <h2
                  id="confirm-order-title"
                  className="it-heading text-2xl sm:text-3xl mt-1"
                >
                  Confirm Your Order
                </h2>
              </div>
              <button
                type="button"
                disabled={isConfirming}
                onClick={handleGoBackFromConfirm}
                aria-label="Close confirmation popup"
                className="it-icon-btn border border-[var(--iterate-border)] hover:border-[var(--iterate-charcoal)] disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[var(--iterate-ink-muted)] leading-relaxed">
              Please review your order details before continuing. Once
              confirmed, your order summary will be shared with our team through
              WhatsApp.
            </p>

            <div className="bg-[var(--iterate-surface)] border border-[var(--iterate-border)] p-4 sm:p-5 space-y-3 text-xs">
              <div className="space-y-1">
                <p className="it-eyebrow">Delivery To</p>
                <p className="font-semibold text-[var(--iterate-ink)]">
                  {pendingCustomer.fullName} · {pendingCustomer.phone}
                </p>
                <p className="text-[var(--iterate-ink-muted)] leading-relaxed">
                  {formatDeliveryAddress(pendingCustomer)}
                </p>
              </div>

              <div className="border-t border-[var(--iterate-border)] pt-3 space-y-1.5 tabular-price">
                <div className="flex justify-between text-[var(--iterate-ink-muted)]">
                  <span>
                    Product Subtotal ({cartCount}{" "}
                    {cartCount === 1 ? "item" : "items"})
                  </span>
                  <span>{formatINR(pricing.subtotal)}</span>
                </div>
                {pricing.discount > 0 && (
                  <div className="flex justify-between text-[var(--iterate-burgundy)] font-medium">
                    <span>Automatic Discount (5% OFF)</span>
                    <span>-{formatINR(pricing.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--iterate-ink-muted)]">
                  <span>Shipping Charge</span>
                  <span>
                    {pricing.isFreeShipping ? (
                      <span className="inline-flex items-center gap-1 text-[var(--iterate-ink)] font-semibold">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>FREE</span>
                      </span>
                    ) : (
                      formatINR(pricing.shippingCharge)
                    )}
                  </span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-[var(--iterate-border)] text-sm font-semibold text-[var(--iterate-ink)]">
                  <span>Final Payable Amount</span>
                  <span>{formatINR(pricing.finalTotal)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
              <button
                type="button"
                disabled={isConfirming}
                onClick={handleGoBackFromConfirm}
                className="btn btn-outline flex-1"
              >
                No, Go Back
              </button>
              <button
                type="button"
                disabled={isConfirming}
                onClick={handleConfirmOrder}
                className="btn btn-primary flex-1"
              >
                {isConfirming ? "Preparing Order..." : "Confirm Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
