/** The crane cut to its own outline: the logo's artboard has empty margins, which leave it short of an edge. */

import React from 'react';

import { Logo } from '@/components/logo';

const BOUNDS = { x: 1290, y: 2170, width: 9606, height: 7637 };

export function ShareCrane({ height, color }: { height: number; color: string }) {
  return (
    <Logo
      width={(height * BOUNDS.width) / BOUNDS.height}
      height={height}
      viewBox={`${BOUNDS.x} ${BOUNDS.y} ${BOUNDS.width} ${BOUNDS.height}`}
      color={color}
    />
  );
}
