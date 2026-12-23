"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/context/StoreProvider";

const ROTATE_INTERVAL_MS = 3500;

export function AnnouncementBar() {
  const { storeSettings } = useStore();
  const slides =
    storeSettings.announcements.length > 0
      ? storeSettings.announcements
      : [
          "FREE SHIPPING ON ORDERS ABOVE ₹1,999",
          "GET EXTRA 5% OFF ON ORDERS ABOVE ₹2,499",
        ];
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, ROTATE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[activeIndex % slides.length] ?? slides[0];

  return (
    <div
      role="region"
      aria-label="Promotional announcements"
      className="w-full bg-[var(--iterate-charcoal)] text-[var(--iterate-sand)] min-h-[25px] sm:h-[25px] px-3 py-1 sm:py-0 flex items-center justify-center overflow-hidden border-b border-[rgb(232_210_181/0.12)]"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={currentSlide}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.28, ease: "easeInOut" }}
          className="text-[11px] font-semibold uppercase tracking-[0.16em] sm:tracking-[0.2em] leading-none text-center whitespace-nowrap"
        >
          {currentSlide}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
