'use client';

// Re-export framer-motion with explicit 'use client' boundary.
// framer-motion 14's create-proxy.mjs and proxy.mjs lack 'use client',
// causing createMotionComponent() SSR errors with Next.js 16.
export {
  motion,
  AnimatePresence,
  useReducedMotion,
  useMotionValue,
  useTransform,
  useScroll,
  useSpring,
  useInView,
  useAnimation,
  useMotionTemplate,
  type MotionValue,
} from 'framer-motion';
