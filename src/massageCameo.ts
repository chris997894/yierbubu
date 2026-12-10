import { colors, ink, type Character } from './bearScene';
import { clamp, mix, oval, smoothStep } from './drawUtils';
import type { Rect } from './easterEggs';

export interface MassageCameoState {
  worker: Character;
  partner: Character;
  startedAt: number;
  durationMs: number;
  huggedAt?: number;
}

// 4-stage continuous choreography (total 8.4s):
// 0..1100ms   : workstation slides away, yellow pillow slides in, worker bear hops & flops onto pillow
// 900..1700ms : partner bear trots/bounces in from left and raises fists
// 1700..6800ms: cozy 60fps alternating massage + hearts + bubble (clickable to hug)
// 6800..8400ms: partner waves goodbye & hops away, worker springs back up, pillow slides out, workstation returns
export const massageDurationMs = 8_400;
const hopInStart = 120;
const hopInEnd = 1_050;
const partnerRunStart = 900;
const partnerRunEnd = 1_700;
const waveStart = 6_750;
const partnerExitStart = 7_200;
const partnerExitEnd = 7_850;
const hopOutStart = 7_550;
const hopOutEnd = 8_350;

function easeOutBack(t: number): number {
  const x = clamp(t, 0, 1);
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}

export function massageBaseTransition(state: MassageCameoState, now: number): {
  opacity: number;
  offsetY: number;
  scale: number;
} {
  const age = now - state.startedAt;
  if (age <= 0 || age >= state.durationMs) {
    return { opacity: 1, offsetY: 0, scale: 1 };
  }
  const hideT = smoothStep(age / 420);
  const returnStart = state.durationMs - 520;
  const returnT = age > returnStart ? smoothStep((age - returnStart) / 480) : 0;
  const hidden = hideT * (1 - returnT);
  return {
    opacity: clamp(1 - hidden * 1.15, 0, 1),
    offsetY: hidden * 64,
    scale: 1 - hidden * 0.08,
  };
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  bottomY: number,
  accent: string,
): void {
  ctx.save();
  ctx.font = '800 26px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 20;
  const width = Math.min(580, Math.max(140, Math.ceil(metrics.width) + padX * 2));
  const height = 52;
  const x = clamp(centerX - width / 2, 10, 590 - width);
  const y = clamp(bottomY - height, 8, 488 - height);

  ctx.fillStyle = 'rgba(72, 36, 28, 0.15)';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 4, width, height, 18);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 18);
  ctx.fill();
  ctx.stroke();

  const tx = clamp(centerX, x + 24, x + width - 24);
  ctx.beginPath();
  ctx.moveTo(tx - 8, y + height - 2);
  ctx.lineTo(tx, y + height + 11);
  ctx.lineTo(tx + 8, y + height - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(tx - 7, y + height - 4, 14, 4);

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + width / 2, y + height / 2 + 1, width - padX * 1.4);
  ctx.restore();
}

function drawMiniHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.bezierCurveTo(-10, -4, -10, -12, -4, -12);
  ctx.bezierCurveTo(-1, -12, 0, -9, 0, -7);
  ctx.bezierCurveTo(0, -9, 1, -12, 4, -12);
  ctx.bezierCurveTo(10, -12, 10, -4, 0, 4);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.34;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Iconic chubby pear-cheeked Yier/Bubu head contour matching bearScene.ts proportions!
 */
function buildChubbyHeadPath(rx: number, ry: number): Path2D {
  const p = new Path2D();
  p.moveTo(-rx * 0.56, ry * 0.86);
  // Left chubby lower cheek curving up to crown
  p.bezierCurveTo(-rx * 1.06, ry * 0.82, -rx * 1.12, ry * 0.24, -rx * 0.96, -ry * 0.22);
  p.bezierCurveTo(-rx * 0.86, -ry * 0.78, -rx * 0.44, -ry * 1.02, 0, -ry * 1.02);
  // Right crown curving down to chubby right cheek
  p.bezierCurveTo(rx * 0.44, -ry * 1.02, rx * 0.86, -ry * 0.78, rx * 0.96, -ry * 0.22);
  p.bezierCurveTo(rx * 1.12, ry * 0.24, rx * 1.06, ry * 0.82, rx * 0.56, ry * 0.86);
  // Soft rounded chin
  p.bezierCurveTo(rx * 0.28, ry * 0.92, -rx * 0.28, ry * 0.92, -rx * 0.56, ry * 0.86);
  p.closePath();
  return p;
}

