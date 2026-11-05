import type { Transition, Variants } from 'framer-motion';

export const motionDuration = {
  micro: 0.15,
  standard: 0.22,
  large: 0.32,
  celebrate: 0.56,
} as const;

export const motionEase = {
  standard: [0.2, 0, 0, 1],
  emphasis: [0.16, 1, 0.3, 1],
} as const;

export const motionTransition = {
  micro: { duration: motionDuration.micro, ease: motionEase.standard },
  standard: { duration: motionDuration.standard, ease: motionEase.standard },
  large: { duration: motionDuration.large, ease: motionEase.emphasis },
  spring: { type: 'spring', stiffness: 260, damping: 22 },
} satisfies Record<string, Transition>;

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: motionTransition.standard },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: motionTransition.large },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: motionTransition.standard },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: { opacity: 1, x: 0, transition: motionTransition.large },
};

export const staggerContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05, delayChildren: 0.02 } },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: motionTransition.standard },
};

export const achievementPop: Variants = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: motionDuration.celebrate, ease: motionEase.emphasis },
  },
};
