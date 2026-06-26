"use client";

import { useRef, useState, useCallback } from "react";
import { motion } from "framer-motion";

interface MenuCard3DProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number; // tilt intensity (default 15 degrees)
}

export default function MenuCard3D({ children, className = "", intensity = 12 }: MenuCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState({ rotateX: 0, rotateY: 0 });
  const [shinePos, setShinePos] = useState({ x: 50, y: 50 });
  const [isHovered, setIsHovered] = useState(false);
  const [shadowShift, setShadowShift] = useState({ x: 0, y: 4 });

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateY = ((x - centerX) / centerX) * intensity;
      const rotateX = -((y - centerY) / centerY) * intensity;

      setTransform({ rotateX, rotateY });
      setShinePos({
        x: (x / rect.width) * 100,
        y: (y / rect.height) * 100,
      });
      setShadowShift({
        x: -rotateY * 0.3,
        y: rotateX * 0.3 + 4,
      });
    },
    [intensity]
  );

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
    setTransform({ rotateX: 0, rotateY: 0 });
    setShinePos({ x: 50, y: 50 });
    setShadowShift({ x: 0, y: 4 });
  }, []);

  return (
    <div style={{ perspective: "1000px" }}>
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        animate={{
          rotateX: transform.rotateX,
          rotateY: transform.rotateY,
          scale: isHovered ? 1.03 : 1,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        style={{
          transformStyle: "preserve-3d",
          willChange: "transform",
        }}
        className={`relative overflow-hidden rounded-xl ${className}`}
      >
        {/* Dynamic shadow */}
        <div
          className="absolute inset-0 rounded-xl pointer-events-none transition-all duration-200"
          style={{
            boxShadow: isHovered
              ? `${shadowShift.x}px ${shadowShift.y}px 20px rgba(44, 24, 16, 0.15), 0 4px 12px rgba(44, 24, 16, 0.08)`
              : "0 2px 8px rgba(44, 24, 16, 0.06)",
          }}
        />

        {/* Card content */}
        <div style={{ transform: "translateZ(0px)" }}>{children}</div>

        {/* Glossy shine overlay */}
        <div
          className="absolute inset-0 pointer-events-none rounded-xl transition-opacity duration-300"
          style={{
            opacity: isHovered ? 0.15 : 0,
            background: `radial-gradient(circle at ${shinePos.x}% ${shinePos.y}%, rgba(255,255,255,0.8) 0%, transparent 60%)`,
          }}
        />

        {/* Gold accent border glow on hover */}
        <div
          className="absolute inset-0 pointer-events-none rounded-xl transition-opacity duration-300"
          style={{
            opacity: isHovered ? 1 : 0,
            boxShadow: "inset 0 0 0 1px rgba(201, 168, 76, 0.25)",
          }}
        />
      </motion.div>
    </div>
  );
}
