'use client'

import { useEffect, useState } from 'react'
import WindowModel from '../models/WindowModel'

// List of models to preload.
// Memory and Wanderer were removed: they belong to the unused work/projects sections,
// so preloading them only downloaded and decoded ~2.3MB of 3D data that is never shown.
const MODELS = [WindowModel];

const Preloader = () => {
  const [visible, setVisible] = useState(true);

  // Hacky way to preload the models by setting them on to the scene and
  // removing them after a timeout as the base canvas is shown after a delay.
  useEffect(() => {
    setTimeout(() => {
      setVisible(false);
    }, 0);
  }, []);

  return (<>
    {MODELS.map((Component, index) => (
      <Component key={index} visible={visible}/>
    ))}
  </>)
}

export default Preloader;
