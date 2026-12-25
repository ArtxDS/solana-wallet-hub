export interface HoloLayoutTarget {
  x: number;
  y: number;
  s: number;
  op: number;
  z: number;
  ry: number;
  rz: number;
}

export function getHoloAngles(count: number): number[] {
  switch (count) {
    case 2:
      return [-30, 30];
    case 3:
      return [-45, 0, 45];
    case 4:
      return [-62, -21, 21, 62];
    case 5:
      return [-68, -34, 0, 34, 68];
    case 6:
      return [-70, -42, -14, 14, 42, 70];
    default: {
      if (count <= 1) return [0];
      const step = 140 / (count - 1);
      return Array.from({ length: count }, (_, idx) => -70 + idx * step);
    }
  }
}

export function computeHoloLayout(
  i: number,
  count: number,
  W: number,
  H: number,
  narrow: boolean
): HoloLayoutTarget {
  if (!narrow) {
    const angles = getHoloAngles(count);
    const th = angles[i] ?? 0;
    const r = (th * Math.PI) / 180;
    const R = Math.min(W * 0.4, 440);

    return {
      x: R * Math.sin(r),
      y: -H * 0.33 * Math.cos(r) + H * 0.06 * Math.abs(r),
      s: 1,
      op: 1,
      z: 10,
      ry: -th * 0.45,
      rz: th * 0.12,
    };
  }

  const sx = i % 2 ? 1 : -1;
  const sy = i < 2 ? -1 : 1;

  return {
    x: sx * W * 0.27,
    y: sy < 0 ? -H * 0.37 : H * 0.33,
    s: 1,
    op: 1,
    z: 10,
    ry: -sx * 14,
    rz: sx * 3,
  };
}

