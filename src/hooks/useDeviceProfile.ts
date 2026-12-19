import { useEffect, useState } from 'react';

export interface DeviceProfile {
  isMobile: boolean;
  isTouch: boolean;
  maxDpr: number;
}

function detectProfile(): DeviceProfile {
  if (typeof window === 'undefined') {
    return { isMobile: false, isTouch: false, maxDpr: 2 };
  }
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = window.innerWidth < 768;
  const isMobile = coarse || narrow;
  return {
    isMobile,
    isTouch: coarse || 'ontouchstart' in window,
    maxDpr: isMobile ? 1.75 : 2,
  };
}

export function useDeviceProfile(): DeviceProfile {
  const [profile, setProfile] = useState<DeviceProfile>(() => detectProfile());

  useEffect(() => {
    const update = () => setProfile(detectProfile());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return profile;
}
