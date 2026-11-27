'use client';

import { Text } from "@react-three/drei";

import { useProgress } from "@react-three/drei";
import gsap from "gsap";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import CloudContainer from "../models/Cloud";
import WindowModel from "../models/WindowModel";
import TextWindow from "./TextWindow";
import { useWedding } from "../wedding/WeddingContext";

const Hero = () => {
  const titleRef = useRef<THREE.Mesh>(null);
  const { progress } = useProgress();
  const { wedding } = useWedding();

  useEffect(() => {
    if (progress === 100 && titleRef.current) {
      gsap.fromTo(titleRef.current.position, {
        y: -10,
        duration: 1,
        // delay: 1.5,
      }, {
        y: 1.4,
        duration: 3
      });
    }
  }, [progress]);

  const fontProps = {
    font: wedding.fonts.display,
    fontSize: 0.9,
  };

  const subFontProps = {
    font: wedding.fonts.accent,
    fontSize: 0.6,
  };

  return (
    <>
      <Text position={[0, 2.7, -10]} {...fontProps} ref={titleRef}>{wedding.home.heroTitle}</Text>
      <Text position={[0, 2, -10]} {...subFontProps} ref={titleRef}>{wedding.home.heroSubtitle}</Text>
      <CloudContainer/>
      <group position={[0, -25, 5.69]}>
        <pointLight castShadow position={[1, 1, -2.5]} intensity={60} distance={10}/>
        <WindowModel receiveShadow/>
        <TextWindow/>
      </group>
    </>
  );
};

export default Hero;
