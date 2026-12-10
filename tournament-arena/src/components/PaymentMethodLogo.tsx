import { useState } from 'react';
import { APP_CONFIG } from '../config/appConfig';
import type { PaymentMethod } from '../types';

interface PaymentMethodLogoProps {
  method: PaymentMethod;
}

/**
 * Renders an optional custom image from APP_CONFIG.paymentLogos[method] when provided,
 * falling back cleanly to recognizable brand-styled vector SVG emblems + Bangla typography
 * for bKash, Nagad, and Rocket.
 */
export function PaymentMethodLogo({ method }: PaymentMethodLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const customUrl = APP_CONFIG.paymentLogos[method];
  const label = APP_CONFIG.paymentMethods[method].label;

  if (customUrl && !imgFailed) {
    return (
      <div className="h-12 w-full flex items-center justify-center">
        <img
          src={customUrl}
          alt={`${label} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="max-h-11 max-w-[84px] object-contain"
        />
      </div>
    );
  }

  if (method === 'bkash') {
    return (
      <div className="h-12 flex flex-col items-center justify-center gap-0.5 select-none">
        <div className="flex items-center gap-1">
          {/* Signature magenta-pink (#E2136E) folded geometric emblem */}
          <svg
            viewBox="0 0 36 30"
            fill="none"
            className="w-7 h-6 shrink-0"
            aria-hidden="true"
          >
            <path d="M5 4L18 14L11 19L5 4Z" fill="#E2136E" />
            <path d="M18 14L31 7L22 18L18 14Z" fill="#B50D57" />
            <path d="M11 19L18 14L23 26L11 19Z" fill="#F02E84" />
            <path d="M22 18L31 7L34 11L22 18Z" fill="#9E0B4B" />
            <path d="M4 22L11 19L9 26L4 22Z" fill="#C91061" />
          </svg>
          <span
            className="font-bangla text-[16px] font-extrabold leading-none tracking-tight"
            style={{ color: '#E2136E' }}
          >
            বিকাশ
          </span>
        </div>
      </div>
    );
  }

  if (method === 'nagad') {
    return (
      <div className="h-12 flex flex-col items-center justify-center gap-0.5 select-none">
        <div className="flex items-center gap-1">
          {/* Signature orange-red (#F7941D / #ED1C24) radiant circular emblem */}
          <svg
            viewBox="0 0 34 34"
            fill="none"
            className="w-7 h-7 shrink-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="nagadGrad"
                x1="4"
                y1="4"
                x2="30"
                y2="30"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#F7941D" />
                <stop offset="1" stopColor="#ED1C24" />
              </linearGradient>
            </defs>
            <circle cx="17" cy="17" r="14.5" fill="url(#nagadGrad)" />
            <path
              d="M17 7.5C20.5 11.2 22.8 14.5 22.8 18.2C22.8 21.5 20.2 24.2 17 24.2C13.8 24.2 11.2 21.5 11.2 18.2C11.2 15.8 12.6 13.7 14.4 11.8C14.1 14 15.1 15.3 16.2 15.7C15.8 13.1 16.4 10.2 17 7.5Z"
              fill="white"
            />
            <circle cx="17" cy="19.5" r="2.1" fill="#ED1C24" />
          </svg>
          <span
            className="font-bangla text-[16px] font-extrabold leading-none tracking-tight"
            style={{ color: '#ED1C24' }}
          >
            নগদ
          </span>
        </div>
      </div>
    );
  }

  // Rocket — signature purple (#8C3494) geometric emblem + রকেট
  return (
    <div className="h-12 flex flex-col items-center justify-center gap-0.5 select-none">
      <div className="flex items-center gap-1">
        <svg
          viewBox="0 0 34 34"
          fill="none"
          className="w-7 h-7 shrink-0"
          aria-hidden="true"
        >
          <rect
            x="2"
            y="2"
            width="30"
            height="30"
            rx="9"
            fill="#8C3494"
          />
          <path
            d="M23.5 10.5C19 10.7 15.3 12.5 12.6 15.8L9.5 16.5L11.7 18.8L15.2 22.3L17.5 24.5L18.2 21.4C21.5 18.7 23.3 15 23.5 10.5Z"
            fill="white"
          />
          <circle cx="18.2" cy="15.8" r="1.8" fill="#8C3494" />
          <path
            d="M9.8 24.2L12.6 21.4"
            stroke="#E9D5FF"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <span
          className="font-bangla text-[16px] font-extrabold leading-none tracking-tight"
          style={{ color: '#8C3494' }}
        >
          রকেট
        </span>
      </div>
    </div>
  );
}
