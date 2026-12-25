type PullPoint = {
  px: number;
  py: number;
  x: number;
  y: number;
};

type PullRope = {
  points: PullPoint[];
};

type PullSample = {
  nx: number;
  ny: number;
  u: number;
  x: number;
  y: number;
};

export type LanyardPullConstraint = {
  active: boolean;
  offsetX: number;
  offsetY: number;
  pointerId: number;
  pointIndex: number;
  ropeIndex: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
};

type LanyardPullOptions = {
  canvas: HTMLCanvasElement;
  getRopes: () => readonly PullRope[];
  getSamples: () => readonly (readonly PullSample[])[];
  getWidth: () => number;
  height: number;
  isEnabled: () => boolean;
  maxY: number;
  target: HTMLElement;
};

type Hit = {
  distance: number;
  pointIndex: number;
  ropeIndex: number;
  samplePosition: number;
  x: number;
  y: number;
};

const HIT_RADIUS = 20;
const SPRING_STEP = 0.34;
const MAX_STEP = 26;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function findClosestHit(
  samplesByRope: readonly (readonly PullSample[])[],
  pointX: number,
  pointY: number,
): Hit | null {
  let closest: Hit | null = null;

  samplesByRope.forEach((samples, ropeIndex) => {
    for (let index = 0; index < samples.length - 1; index += 1) {
      const first = samples[index];
      const second = samples[index + 1];
      const dx = second.x - first.x;
      const dy = second.y - first.y;
      const lengthSquared = dx * dx + dy * dy;

      if (lengthSquared === 0) continue;

      const progress = clamp(
        ((pointX - first.x) * dx + (pointY - first.y) * dy) / lengthSquared,
        0,
        1,
      );
      const x = first.x + dx * progress;
      const y = first.y + dy * progress;
      const distance = Math.hypot(pointX - x, pointY - y);

      if (distance > HIT_RADIUS) continue;
      if (closest && distance >= closest.distance) continue;

      closest = {
        distance,
        pointIndex: 0,
        ropeIndex,
        samplePosition: index + progress,
        x,
        y,
      };
    }
  });

  return closest;
}

export function applyLanyardPull(
  rope: PullRope,
  constraint: LanyardPullConstraint | null,
  ropeIndex: number,
) {
  if (!constraint?.active || constraint.ropeIndex !== ropeIndex) return false;

  const point = rope.points[constraint.pointIndex];
  if (!point) return false;

  const dx = constraint.x - point.x;
  const dy = constraint.y - point.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.05) return false;

  const step = Math.min(distance * SPRING_STEP, MAX_STEP);
  const previousX = point.px;
  const previousY = point.py;
  point.x += (dx / distance) * step;
  point.y += (dy / distance) * step;
  point.px = point.x - (point.x - previousX) * 0.45;
  point.py = point.y - (point.y - previousY) * 0.45;
  return true;
}

export function createLanyardPullController(options: LanyardPullOptions) {
  const {
    canvas,
    getRopes,
    getSamples,
    getWidth,
    height,
    isEnabled,
    maxY,
    target,
  } = options;
  let constraint: LanyardPullConstraint | null = null;
  let hoverHit = false;

  const toLocalPoint = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    return {
      x: ((event.clientX - rect.left) / rect.width) * getWidth(),
      y: ((event.clientY - rect.top) / rect.height) * height,
    };
  };

  const updateCursor = (nextHoverHit: boolean) => {
    hoverHit = nextHoverHit;

    let cursor = "";
    if (constraint) {
      cursor = "grabbing";
    } else if (hoverHit) {
      cursor = "grab";
    }

    target.style.cursor = cursor;
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (
      !isEnabled() ||
      event.pointerType !== "mouse" ||
      event.button !== 0 ||
      constraint
    ) {
      return;
    }

    const local = toLocalPoint(event);
    if (!local) return;

    const hit = findClosestHit(getSamples(), local.x, local.y);
    if (!hit) return;

    const rope = getRopes()[hit.ropeIndex];
    if (!rope) return;

    const sampleCount = getSamples()[hit.ropeIndex]?.length ?? 0;
    if (sampleCount < 2) return;

    const progress = hit.samplePosition / (sampleCount - 1);
    const pointIndex = clamp(
      Math.round(progress * (rope.points.length - 1)),
      1,
      rope.points.length - 2,
    );
    const point = rope.points[pointIndex];
    if (!point) return;

    event.preventDefault();
    event.stopPropagation();
    constraint = {
      active: true,
      offsetX: point.x - local.x,
      offsetY: point.y - local.y,
      pointerId: event.pointerId,
      pointIndex,
      ropeIndex: hit.ropeIndex,
      startX: point.x,
      startY: point.y,
      x: point.x,
      y: point.y,
    };
    updateCursor(true);

    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      constraint = null;
      updateCursor(false);
    }
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (!isEnabled() || event.pointerType !== "mouse") return;

    const local = toLocalPoint(event);
    if (!local) return;

    if (constraint) {
      if (event.pointerId !== constraint.pointerId) return;
      constraint.x = clamp(
        local.x + constraint.offsetX,
        12,
        Math.max(getWidth() - 12, 12),
      );
      constraint.y = clamp(local.y + constraint.offsetY, 0, maxY);
      event.preventDefault();
      return;
    }

    updateCursor(
      Boolean(findClosestHit(getSamples(), local.x, local.y)),
    );
  };

  const releaseConstraint = (pointerId?: number) => {
    if (!constraint) return;
    if (pointerId !== undefined && constraint.pointerId !== pointerId) return;

    const activePointerId = constraint.pointerId;
    constraint = null;

    if (target.hasPointerCapture(activePointerId)) {
      target.releasePointerCapture(activePointerId);
    }

    updateCursor(hoverHit);
  };

  const handlePointerUp = (event: PointerEvent) => {
    if (event.pointerId !== constraint?.pointerId) return;
    releaseConstraint(event.pointerId);
  };

  const handlePointerCancel = (event: PointerEvent) => {
    releaseConstraint(event.pointerId);
  };

  const handleLostPointerCapture = () => {
    constraint = null;
    updateCursor(false);
  };

  const handlePointerLeave = () => {
    if (constraint) return;
    updateCursor(false);
  };

  target.addEventListener("pointerdown", handlePointerDown, { passive: false });
  target.addEventListener("pointermove", handlePointerMove, { passive: false });
  target.addEventListener("pointerup", handlePointerUp);
  target.addEventListener("pointercancel", handlePointerCancel);
  target.addEventListener("lostpointercapture", handleLostPointerCapture);
  target.addEventListener("pointerleave", handlePointerLeave);

  return {
    cancel() {
      releaseConstraint();
      updateCursor(false);
    },
    destroy() {
      releaseConstraint();
      target.style.cursor = "";
      target.removeEventListener("pointerdown", handlePointerDown);
      target.removeEventListener("pointermove", handlePointerMove);
      target.removeEventListener("pointerup", handlePointerUp);
      target.removeEventListener("pointercancel", handlePointerCancel);
      target.removeEventListener("lostpointercapture", handleLostPointerCapture);
      target.removeEventListener("pointerleave", handlePointerLeave);
    },
    getConstraint() {
      return constraint;
    },
  };
}
