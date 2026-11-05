import type { ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { fadeIn, fadeUp, scaleIn, slideInRight, staggerContainer, staggerItem, achievementPop } from '@/lib/motion/variants';

type MotionPreset = 'fadeIn' | 'fadeUp' | 'scaleIn' | 'slideInRight' | 'achievement';

const presets = {
  fadeIn,
  fadeUp,
  scaleIn,
  slideInRight,
  achievement: achievementPop,
} as const;

interface MotionRevealProps extends Omit<HTMLMotionProps<'div'>, 'variants' | 'initial' | 'animate'> {
  preset?: MotionPreset;
  children: ReactNode;
}

export function MotionReveal({ preset = 'fadeUp', children, ...rest }: MotionRevealProps) {
  return (
    <motion.div initial="hidden" animate="visible" variants={presets[preset]} {...rest}>
      {children}
    </motion.div>
  );
}

export function StaggerGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div initial="hidden" animate="visible" variants={staggerContainer} className={className}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={staggerItem} className={className}>
      {children}
    </motion.div>
  );
}
