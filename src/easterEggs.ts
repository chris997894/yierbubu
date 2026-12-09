import { colors, ink, scene, type Character } from './bearScene';
import { clamp, oval, smoothStep } from './drawUtils';

export interface FloatingBubble {
  text: string;
  x: number;
  y: number;
  startedAt: number;
  durationMs: number;
  accent?: string;
}

export interface SceneParticle {
  kind: 'star' | 'heart' | 'snow';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  startedAt: number;
  durationMs: number;
}

export type CameoKind = 'milkTea' | 'heart' | 'peek';

export interface PartnerCameo {
  partner: Character;
  kind: CameoKind;
  startedAt: number;
  durationMs: number;
  huggedAt?: number;
}

export type ReminderKind = 'water' | 'stretch';

export interface HealthReminderState {
  kind: ReminderKind;
  startedAt: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const enterPhrases = ['收到！', '冲鸭！', '搞定✨', '发射~'];
const copyPastePhrases = ['搬砖中…', 'CV 战神', '灵感 +1✨'];

export function pickEnterPhrase(): string {
  return enterPhrases[Math.floor(Math.random() * enterPhrases.length)];
}

export function pickCopyPastePhrase(): string {
  return copyPastePhrases[Math.floor(Math.random() * copyPastePhrases.length)];
}

export function pickCameoKind(): CameoKind {
  const kinds: CameoKind[] = ['milkTea', 'heart', 'peek'];
  return kinds[Math.floor(Math.random() * kinds.length)];
}

export function spawnParticles(
  list: SceneParticle[],
  kind: SceneParticle['kind'],
  x: number,
  y: number,
  count: number,
  now: number,
): void {
  const palette = kind === 'heart'
    ? ['#ff7aa8', '#ff9ec0', '#ff5c8a']
    : kind === 'snow'
      ? ['#ffffff', '#e0f4ff', '#fff8e1']
      : ['#ffd95a', '#ff9ebb', '#7ce8ff'];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const speed = kind === 'snow' ? 18 + Math.random() * 18 : 42 + Math.random() * 48;
    list.push({
      kind,
      x: x + (Math.random() - 0.5) * 28,
      y: y + (Math.random() - 0.5) * 16,
      vx: Math.cos(angle) * speed,
      vy: kind === 'snow' ? 22 + Math.random() * 20 : Math.sin(angle) * speed,
      size: kind === 'snow' ? 3.2 + Math.random() * 2.4 : 5.5 + Math.random() * 3.5,
      color: palette[i % palette.length],
      startedAt: now,
      durationMs: kind === 'snow' ? 1_400 + Math.random() * 600 : 850 + Math.random() * 350,
    });
  }
  while (list.length > 36) list.shift();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string): void {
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

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : size * 0.4;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: SceneParticle[], now: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    const age = now - p.startedAt;
    if (age >= p.durationMs) {
      particles.splice(i, 1);
      continue;
    }
    const t = age / p.durationMs;
    const sec = age / 1_000;
    const px = p.x + p.vx * sec + (p.kind === 'snow' ? Math.sin(sec * 5 + i) * 8 : 0);
    const py = p.y + p.vy * sec + (p.kind === 'snow' ? 0 : 18 * sec * sec);
    const alpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
    ctx.save();
    ctx.globalAlpha *= clamp(alpha, 0, 1);
    if (p.kind === 'heart') {
      drawHeart(ctx, px, py, p.size, p.color);
    } else if (p.kind === 'star') {
      drawStar(ctx, px, py, p.size, p.color);
    } else {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = 'rgba(130, 180, 220, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  bottomY: number,
  accent = '#fffdf9',
  tailDirection: 'down' | 'right' = 'down',
): Rect {
  ctx.save();
  ctx.font = '800 26px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 20;
  const width = Math.min(scene.width - 20, Math.max(124, Math.ceil(metrics.width) + padX * 2));
  const height = 52;
  const x = clamp(centerX - width / 2, 10, scene.width - width - 10);
  const y = clamp(bottomY - height, 8, scene.height - height - 12);

  // Soft drop shadow
  ctx.fillStyle = 'rgba(72, 36, 28, 0.16)';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 4, width, height, 18);
  ctx.fill();

  // Bubble body
  ctx.fillStyle = accent;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 18);
  ctx.fill();
  ctx.stroke();

  // Pointer tail
  ctx.fillStyle = accent;
  ctx.beginPath();
  if (tailDirection === 'down') {
    const tx = clamp(centerX, x + 22, x + width - 22);
    ctx.moveTo(tx - 8, y + height - 2);
    ctx.lineTo(tx, y + height + 11);
    ctx.lineTo(tx + 8, y + height - 2);
  } else {
    ctx.moveTo(x + width - 2, y + height / 2 - 7);
    ctx.lineTo(x + width + 11, y + height / 2);
    ctx.lineTo(x + width - 2, y + height / 2 + 7);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cover seam line
  ctx.fillStyle = accent;
  if (tailDirection === 'down') {
    const tx = clamp(centerX, x + 22, x + width - 22);
    ctx.fillRect(tx - 7, y + height - 4, 14, 4);
  } else {
    ctx.fillRect(x + width - 4, y + height / 2 - 6, 4, 12);
  }

  // Text
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + width / 2, y + height / 2 + 1, width - padX * 1.4);
  ctx.restore();

  return { x, y, width, height };
}

