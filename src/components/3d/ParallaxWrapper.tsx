"use client";

import { useRef, useEffect, useState, ReactNode } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

/* ── Section parallax wrapper ────────────────────── */
interface ParallaxSectionProps {
  children: ReactNode;
  className?: string;
  speed?: number; // parallax speed multiplier (default 0.1)
  direction?: "up" | "down";
  perspective?: boolean;
}

export function ParallaxSection({
  children,
  className = "",
  speed = 0.1,
  direction = "up",
  perspective = false,
}: ParallaxSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    direction === "up" ? [60 * speed * 10, -60 * speed * 10] : [-60 * speed * 10, 60 * speed * 10]
  );

  const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], perspective ? [2, 0, -2] : [0, 0, 0]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <motion.div style={{ y, rotateX, transformStyle: perspective ? "preserve-3d" : undefined }}>
        {children}
      </motion.div>
    </div>
  );
}

/* ── 3D tilt on scroll for images ────────────────── */
interface TiltOnScrollProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

export function TiltOnScroll({ children, className = "", maxTilt = 8 }: TiltOnScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const rotateY = useTransform(scrollYProgress, [0, 1], [-maxTilt, maxTilt]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [maxTilt * 0.5, -maxTilt * 0.5]);

  return (
    <div ref={ref} className={className} style={{ perspective: "1000px" }}>
      <motion.div style={{ rotateY, rotateX, transformStyle: "preserve-3d" }}>
        {children}
      </motion.div>
    </div>
  );
}

/* ── 3D entrance animation for cards ─────────────── */
interface Entrance3DProps {
  children: ReactNode;
  className?: string;
  direction?: "left" | "right" | "bottom";
  delay?: number;
}

export function Entrance3D({
  children,
  className = "",
  direction = "left",
  delay = 0,
}: Entrance3DProps) {
  const variants = {
    left: {
      initial: { opacity: 0, rotateY: -45, x: -60 },
      animate: { opacity: 1, rotateY: 0, x: 0 },
    },
    right: {
      initial: { opacity: 0, rotateY: 45, x: 60 },
      animate: { opacity: 1, rotateY: 0, x: 0 },
    },
    bottom: {
      initial: { opacity: 0, rotateX: 30, y: 40 },
      animate: { opacity: 1, rotateX: 0, y: 0 },
    },
  };

  const variant = variants[direction];

  return (
    <motion.div
      initial={variant.initial}
      whileInView={variant.animate}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
      style={{ transformStyle: "preserve-3d" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ── 3D Flip animation for tabs ──────────────────── */
interface FlipContainerProps {
  children: ReactNode;
  flipKey: string;
  className?: string;
}

export function FlipContainer({ children, flipKey, className = "" }: FlipContainerProps) {
  return (
    <motion.div
      key={flipKey}
      initial={{ rotateX: -90, opacity: 0 }}
      animate={{ rotateX: 0, opacity: 1 }}
      exit={{ rotateX: 90, opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      style={{ transformStyle: "preserve-3d", perspective: "800px" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ── Gallery depth layering ──────────────────────── */
interface DepthLayerProps {
  children: ReactNode;
  className?: string;
  depth: number; // 1-5, higher = further back = slower parallax
}

export function DepthLayer({ children, className = "", depth = 1 }: DepthLayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const factor = depth * 0.05;
  const y = useTransform(scrollYProgress, [0, 1], [30 * factor * 10, -30 * factor * 10]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1 - factor, 1, 1 + factor]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <motion.div style={{ y, scale, transformStyle: "preserve-3d" }}>
        {children}
      </motion.div>
    </div>
  );
}

/* ── Floating 3D image card for hero ─────────────── */
interface FloatingImageCardProps {
  src: string;
  alt: string;
  className?: string;
}

export function FloatingImageCard({ src, alt, className = "" }: FloatingImageCardProps) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    setMousePos({ x, y });
  };

  return (
    <div
      className={`relative ${className}`}
      style={{ perspective: "1200px" }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setMousePos({ x: 0, y: 0 });
      }}
    >
      <motion.div
        animate={{
          rotateY: mousePos.x * 12,
          rotateX: -mousePos.y * 12,
          scale: isHovered ? 1.02 : 1,
        }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden border-2 border-[#C9A84C]/50 lantern-warm-soft"
      >
        <motion.img
          src={src}
          alt={alt}
          className="w-full h-full object-cover"
          style={{
            transform: "translateZ(20px)",
          }}
        />
        {/* Shine overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isHovered
              ? `radial-gradient(circle at ${(mousePos.x + 1) * 50}% ${(1 - mousePos.y) * 50}%, rgba(255,255,255,0.15) 0%, transparent 60%)`
              : "none",
          }}
        />
      </motion.div>
    </div>
  );
}

/* ── Perspective section entrance ────────────────── */
interface PerspectiveEntranceProps {
  children: ReactNode;
  className?: string;
}

export function PerspectiveEntrance({ children, className = "" }: PerspectiveEntranceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1, rootMargin: "-50px" }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{ perspective: "1500px" }}
    >
      <motion.div
        initial={{ rotateX: 5, opacity: 0.5, y: 20 }}
        animate={isVisible ? { rotateX: 0, opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.7, ease: "easeOut" }}
        style={{ transformStyle: "preserve-3d" }}
      >
        {children}
      </motion.div>
    </div>
  );
}
