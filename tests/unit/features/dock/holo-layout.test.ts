import { describe, expect, it } from 'vitest';
import { computeHoloLayout, getHoloAngles } from "@/features/dock/holo/holoLayout";

describe('computeHoloLayout & getHoloAngles', () => {
  it('deve retornar os ângulos exatos para 4 itens: [-62, -21, 21, 62]', () => {
    expect(getHoloAngles(4)).toEqual([-62, -21, 21, 62]);
  });

  it('deve manter simetria horizontal em desktop para 4 itens', () => {
    const W = 1000;
    const H = 500;
    const t0 = computeHoloLayout(0, 4, W, H, false);
    const t3 = computeHoloLayout(3, 4, W, H, false);

    expect(t0.x).toBeCloseTo(-t3.x, 3);
    expect(t0.y).toBeCloseTo(t3.y, 3);
    expect(t0.ry).toBeCloseTo(-t3.ry, 3);
    expect(t0.rz).toBeCloseTo(-t3.rz, 3);

    const t1 = computeHoloLayout(1, 4, W, H, false);
    const t2 = computeHoloLayout(2, 4, W, H, false);
    expect(t1.x).toBeCloseTo(-t2.x, 3);
    expect(t1.y).toBeCloseTo(t2.y, 3);

    expect(t1.y).toBeLessThan(t0.y);
  });

  it('deve calcular corretamente a grade 2x2 no layout estreito', () => {
    const W = 500;
    const H = 400;
    const items = [0, 1, 2, 3].map((i) => computeHoloLayout(i, 4, W, H, true));

    expect(items[0].x).toBeLessThan(0);
    expect(items[0].y).toBeLessThan(0);

    expect(items[1].x).toBeGreaterThan(0);
    expect(items[1].y).toBeLessThan(0);

    expect(items[2].x).toBeLessThan(0);
    expect(items[2].y).toBeGreaterThan(0);

    expect(items[3].x).toBeGreaterThan(0);
    expect(items[3].y).toBeGreaterThan(0);
  });
});

