'use client';

import { useEffect } from "react";
import AudioPlayer from "../audio/AudioPlayer";
import CanvasLoader from "../common/CanvasLoader";
import ScrollWrapper from "../common/ScrollWrapper";
import Experience from "../experience";
import Hero from "../hero";
import { useNavigationStore, useScrollStore, useThemeStore } from "@stores";
import type { WeddingConfig } from "@/weddings/types";
import { WeddingProvider } from "./WeddingContext";

/** 3D home page of one wedding (served at / for the default wedding and at /<slug> for the others). */
const WeddingHome = ({ wedding, basePath }: { wedding: WeddingConfig; basePath: string }) => {
  const targetSection = useNavigationStore((state) => state.targetSection);
  const setTargetSection = useNavigationStore((state) => state.setTargetSection);
  const setTargetScrollProgress = useScrollStore((state) => state.setTargetScrollProgress);

  // Each wedding starts on the first color of its own palette
  useEffect(() => {
    useThemeStore.getState().resetColor();
  }, [wedding.slug]);

  // Coming back from /groom or /bride: scroll straight to the photos section
  useEffect(() => {
    if (targetSection === 'experience') {
      // Wait for the Canvas and ScrollControls to initialise
      const timer = setTimeout(() => {
        setTargetScrollProgress(0.85);
        setTargetSection(null);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [targetSection, setTargetSection, setTargetScrollProgress]);

  return (
    <WeddingProvider wedding={wedding} basePath={basePath}>
      <CanvasLoader>
        <ScrollWrapper>
          <Hero />
          <Experience />
        </ScrollWrapper>
      </CanvasLoader>
      <AudioPlayer />
    </WeddingProvider>
  );
};

export default WeddingHome;