const partnerHeadPath = buildChubbyHeadPath(66, 58);
const workerHeadPath = buildChubbyHeadPath(56, 48);

function drawSoftBlush(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
  grad.addColorStop(0, color);
  grad.addColorStop(0.72, color);
  grad.addColorStop(1, `${color}00`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, tilt: number, character: Character): void {
  if (character === '布布') {
    ctx.fillStyle = ink;
    oval(ctx, x, y, r, r * 1.04, tilt);
    ctx.fillStyle = colors.布布.fur;
    oval(ctx, x, y, r * 0.76, r * 0.80, tilt);
    ctx.fillStyle = ink;
    oval(ctx, x, y + 1.2, r * 0.50, r * 0.53, tilt);
  } else {
    ctx.fillStyle = ink;
    oval(ctx, x, y, r, r * 1.02, tilt);
    // Subtle soft ear sheen for Yier
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    oval(ctx, x - r * 0.22, y - r * 0.22, r * 0.3, r * 0.22, tilt);
  }
}

export interface MassageDrawResult {
  active: boolean;
  hitRect: Rect | null;
}

export function drawMassageScene(
  ctx: CanvasRenderingContext2D,
  state: MassageCameoState,
  now: number,
): MassageDrawResult {
  const age = now - state.startedAt;
  if (age >= state.durationMs) return { active: false, hitRect: null };

  const workerColors = colors[state.worker];
  const partnerColors = colors[state.partner];
  const isPartnerBubu = state.partner === '布布';
  const shirtFill = isPartnerBubu ? '#9ecbf5' : '#ffc4d6';
  const shirtShade = isPartnerBubu ? '#7eb2e6' : '#f29eb9';

  // --- Stage progress calculations ---
  const hopInT = clamp((age - hopInStart) / (hopInEnd - hopInStart), 0, 1);
  const hopOutT = clamp((age - hopOutStart) / (hopOutEnd - hopOutStart), 0, 1);
  const workerAlpha = smoothStep(age / 260) * (1 - smoothStep((age - (state.durationMs - 260)) / 260));

  const pillowIn = easeOutBack(clamp((age - 100) / 560, 0, 1));
  const pillowOut = smoothStep(clamp((age - 7_700) / 520, 0, 1));
  const pillowX = mix(240, 0, pillowIn) + mix(0, 240, pillowOut);
  const pillowAlpha = smoothStep(clamp((age - 80) / 260, 0, 1)) * (1 - pillowOut);

  const landBounceAge = age - (hopInEnd - 120);
  const landSquish = landBounceAge > 0 && landBounceAge < 380
    ? Math.sin((landBounceAge / 380) * Math.PI) * 0.14
    : 0;

  const hopInArcY = -Math.sin(hopInT * Math.PI) * 56;
  const hopOutArcY = -Math.sin(hopOutT * Math.PI) * 54;
  const workerPoseDx = mix(-18, 0, smoothStep(hopInT)) + mix(0, -18, smoothStep(hopOutT));
  const workerPoseDy = mix(-42, 0, smoothStep(hopInT)) + hopInArcY + mix(0, -40, smoothStep(hopOutT)) + hopOutArcY;
  const workerRot = mix(-0.34, 0, smoothStep(hopInT)) + mix(0, -0.32, smoothStep(hopOutT));
  const eyesClosedAmount = smoothStep((hopInT - 0.65) / 0.35) * (1 - smoothStep(hopOutT / 0.35));

  const partnerInRaw = clamp((age - partnerRunStart) / (partnerRunEnd - partnerRunStart), 0, 1);
  const partnerOutRaw = clamp((age - partnerExitStart) / (partnerExitEnd - partnerExitStart), 0, 1);
  const partnerPresent = age >= partnerRunStart && age <= partnerExitEnd;
  const partnerInSmooth = smoothStep(partnerInRaw);
  const partnerOutSmooth = smoothStep(partnerOutRaw);
  const partnerX = mix(-240, 0, partnerInSmooth) + mix(0, -240, partnerOutSmooth);
  const isRunningIn = partnerInRaw > 0 && partnerInRaw < 1;
  const isRunningOut = partnerOutRaw > 0 && partnerOutRaw < 1;
  const trotHop = isRunningIn
    ? -Math.abs(Math.sin(partnerInRaw * Math.PI * 3.5)) * 18
    : isRunningOut
      ? -Math.abs(Math.sin(partnerOutRaw * Math.PI * 3.0)) * 18
      : 0;
  const trotTilt = isRunningIn ? 0.08 : isRunningOut ? -0.1 : 0;
  const partnerAlpha = smoothStep(partnerInRaw / 0.25) * (1 - smoothStep((partnerOutRaw - 0.7) / 0.3));

  const massageActive = age >= partnerRunEnd && age < waveStart;
  const massageFadeIn = smoothStep((age - partnerRunEnd) / 220);
  const massageFadeOut = 1 - smoothStep((age - (waveStart - 220)) / 220);
  const poundIntensity = massageActive ? massageFadeIn * massageFadeOut : 0;

  const beatPhase = ((age - partnerRunEnd) / 145) % (Math.PI * 2);
  const leftPound = Math.max(0, Math.sin(beatPhase)) * poundIntensity;
  const rightPound = Math.max(0, Math.sin(beatPhase + Math.PI)) * poundIntensity;
  const impact = Math.max(leftPound, rightPound);
  const squish = smoothStep((impact - 0.55) / 0.45) * poundIntensity + landSquish;

  const waveRaw = clamp((age - waveStart) / (partnerExitStart - waveStart), 0, 1);
  const isWaving = age >= waveStart && age < partnerExitStart + 120;

  const hugAge = state.huggedAt !== undefined ? Math.max(0, now - state.huggedAt) : null;
  const hugBounce = hugAge !== null && hugAge < 480
    ? -Math.sin((hugAge / 480) * Math.PI) * 10
    : 0;

  ctx.save();
  ctx.translate(300, 276 + hugBounce);
  ctx.scale(1.13, 1.13);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;

  // Soft warm ambient floor shadow
  ctx.save();
  ctx.globalAlpha *= workerAlpha * 0.9;
  const shadowGrad = ctx.createRadialGradient(6, 118, 20, 6, 118, 134);
  shadowGrad.addColorStop(0, 'rgba(72, 36, 28, 0.14)');
  shadowGrad.addColorStop(1, 'rgba(72, 36, 28, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(6, 118, 134 * (0.72 + 0.28 * smoothStep(hopInT)), 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ================= 1. PARTNER BEAR (Refined pear-cheek head + collared shirt) =================
  if (partnerPresent && partnerAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha *= partnerAlpha;
    const headBob = poundIntensity * Math.sin(beatPhase * 2) * 3.0;
    ctx.translate(-44 + partnerX, -22 + trotHop + headBob);
    ctx.rotate(trotTilt);

    // Cute shirt torso with subtle shading & rounded Peter-Pan collar
    ctx.save();
    const shirtPath = new Path2D();
    shirtPath.moveTo(-45, 42);
    shirtPath.bezierCurveTo(-52, 64, -50, 84, -42, 98);
    shirtPath.lineTo(36, 98);
    shirtPath.bezierCurveTo(44, 82, 46, 62, 38, 42);
    shirtPath.closePath();
    const sGrad = ctx.createLinearGradient(0, 42, 0, 98);
    sGrad.addColorStop(0, shirtFill);
    sGrad.addColorStop(1, shirtShade);
    ctx.fillStyle = sGrad;
    ctx.fill(shirtPath);
    ctx.lineWidth = 4.2;
    ctx.stroke(shirtPath);

    // Little white collar flaps at neckline
    ctx.fillStyle = '#fffdf9';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-22, 46);
    ctx.quadraticCurveTo(-12, 60, -3, 52);
    ctx.quadraticCurveTo(6, 60, 16, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Partner ears
    drawEar(ctx, -48, -50, 17.5, -0.34, state.partner);
    drawEar(ctx, 48, -50, 17.5, 0.34, state.partner);

    // Iconic chubby pear-cheeked head
    ctx.save();
    ctx.fillStyle = partnerColors.fur;
    ctx.fill(partnerHeadPath);

    // Soft top-crown highlight & gentle chin shade clipped inside head
    ctx.save();
    ctx.clip(partnerHeadPath);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    oval(ctx, -12, -42, 38, 16, -0.15);
    ctx.fillStyle = 'rgba(72, 36, 28, 0.05)';
    oval(ctx, 0, 56, 64, 18);
    // Soft radial blush
    drawSoftBlush(ctx, -44, 16, 17.5, 14.5, partnerColors.blush);
    drawSoftBlush(ctx, 44, 16, 17.5, 14.5, partnerColors.blush);
    ctx.restore();

    ctx.lineWidth = 4.2;
    ctx.strokeStyle = ink;
    ctx.stroke(partnerHeadPath);
    ctx.restore();

    // Eyes with cute glossy catchlights (curved ^ ^ when hugged or waving)
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.4;
    if (hugAge !== null || isWaving) {
      ctx.beginPath();
      ctx.moveTo(-31, 4);
      ctx.quadraticCurveTo(-23, -6, -15, 4);
      ctx.moveTo(15, 4);
      ctx.quadraticCurveTo(23, -6, 31, 4);
      ctx.stroke();
    } else {
      oval(ctx, -23, 3, 6.5, 7.0);
      oval(ctx, 23, 3, 6.5, 7.0);
      // Tiny bright eye catchlights
      ctx.fillStyle = '#ffffff';
      oval(ctx, -25, 0.8, 2.0, 2.0);
      oval(ctx, 21, 0.8, 2.0, 2.0);
    }

    // Iconic cat-like `:D` smile with warm pink tongue
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.1;
    ctx.beginPath();
    ctx.moveTo(-9, 8);
    ctx.quadraticCurveTo(-4.5, 14, 0, 9);
    ctx.quadraticCurveTo(4.5, 14, 9, 8);
    ctx.stroke();

    const mouthOpen = 10.5 + impact * 3.8 + (isWaving ? 2 : 0);
    ctx.fillStyle = '#f48fa8';
    ctx.beginPath();
    ctx.moveTo(-6, 11);
    ctx.quadraticCurveTo(0, 11 + mouthOpen, 6, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute waving arm + sleeve during goodbye stage
    if (isWaving) {
      const waveAngle = Math.sin(waveRaw * Math.PI * 4) * 0.42 - 0.5;
      ctx.save();
      ctx.translate(-46, 56);
      ctx.rotate(waveAngle);
      // Shirt sleeve cuff
      ctx.fillStyle = shirtFill;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.roundRect(-14, -14, 24, 18, 8);
      ctx.fill();
      ctx.stroke();
      // Waving round paw
      ctx.fillStyle = partnerColors.fur;
      ctx.beginPath();
      ctx.ellipse(-6, -24, 13.5, 16, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // ================= 2. PLUMP YELLOW PILLOW (Warm gradient + soft crease) =================
  if (pillowAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha *= pillowAlpha;
    ctx.translate(64 + pillowX, 96 + landSquish * 14);
    ctx.scale(1 + landSquish * 0.42, 1 - landSquish * 0.42);

    const pillowPath = new Path2D();
    pillowPath.moveTo(-54, 10);
    pillowPath.bezierCurveTo(-64, -16, -24, -29, 14, -25);
    pillowPath.bezierCurveTo(54, -23, 70, -6, 62, 16);
    pillowPath.bezierCurveTo(52, 31, -44, 31, -54, 10);
    pillowPath.closePath();

    const pGrad = ctx.createLinearGradient(0, -26, 0, 30);
    pGrad.addColorStop(0, '#fff099');
    pGrad.addColorStop(0.6, '#fde068');
    pGrad.addColorStop(1, '#efc246');
    ctx.fillStyle = pGrad;
    ctx.fill(pillowPath);

    ctx.save();
    ctx.clip(pillowPath);
    // Soft highlight & bottom cushion crease
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    oval(ctx, 4, -16, 42, 9, -0.05);
    ctx.fillStyle = 'rgba(180, 120, 20, 0.14)';
    oval(ctx, 6, 26, 56, 10);
    ctx.restore();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.stroke(pillowPath);
    ctx.restore();
  }

  // ================= 3. WORKER BEAR (Refined lying body + tiny tail + chubby pear head) =================
  if (workerAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha *= workerAlpha;
    ctx.translate(workerPoseDx, workerPoseDy);
    ctx.rotate(workerRot);

    // Lying fluffy body + tiny round tail puff
    ctx.save();
    ctx.translate(-34, 72);
    ctx.scale(1 + squish * 0.07, 1 - squish * 0.09);

    // Cute little round tail on far left
    ctx.fillStyle = state.worker === '一二' ? ink : workerColors.fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(-64, 4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bodyPath = new Path2D();
    bodyPath.moveTo(-66, 26);
    bodyPath.bezierCurveTo(-72, -18, -42, -40, 8, -36);
    bodyPath.bezierCurveTo(54, -32, 64, 4, 52, 32);
    bodyPath.bezierCurveTo(34, 42, -52, 42, -66, 26);
    bodyPath.closePath();

    ctx.fillStyle = workerColors.fur;
    ctx.fill(bodyPath);
    ctx.save();
    ctx.clip(bodyPath);
    ctx.fillStyle = 'rgba(72, 36, 28, 0.07)';
    oval(ctx, -6, 36, 62, 12);
    ctx.restore();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.3;
    ctx.stroke(bodyPath);

    // Cute tucked chubby legs/paws
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(-58, 12);
    ctx.quadraticCurveTo(-48, 28, -36, 14);
    ctx.moveTo(-22, 4);
    ctx.quadraticCurveTo(-12, 26, 2, 12);
    ctx.stroke();
    ctx.restore();

    // Worker's chubby pear-cheeked head resting on pillow
    ctx.save();
    ctx.translate(46, 46 + squish * 3.0);
    ctx.rotate(mix(0.18, 0.56, smoothStep(hopInT)) * (1 - smoothStep(hopOutT) * 0.65));

    drawEar(ctx, -40, -40, 15.0, -0.32, state.worker);
    drawEar(ctx, 40, -40, 15.0, 0.32, state.worker);

    ctx.fillStyle = workerColors.fur;
    ctx.fill(workerHeadPath);
    ctx.save();
    ctx.clip(workerHeadPath);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    oval(ctx, -10, -34, 30, 12, -0.1);
    drawSoftBlush(ctx, -35, 14, 15, 12, workerColors.blush);
    drawSoftBlush(ctx, 35, 14, 15, 12, workerColors.blush);
    ctx.restore();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.3;
    ctx.stroke(workerHeadPath);

    // Eyes: open with catchlights during hop -> blissful curved `- -` on pillow
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.6;
    if (eyesClosedAmount > 0.5) {
      ctx.beginPath();
      ctx.moveTo(-27, 1);
      ctx.quadraticCurveTo(-20, 4.5, -13, 1.5);
      ctx.moveTo(13, 1.5);
      ctx.quadraticCurveTo(20, 4.5, 27, 1);
      ctx.stroke();
    } else {
      oval(ctx, -20, 1, 6.0, 6.4);
      oval(ctx, 20, 1, 6.0, 6.4);
      ctx.fillStyle = '#ffffff';
      oval(ctx, -22, -1, 1.9, 1.9);
      oval(ctx, 18, -1, 1.9, 1.9);
    }

    // Peaceful `w` smile
    ctx.lineWidth = 3.1;
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.quadraticCurveTo(-4, 17, 0, 12);
    ctx.quadraticCurveTo(4, 17, 8, 12);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // ================= 4. CONNECTED SLEEVES + ALTERNATING FISTS =================
  if (partnerPresent && !isWaving && partnerAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha *= partnerAlpha;
    ctx.translate(-44 + partnerX, trotHop);

    const drawSleeveAndFist = (shoulderX: number, baseX: number, baseY: number, pound: number, tilt: number) => {
      const liftY = -20 * (1 - pound);
      const fistY = baseY + liftY;
      const hitScaleY = 1 - smoothStep((pound - 0.7) / 0.3) * 0.14;

      // Soft forearm sleeve connecting shoulder to wrist
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(shoulderX, 32);
      ctx.quadraticCurveTo((shoulderX + baseX) * 0.5, fistY - 12, baseX, fistY - 6);
      ctx.stroke();
      ctx.strokeStyle = shirtFill;
      ctx.lineWidth = 9.5;
      ctx.stroke();
      ctx.restore();

      // Cute round fist
      ctx.save();
      ctx.translate(baseX, fistY);
      ctx.rotate(tilt * (1 - pound * 0.5));
      ctx.scale(1, hitScaleY);
      ctx.fillStyle = partnerColors.fur;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14.5, 16.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute inner curled thumb line on fist
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(tilt < 0 ? 4 : -4, 1, 5.2, tilt < 0 ? -0.6 : Math.PI - 0.8, tilt < 0 ? 1.4 : Math.PI + 1.2);
      ctx.stroke();

      // Soft impact puff & tiny sparkle on hit!
      if (pound > 0.76) {
        const hitAlpha = smoothStep((pound - 0.76) / 0.24);
        ctx.save();
        ctx.globalAlpha *= hitAlpha;
        ctx.strokeStyle = '#ff9ebb';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 16, 13, Math.PI * 0.18, Math.PI * 0.82);
        ctx.stroke();
        drawSparkle(ctx, tilt < 0 ? -16 : 16, 12, 6, '#ffd95a');
        ctx.restore();
      }
      ctx.restore();
    };

    drawSleeveAndFist(-28, -12, 34, leftPound, -0.22);
    drawSleeveAndFist(24, 16, 32, rightPound, 0.22);
    ctx.restore();
  }

  // ================= 5. FLOATING HEARTS & SPARKLES DURING MASSAGE =================
  if (poundIntensity > 0.1) {
    for (let i = 0; i < 3; i++) {
      const t = (((age - partnerRunEnd) / 1_400) + i * 0.33) % 1;
      const hx = 68 + Math.sin(t * Math.PI * 2 + i) * 14 + i * 16;
      const hy = -18 - t * 46;
      const alpha = Math.sin(t * Math.PI) * poundIntensity;
      ctx.save();
      ctx.globalAlpha *= alpha * 0.92;
      drawMiniHeart(ctx, hx, hy, 8.8, i % 2 === 0 ? '#ff7aa8' : '#ffb3c6');
      if (i === 1) drawSparkle(ctx, hx + 18, hy + 10, 5.5, '#ffe066');
      ctx.restore();
    }
  }

  ctx.restore();

  // ================= 6. BIG READABLE SPEECH BUBBLE =================
  const bubbleIn = smoothStep((age - partnerRunEnd) / 300);
  const bubbleOut = 1 - smoothStep((age - (partnerExitStart - 100)) / 300);
  const bubbleAlpha = bubbleIn * bubbleOut;
  if (bubbleAlpha > 0.02) {
    const text = isWaving
      ? '继续加油哦~👋'
      : hugAge !== null
        ? '舒服贴贴！💖'
        : state.worker === '一二'
          ? '辛苦啦，捶捶腿~'
          : '辛苦啦，捶捶背~';
    ctx.save();
    ctx.globalAlpha *= bubbleAlpha;
    drawBubble(ctx, text, 300, 74, '#fff8fb');
    ctx.restore();
  }

  return {
    active: true,
    hitRect: { x: 140, y: 120, width: 320, height: 280 },
  };
}
