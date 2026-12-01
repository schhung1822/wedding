'use client';

import { useGSAP } from "@gsap/react";
import { PerformanceMonitor, Preload, ScrollControls, useProgress, useScroll } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import gsap from "gsap";
import { Suspense, useEffect, useRef, useState } from "react";
import { isMobile } from "react-device-detect";

import { useThemeColor } from "../wedding/WeddingContext";

import Preloader from "./Preloader";
import ProgressLoader from "./ProgressLoader";
import { ScrollHint } from "./ScrollHint";
import ThemeSwitcher from "./ThemeSwitcher";
// import {Perf} from "r3f-perf"

/** Báo cho CanvasLoader biết khung cuộn do ScrollControls tạo ra. */
const ScrollEventSource = ({ onReady }: { onReady: (el: HTMLDivElement) => void }) => {
  const { el } = useScroll();
  useEffect(() => onReady(el), [el, onReady]);
  return null;
};

const CanvasLoader = (props: { children: React.ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Khung cuộn phải là eventSource của Canvas: từ @react-three/fiber 9.8, mỗi lần render Canvas gắn lại
  // sự kiện vào eventSource (mặc định là khung bao canvas), làm ScrollControls ngừng nhận sự kiện cuộn
  const [scrollElement, setScrollElement] = useState<HTMLDivElement>();
  const backgroundColor = useThemeColor();
  const { progress } = useProgress();
  // Max render resolution. Phones start at 1.5x (high-DPR screens otherwise render 4x the pixels);
  // PerformanceMonitor raises it when the device keeps up and lowers it when FPS drops.
  const [maxDpr, setMaxDpr] = useState(isMobile ? 1.5 : 2);
  const [canvasStyle, setCanvasStyle] = useState<React.CSSProperties>({
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0,
    overflow: "hidden",
  });

  // Function to create gradient based on the theme color
  const createGradient = (color: string) => {
    // Create a gradient that transitions from the theme color to a darker/lighter variant
    return `linear-gradient(180deg, ${adjustColorBrightness(color, 20)} 0%, ${adjustColorBrightness(color, 0)} 50%, ${adjustColorBrightness(color, -30)} 100%)`;
  };

  // Helper function to adjust color brightness
  const adjustColorBrightness = (hex: string, percent: number) => {
    const num = parseInt(hex.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  };

  useEffect(() => {
    if (!isMobile) {
      const borderStyle = {
        inset: '1rem',
        width: 'calc(100% - 2rem)',
        height: 'calc(100% - 2rem)',
      };
      setCanvasStyle({ ...canvasStyle, ...borderStyle })
    }
  }, [isMobile]);

  useGSAP(() => {
    if (progress === 100) {
      gsap.to('.base-canvas', { opacity: 1, duration: 3, delay: 1 });
    }
  }, [progress]);

  useGSAP(() => {
    const gradient = createGradient(backgroundColor);
    
    gsap.to(ref.current, {
      background: gradient,
      duration: 1,
    });
    
  }, [backgroundColor]);

  

  return (
    <div className="h-[100dvh] wrapper relative">
      <div className="h-[100dvh] relative" ref={ref}>
        <Canvas className="base-canvas"
          shadows
          // Có eventSource thì Canvas tự đặt pointer-events: none, phải bật lại để cuộn được
          style={{ ...canvasStyle, pointerEvents: "auto" }}
          eventSource={scrollElement}
          ref={canvasRef}
          dpr={[1, maxDpr]}>
          {/* <Perf/> */}
          <PerformanceMonitor
            onIncline={() => setMaxDpr(2)}
            onDecline={() => setMaxDpr(1)}
            flipflops={3}
            onFallback={() => setMaxDpr(1)}
          />
          <Suspense fallback={null}>
            <ambientLight intensity={0.5} />

            <ScrollControls pages={4} damping={0.4} maxSpeed={1} distance={1} style={{ zIndex: 1 }}>
              {props.children}
              <Preloader />
              <ScrollEventSource onReady={setScrollElement} />
            </ScrollControls>

            <Preload all />
          </Suspense>
        </Canvas>
        <ProgressLoader progress={progress} />
      </div>
      <ThemeSwitcher />
      <ScrollHint />
    </div>
  );
};

export default CanvasLoader;