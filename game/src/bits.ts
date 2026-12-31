// 5.0: what an arrow of a set leaves behind: wood shavings, gold leaf, chalk dust, petals … Small things that fly for half a second.

import type { Leave } from './sets';
import { DX, DY } from './types';

export interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  t0: number;
  life: number;
  color: string;
  size: number;
  kind?: Leave;
}

/** Colours of their own; the others take the colour of their arrow. */
const OWN: Partial<Record<Leave, readonly string[]>> = {
  stitch: ['#F3DDB4', '#C9A76F'],
  chip: ['#E8BC7C', '#B9803F', '#F5D7A6'],
  flake: ['#FFE38A', '#E6AE35', '#FFF6CF'],
  dust: ['#F4F7FA', '#C9D3DC'],
  spark: ['#FFF3C4', '#FFB347', '#FFFFFF'],
  star: ['#FFFFFF', '#FFE7A6', '#BFD8FF'],
};

export function leaveBits(into: Bit[], kind: Leave, x: number, y: number, dir: number, color: string, cs: number, now: number, n: number, most: number): void {
  const base = Math.atan2(DY[dir], DX[dir]);
  const own = OWN[kind];
  const big = Math.max(5, cs * 0.2);
  for (let i = 0; i < n && into.length < most; i++) {
    const ang = base + (Math.random() - 0.5) * 2.4;
    const sp = (kind === 'spark' || kind === 'streak' ? 150 : kind === 'dust' ? 40 : 70) + Math.random() * 110;
    into.push({
      x: x + (Math.random() - 0.5) * cs * 0.4,
      y: y + (Math.random() - 0.5) * cs * 0.4,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - (kind === 'dust' ? 15 : 45),
      rot: kind === 'spark' || kind === 'streak' ? ang : Math.random() * 6.3,
      vr: kind === 'spark' || kind === 'streak' ? 0 : (Math.random() - 0.5) * 10,
      t0: now + Math.random() * 50,
      life: (kind === 'dust' || kind === 'petal' ? 620 : 420) + Math.random() * 260,
      color: own ? own[i % own.length] : color,
      size: big * (0.7 + Math.random() * 0.7),
      kind,
    });
  }
}

/** Draws one at the origin of `g` (moved and turned already); `u`: its life from 0 to 1. */
export function drawBit(g: CanvasRenderingContext2D, kind: Leave, s: number, color: string, u: number): void {
  g.fillStyle = g.strokeStyle = color;
  g.lineCap = 'round';
  g.beginPath();
  switch (kind) {
    case 'stitch':
      g.lineWidth = s * 0.3;
      g.moveTo(-s * 0.6, 0);
      g.lineTo(s * 0.6, 0);
      g.stroke();
      return;
    case 'thread':
      g.lineWidth = Math.max(1.2, s * 0.17);
      g.moveTo(-s, 0);
      g.bezierCurveTo(-s * 0.3, -s * 0.8, s * 0.3, s * 0.8, s, 0);
      g.stroke();
      return;
    case 'chip': // a curled shaving
      g.lineWidth = s * 0.34;
      g.arc(0, 0, s * 0.55, 0, 3.6);
      g.stroke();
      return;
    case 'flake':
      g.moveTo(0, -s * 0.8);
      g.lineTo(s * 0.45, -s * 0.1);
      g.lineTo(s * 0.2, s * 0.7);
      g.lineTo(-s * 0.5, s * 0.2);
      g.fill();
      return;
    case 'petal':
      g.ellipse(0, 0, s * 0.72, s * 0.4, 0, 0, 6.3);
      g.fill();
      return;
    case 'dust':
      g.globalAlpha *= 0.55;
      g.arc(0, 0, s * (0.25 + 0.7 * u), 0, 6.3);
      g.fill();
      return;
    case 'blot':
      g.arc(0, 0, s * 0.42, 0, 6.3);
      g.arc(s * 0.55, s * 0.25, s * 0.2, 0, 6.3);
      g.arc(-s * 0.3, -s * 0.55, s * 0.14, 0, 6.3);
      g.fill();
      return;
    case 'spark':
    case 'streak':
      g.lineWidth = Math.max(1.4, s * (kind === 'streak' ? 0.3 : 0.18));
      g.moveTo(-s * (kind === 'streak' ? 1.8 : 1.1) * (1 - u), 0);
      g.lineTo(s * 0.3, 0);
      g.stroke();
      return;
    case 'star': {
      const r = s * 0.85;
      g.moveTo(0, -r);
      for (let i = 1; i <= 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const d = i % 2 ? r * 0.28 : r;
        g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      }
      g.fill();
    }
  }
}
