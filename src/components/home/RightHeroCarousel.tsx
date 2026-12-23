"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useStore } from "@/context/StoreProvider";

const AUTO_SLIDE_MS = 3000;
const SWIPE_THRESHOLD_PX = 36;
const SLIDE_COUNT = 2;
const ITERATE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const slideVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction > 0 ? "3%" : "-3%",
    scale: 1.02,
  }),
  center: {
    opacity: 1,
    x: "0%",
    scale: 1,
    transition: { duration: 0.75, ease: ITERATE_EASE },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction > 0 ? "-2.5%" : "2.5%",
    scale: 0.99,
    transition: { duration: 0.65, ease: ITERATE_EASE },
  }),
};

export function RightHeroCarousel() {
  const { storeSettings } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const customBanner = storeSettings.banners[0] ?? null;

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const goToSlide = useCallback(
    (nextIndex: number, explicitDirection?: number) => {
      const normalized = (nextIndex + SLIDE_COUNT) % SLIDE_COUNT;
      if (normalized === activeIndex) return;
      setDirection(explicitDirection ?? (normalized > activeIndex ? 1 : -1));
      setActiveIndex(normalized);
    },
    [activeIndex],
  );

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % SLIDE_COUNT);
    }, AUTO_SLIDE_MS);

    return () => window.clearInterval(timer);
  }, [isPaused, activeIndex]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsPaused(true);
    const touch = e.touches[0];
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current !== null && touchStartY.current !== null) {
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartX.current;
      const deltaY = touch.clientY - touchStartY.current;

      if (
        Math.abs(deltaX) > SWIPE_THRESHOLD_PX &&
        Math.abs(deltaX) > Math.abs(deltaY)
      ) {
        if (deltaX < 0) {
          goToSlide(activeIndex + 1, 1);
        } else {
          goToSlide(activeIndex - 1, -1);
        }
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
    setIsPaused(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      setIsPaused(true);
      goToSlide(activeIndex + 1, 1);
    } else if (e.key === "ArrowLeft") {
      setIsPaused(true);
      goToSlide(activeIndex - 1, -1);
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="THE ITERATE Brand Identity Showcase"
      tabIndex={0}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      className="relative aspect-[16/10] w-full overflow-hidden border border-[var(--iterate-border-strong)] bg-[var(--iterate-surface-alt)] select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--iterate-burgundy)]"
    >
      <AnimatePresence initial={false} custom={direction} mode="sync">
        {activeIndex === 0 ? (
          <motion.div
            key="slide-brand-identity"
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            aria-roledescription="slide"
            aria-label="Slide 1 of 2: THE ITERATE Shopping Offers"
            className="absolute inset-0 w-full h-full bg-[#590907]"
          >
            <motion.div
              initial={{ scale: 1.04 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.4, ease: ITERATE_EASE }}
              className="absolute inset-0 w-full h-full"
            >
              <Image
                src={customBanner?.imageUrl || "/images/hero-offers-brand.jpg"}
                alt={
                  customBanner?.title ||
                  "THE ITERATE offers: Shop above ₹1,999+ for Free Shipping and Shop above ₹2,499+ for Extra 5% Off"
                }
                fill
                priority
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover object-center"
              />
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="slide-brand-signature"
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            aria-roledescription="slide"
            aria-label="Slide 2 of 2: THE ITERATE Brand Signature"
            className="absolute inset-0 w-full h-full bg-[#590907]"
          >
            {/* Sculptural burgundy fabric folds with THE ITERATE sand logo */}
            <motion.div
              initial={{ scale: 1.05 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.4, ease: ITERATE_EASE }}
              className="absolute inset-0 w-full h-full"
            >
              <Image
                src="/images/hero-signature-brand.jpg"
                alt="THE ITERATE brand signature on deep burgundy tailored fabric folds"
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover object-center"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Very minimal slide indicators */}
      <div
        role="tablist"
        aria-label="Hero showcase slides"
        className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2"
      >
        {["Shopping Offers", "Brand Signature"].map((label, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`View ${label}`}
              onClick={() => {
                setIsPaused(true);
                goToSlide(index);
              }}
              className="py-2.5 px-1.5 md:py-1.5 md:px-0.5 cursor-pointer"
            >
              <span
                className={`block h-[2px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? "w-7 sm:w-8 bg-[var(--iterate-sand)]"
                    : "w-3.5 sm:w-4 bg-[var(--iterate-sand)]/35 hover:bg-[var(--iterate-sand)]/65"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
