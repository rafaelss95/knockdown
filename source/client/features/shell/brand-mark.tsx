import type { ReactNode } from 'react';

export function BrandMark(): ReactNode {
  return (
    <span aria-hidden="true" className="brand-mark">
      <svg className="brand-hammer" viewBox="0 0 32 32">
        <path d="M25.2 22.1l1.7 0.7 0.7 1.7 0 1.7-0.7 1.7-1.7 0.7-22.8 0-1.7-0.7-0.7-1.7 0-1.7 0.7-1.7 1.7-0.7z" />
        <g className="brand-strike">
          <g className="brand-swing">
            <path d="M17.1 13.8l1.6-0.5 1.6 0.8 11.2 13.3 0.5 1.7-0.8 1.5-0.3 0.2-1.6 0.5-1.6-0.8-11.1-13.3-0.6-1.7 0.8-1.5z" />
            <path d="M16.3 1.3l2-0.6 2 1 3 3.6 0.7 2-1.1 2-11.5 9.7-2.1 0.7-1.9-1.1-3.1-3.5-0.6-2.1 1-2z" />
            <path d="M4.8 9.2l1.2-0.3 1.1 0.5 6.3 7.5 0.3 1.2-0.5 1.1 0.3-0.3-1.2 0.4-1.1-0.6-6.3-7.4-0.4-1.2 0.6-1.1z" />
            <path d="M14.2 1.4l1.2-0.4 1.1 0.6 6.2 7.4 0.4 1.2-0.6 1.1 0.3-0.2-1.1 0.4-1.2-0.6-6.2-7.5-0.4-1.2 0.6-1.1z" />
          </g>
        </g>
      </svg>
    </span>
  );
}
