import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface ZCoinIconProps {
  className?: string;
  size?: number;
}

/**
 * Custom dimensional 3D-inspired ZUSTUDY Z-Coin SVG brand mark.
 * Used consistently across Navigation, Wallet, Rewards Shop, League rewards, Referrals, and Admin Commerce.
 */
export const ZCoinIcon: React.FC<ZCoinIconProps> = ({
  className,
  size = 20,
}) => {
  const gradId = React.useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('inline-block shrink-0', className)}
    >
      <defs>
        <linearGradient
          id={`${gradId}-edge`}
          x1="4"
          y1="4"
          x2="32"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="35%" stopColor="#FBBF24" />
          <stop offset="72%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient
          id={`${gradId}-bevel`}
          x1="7"
          y1="6"
          x2="29"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <radialGradient
          id={`${gradId}-core`}
          cx="38%"
          cy="32%"
          r="68%"
        >
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="55%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#12143A" />
        </radialGradient>
        <linearGradient
          id={`${gradId}-z`}
          x1="12"
          y1="11"
          x2="24"
          y2="25"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Subtle bottom depth rim for 3D medallion weight */}
      <circle cx="18" cy="19.2" r="15.2" fill="#78350F" opacity="0.55" />

      {/* Outer metallic beveled gold coin body */}
      <circle
        cx="18"
        cy="17.6"
        r="15.2"
        fill={`url(#${gradId}-edge)`}
        stroke="#78350F"
        strokeWidth="1.2"
      />

      {/* Inner coined ridge */}
      <circle
        cx="18"
        cy="17.6"
        r="12.7"
        fill={`url(#${gradId}-bevel)`}
        stroke="#FEF3C7"
        strokeOpacity="0.65"
        strokeWidth="0.9"
      />

      {/* Recessed electric indigo core */}
      <circle
        cx="18"
        cy="17.6"
        r="10.8"
        fill={`url(#${gradId}-core)`}
        stroke="#FCD34D"
        strokeWidth="1.15"
      />

      {/* Specular crescent highlight */}
      <path
        d="M10.4 12.1C12.2 9.5 15.1 8.2 18.6 8.3"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="1.35"
        strokeLinecap="round"
      />

      {/* Crisp geometric Z monogram */}
      <path
        d="M13.1 12.6H22.9L13.6 22.6H23.1"
        stroke={`url(#${gradId}-z)`}
        strokeWidth="2.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