export function drawFloatingBubbles(ctx: CanvasRenderingContext2D, bubbles: FloatingBubble[], now: number): void {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    const age = now - b.startedAt;
    if (age >= b.durationMs) {
      bubbles.splice(i, 1);
      continue;
    }
    const progress = age / b.durationMs;
    const enter = smoothStep(progress / 0.14);
    const exit = 1 - smoothStep((progress - 0.78) / 0.22);
    const lift = 18 * progress;
    ctx.save();
    ctx.globalAlpha *= enter * exit;
    drawSpeechBubble(ctx, b.text, b.x, b.y - lift, b.accent ?? '#fffdf9', 'down');
    ctx.restore();
  }
}

export interface CameoDrawResult {
  active: boolean;
  hitRect: Rect | null;
}

/**
 * Draws the partner bear peeking in from the right edge of the scene for 6-8 seconds!
 * Returns clickable hitRect so the user can click the cameo bear to hug/贴贴.
 */
export function drawPartnerCameo(
  ctx: CanvasRenderingContext2D,
  cameo: PartnerCameo,
  now: number,
): CameoDrawResult {
  const age = now - cameo.startedAt;
  if (age >= cameo.durationMs) return { active: false, hitRect: null };

  const enter = smoothStep(age / 550);
  const exit = 1 - smoothStep((age - (cameo.durationMs - 600)) / 600);
  const presence = Math.min(enter, exit);
  if (presence <= 0.005) return { active: true, hitRect: null };

  const palette = colors[cameo.partner];
  const isBubu = cameo.partner === '布布';
  const hugAge = cameo.huggedAt !== undefined ? Math.max(0, now - cameo.huggedAt) : null;
  const hugBounce = hugAge !== null && hugAge < 500
    ? -Math.sin((hugAge / 500) * Math.PI) * 14
    : 0;
  const bob = Math.sin(age / 260) * 3 + hugBounce;
  // Slide in from right edge (x=646 -> x=540)
  const cx = 646 - 106 * presence;
  const cy = 228 + bob;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.18 * presence);

  // Ears
  for (const [ex, ey, tilt] of [
    [-26, -34, -0.35],
    [24, -36, 0.3],
  ] as const) {
    if (isBubu) {
      ctx.fillStyle = ink;
      oval(ctx, ex, ey, 14, 14.5, tilt);
      ctx.fillStyle = palette.fur;
      oval(ctx, ex, ey, 11, 11.5, tilt);
      ctx.fillStyle = ink;
      oval(ctx, ex, ey + 1, 7.5, 8, tilt);
    } else {
      ctx.fillStyle = ink;
      oval(ctx, ex, ey, 13.5, 14, tilt);
    }
  }

  // Head
  ctx.fillStyle = palette.fur;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Blush
  ctx.fillStyle = palette.blush;
  oval(ctx, -23, 9, 9.5, 8.5);
  oval(ctx, 18, 9, 9.5, 8.5);

  // Eyes (happy curved ^ ^ when hugged, otherwise blinking occasionally)
  const blink = (age % 2400) > 2260;
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.8;
  if (hugAge !== null) {
    ctx.beginPath();
    ctx.moveTo(-19, 0);
    ctx.quadraticCurveTo(-13, -7, -7, 0);
    ctx.moveTo(5, 0);
    ctx.quadraticCurveTo(11, -7, 17, 0);
    ctx.stroke();
  } else if (blink) {
    ctx.beginPath();
    ctx.moveTo(-18, -2);
    ctx.quadraticCurveTo(-13, 3, -8, -2);
    ctx.moveTo(6, -2);
    ctx.quadraticCurveTo(11, 3, 16, -2);
    ctx.stroke();
  } else {
    oval(ctx, -14, -2, 4.5, 4.8);
    oval(ctx, 10, -2, 4.5, 4.8);
  }

  // Happy smile
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.quadraticCurveTo(-4, 13, 0, 8);
  ctx.quadraticCurveTo(4, 13, 8, 8);
  ctx.stroke();

  // Little paw + prop based on cameo kind
  ctx.fillStyle = palette.fur;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.ellipse(-34, 24, 13, 10, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (cameo.kind === 'milkTea') {
    // Mini bubble tea cup held out!
    ctx.save();
    ctx.translate(-52, 16);
    ctx.rotate(-0.12);
    // Straw
    ctx.strokeStyle = '#58342c';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -6);
    ctx.stroke();
    // Cup
    ctx.fillStyle = '#f3d1a5';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, -8);
    ctx.lineTo(11, -8);
    ctx.lineTo(8, 16);
    ctx.lineTo(-8, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Boba pearls
    ctx.fillStyle = ink;
    for (const [bx, by] of [[-4, 11], [0, 12], [4, 10], [-2, 7], [3, 6]] as const) {
      ctx.beginPath();
      ctx.arc(bx, by, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (cameo.kind === 'heart' || hugAge !== null) {
    const pulse = 1 + 0.16 * Math.sin(age / 150);
    drawHeart(ctx, -50, 10, 12 * pulse, '#ff7aa8');
  }

  ctx.restore();

  // Cameo speech bubble when fully visible
  if (presence > 0.7) {
    const bubbleAlpha = smoothStep((presence - 0.7) / 0.3);
    const text = hugAge !== null
      ? '贴贴成功！💕'
      : cameo.kind === 'milkTea'
        ? '带奶茶啦🧋'
        : cameo.kind === 'heart'
          ? '加油贴贴💕'
          : '偷偷看你👀';
    ctx.save();
    ctx.globalAlpha *= bubbleAlpha;
    drawSpeechBubble(ctx, text, cx - 58, cy - 58, '#fff8fb', 'down');
    ctx.restore();
  }

  ctx.restore();
  return {
    active: true,
    hitRect: {
      x: cx - 70,
      y: cy - 56,
      width: 120,
      height: 112,
    },
  };
}

/**
 * Draws the pure visual water / stretch reminder badge + clickable bubble.
 * Returns the clickable Rect in scene coordinates.
 */
export function drawHealthReminder(
  ctx: CanvasRenderingContext2D,
  reminder: HealthReminderState,
  now: number,
): Rect {
  const age = now - reminder.startedAt;
  const enter = smoothStep(age / 380);
  const floatY = age < 520 ? Math.sin((age / 520) * Math.PI) * -5 : 0;

  const text = reminder.kind === 'water'
    ? '💧 该喝水啦！'
    : '🧘 起来伸懒腰~';
  const accent = reminder.kind === 'water' ? '#eef9ff' : '#fff8ec';

  ctx.save();
  ctx.globalAlpha *= enter;

  // Draw clickable reminder bubble above the bear's head
  const rect = drawSpeechBubble(ctx, text, 300, 74 + floatY, accent, 'down');

  // Cute animated water cup icon beside left side of bubble
  if (reminder.kind === 'water') {
    const cx = rect.x - 22;
    const cy = rect.y + rect.height / 2 + floatY * 0.4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(age / 320) * 0.12);
    ctx.fillStyle = '#9be2ff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-11, -13);
    ctx.lineTo(11, -13);
    ctx.lineTo(8.5, 13);
    ctx.lineTo(-8.5, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Water wave highlight
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-6, -6, 3.5, 12);
    ctx.restore();
  }

  ctx.restore();
  return {
    x: rect.x - 36,
    y: rect.y - 8,
    width: rect.width + 46,
    height: rect.height + 20,
  };
}
