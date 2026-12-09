import type { DeskProp, FaceNeckAccessory, HeadAccessory } from './customization';
import { oval } from './drawUtils';

const ink = '#48241c';

export type CustomExpressionKind = 'starry' | 'pout' | 'teary';

export interface CustomExpressionState {
  kind: CustomExpressionKind;
  startedAt: number;
  durationMs: number;
}

/**
 * Draws head accessories in bear-head local coordinates (head centered ~x=120, top ~y=26, ears ~x=68/174 y=40).
 */
export function drawHeadAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: HeadAccessory,
  now: number,
  centered: boolean,
): void {
  if (accessory === 'none') return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;

  if (accessory === 'santaHat') {
    const sway = Math.sin(now / 520) * 2.0;
    ctx.translate(centered ? 2 : 0, 5);

    // Hat body (plush crimson cone curving right, kept comfortably inside canvas top y>=0)
    ctx.beginPath();
    ctx.moveTo(74, 34);
    ctx.bezierCurveTo(86, 0, 134, -6, 168 + sway * 0.6, 12);
    ctx.bezierCurveTo(182 + sway, 22, 185 + sway, 33, 178 + sway, 40);
    ctx.bezierCurveTo(164, 31, 152, 26, 158, 34);
    ctx.closePath();
    ctx.fillStyle = '#e5474b';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Subtle highlight stripe on hat
    ctx.beginPath();
    ctx.moveTo(92, 24);
    ctx.quadraticCurveTo(118, 7, 146, 12);
    ctx.strokeStyle = 'rgba(255, 225, 225, 0.45)';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = ink;

    // Fluffy white brim
    ctx.beginPath();
    ctx.roundRect(66, 26, 102, 16, 8);
    ctx.fillStyle = '#fffaf7';
    ctx.fill();
    ctx.lineWidth = 3.0;
    ctx.stroke();

    // Pom-pom at the tip
    ctx.fillStyle = '#fffaf7';
    ctx.beginPath();
    ctx.arc(178 + sway, 42, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (accessory === 'cap') {
    // Sleek dark streetwear cap with gold accent emblem
    ctx.translate(centered ? 1 : -1, -2);

    // Cap crown sitting snugly on head
    ctx.beginPath();
    ctx.moveTo(68, 42);
    ctx.bezierCurveTo(72, 2, 162, 2, 168, 42);
    ctx.closePath();
    ctx.fillStyle = '#2c282a';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Top button on cap
    ctx.fillStyle = '#f2c15a';
    ctx.beginPath();
    ctx.arc(118, 12, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Subtle panel seam line
    ctx.beginPath();
    ctx.moveTo(118, 16);
    ctx.quadraticCurveTo(106, 28, 102, 40);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Curved visor brim extending to the left-front
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(64, 42);
    ctx.quadraticCurveTo(118, 30, 172, 41);
    ctx.quadraticCurveTo(185, 44, 178, 50);
    ctx.quadraticCurveTo(120, 40, 56, 51);
    ctx.quadraticCurveTo(46, 48, 64, 42);
    ctx.closePath();
    ctx.fillStyle = '#3d373a';
    ctx.fill();
    ctx.lineWidth = 3.0;
    ctx.stroke();

    // Tiny gold emblem bar on front of crown
    ctx.fillStyle = '#f2c15a';
    ctx.beginPath();
    ctx.roundRect(104, 24, 18, 6.5, 3);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws glasses or cool sunglasses in bear-head local coordinates (after eyes, inside gaze transform).
 */
export function drawFaceGlasses(
  ctx: CanvasRenderingContext2D,
  accessory: FaceNeckAccessory,
  centered: boolean,
  now = 0,
): void {
  if (accessory !== 'glassesBadge' && accessory !== 'sunglasses') return;
  ctx.save();
  const lx = 84.5;
  const rx = 137.5;
  const ly = centered ? 109 : 108.5;
  const ry = centered ? 109 : 109.5;

  if (accessory === 'sunglasses') {
    const sheenPhase = (now % 2_800) / 2_800;
    const sheenSlide = sheenPhase < 0.32 ? (sheenPhase / 0.32) * 58 - 22 : -40;
    const midX = (lx + rx) / 2;
    const topY = Math.min(ly, ry) - 10.5;

    // Sleek modern flat-top angular shades (wraparound Y2K/streetwear vibe)
    const frame = new Path2D();
    frame.moveTo(lx - 24, topY);
    frame.lineTo(rx + 24, topY);
    frame.quadraticCurveTo(rx + 26, topY + 1, rx + 24, topY + 8);
    // Right lens lower angled contour
    frame.lineTo(rx + 17, topY + 18.5);
    frame.quadraticCurveTo(rx + 13, topY + 21.5, rx - 8, topY + 20.5);
    frame.quadraticCurveTo(rx - 17, topY + 19.5, rx - 21, topY + 11.5);
    // Sharp minimalist nose bridge cutout
    frame.quadraticCurveTo(midX, topY + 7.5, lx + 21, topY + 11.5);
    // Left lens lower angled contour
    frame.quadraticCurveTo(lx + 17, topY + 19.5, lx + 8, topY + 20.5);
    frame.quadraticCurveTo(lx - 13, topY + 21.5, lx - 17, topY + 18.5);
    frame.lineTo(lx - 24, topY + 8);
    frame.quadraticCurveTo(lx - 26, topY + 1, lx - 24, topY);
    frame.closePath();

    // Cool dark obsidian-to-indigo mirror gradient
    const grad = ctx.createLinearGradient(lx - 24, topY, rx + 24, topY + 22);
    grad.addColorStop(0, '#191a26');
    grad.addColorStop(0.5, '#2b2d42');
    grad.addColorStop(1, '#151621');
    ctx.fillStyle = grad;
    ctx.fill(frame);

    // Glossy futuristic sheen + subtle cyan/pink rim reflection clipped inside shades
    ctx.save();
    ctx.clip(frame);

    // Subtle cool cyan reflection along upper bevel
    ctx.fillStyle = 'rgba(130, 232, 255, 0.22)';
    ctx.fillRect(lx - 26, topY, rx - lx + 52, 4.5);

    // Crisp diagonal anime/streetwear lens gleam
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(lx - 8, topY - 2);
    ctx.lineTo(lx + 2, topY - 2);
    ctx.lineTo(lx - 11, topY + 24);
    ctx.lineTo(lx - 21, topY + 24);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rx - 6, topY - 2);
    ctx.lineTo(rx + 4, topY - 2);
    ctx.lineTo(rx - 9, topY + 24);
    ctx.lineTo(rx - 19, topY + 24);
    ctx.closePath();
    ctx.fill();

    // Animated sweeping glint
    if (sheenSlide > -30) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(midX + sheenSlide, topY - 3);
      ctx.lineTo(midX + sheenSlide + 9, topY - 3);
      ctx.lineTo(midX + sheenSlide - 8, topY + 25);
      ctx.lineTo(midX + sheenSlide - 17, topY + 25);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Crisp metallic silver-dark frame outline
    ctx.strokeStyle = '#181822';
    ctx.lineWidth = 2.8;
    ctx.stroke(frame);

    // Thin silver top highlight bar
    ctx.strokeStyle = 'rgba(230, 240, 255, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx - 20, topY + 1.4);
    ctx.lineTo(rx + 20, topY + 1.4);
    ctx.stroke();

    // Sleek temples
    ctx.strokeStyle = '#181822';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(lx - 24, topY + 3);
    ctx.lineTo(lx - 34, topY);
    ctx.moveTo(rx + 24, topY + 3);
    ctx.lineTo(rx + 34, topY);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // Semi-transparent lens tint
  ctx.fillStyle = 'rgba(218, 240, 255, 0.24)';
  ctx.strokeStyle = '#322624';
  ctx.lineWidth = 3.0;

  for (const [cx, cy] of [
    [lx, ly],
    [rx, ry],
  ] as const) {
    ctx.beginPath();
    ctx.roundRect(cx - 18, cy - 13, 36, 26, 10);
    ctx.fill();
    ctx.stroke();

    // Cute lens glare
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 6);
    ctx.lineTo(cx - 5, cy - 10);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.strokeStyle = '#322624';
    ctx.lineWidth = 3.0;
  }

  // Bridge & side temples
  ctx.beginPath();
  ctx.moveTo(lx + 18, (ly + ry) / 2 - 1);
  ctx.quadraticCurveTo((lx + rx) / 2, (ly + ry) / 2 - 4, rx - 18, (ly + ry) / 2 - 1);
  ctx.moveTo(lx - 18, ly - 3);
  ctx.lineTo(lx - 30, ly - 6);
  ctx.moveTo(rx + 18, ry - 3);
  ctx.lineTo(rx + 32, ry - 6);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws neck/chest accessories (scarf or worker lanyard badge) in bear body coordinates.
 */
export function drawNeckAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: FaceNeckAccessory,
  now: number,
): void {
  if (accessory === 'none') return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;

  if (accessory === 'scarf') {
    const flutter = Math.sin(now / 420) * 1.6;
    // Hanging scarf tail
    ctx.beginPath();
    ctx.moveTo(136, 152);
    ctx.quadraticCurveTo(148 + flutter, 169, 144 + flutter, 186);
    ctx.lineTo(126 + flutter * 0.7, 184);
    ctx.quadraticCurveTo(128, 169, 122, 153);
    ctx.closePath();
    ctx.fillStyle = '#d93d43';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // White stripe on tail
    ctx.beginPath();
    ctx.moveTo(126 + flutter * 0.5, 174);
    ctx.lineTo(144 + flutter * 0.8, 176);
    ctx.strokeStyle = '#fff5f2';
    ctx.lineWidth = 3.6;
    ctx.stroke();

    // Main wrapped neck band
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(74, 147);
    ctx.quadraticCurveTo(118, 162, 164, 147);
    ctx.quadraticCurveTo(168, 156, 161, 162);
    ctx.quadraticCurveTo(118, 175, 76, 161);
    ctx.quadraticCurveTo(70, 155, 74, 147);
    ctx.closePath();
    ctx.fillStyle = '#e5474b';
    ctx.fill();
    ctx.lineWidth = 3.0;
    ctx.stroke();

    // Stripes on neck band
    ctx.strokeStyle = '#fff5f2';
    ctx.lineWidth = 3.0;
    for (const sx of [92, 114, 138]) {
      ctx.beginPath();
      ctx.moveTo(sx, 154);
      ctx.lineTo(sx - 2, 164);
      ctx.stroke();
    }
  } else if (accessory === 'glassesBadge') {
    // Lanyard strap V-shape
    ctx.beginPath();
    ctx.moveTo(88, 149);
    ctx.lineTo(117, 174);
    ctx.lineTo(146, 149);
    ctx.strokeStyle = '#4e77b8';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Work ID card on chest
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(105, 173, 24, 19, 3.5);
    ctx.fill();
    ctx.stroke();

    // Top blue header bar on ID card
    ctx.fillStyle = '#5c8ed6';
    ctx.fillRect(107, 175, 20, 5);

    // Tiny text lines
    ctx.strokeStyle = '#9aa7b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(110, 184);
    ctx.lineTo(124, 184);
    ctx.moveTo(110, 188);
    ctx.lineTo(120, 188);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws custom expressive eyes & mouth (double-click head/cheek).
 */
export function drawCustomExpression(
  ctx: CanvasRenderingContext2D,
  kind: CustomExpressionKind,
  centered: boolean,
  now: number,
): void {
  const lx = 84.5;
  const rx = 137.5;
  const ly = centered ? 109 : 108.5;
  const ry = centered ? 109 : 109.5;
  const twinkle = 0.85 + 0.15 * Math.sin(now / 120);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'starry') {
    for (const [cx, cy] of [
      [lx, ly],
      [rx, ry],
    ] as const) {
      ctx.fillStyle = ink;
      oval(ctx, cx, cy, 8.2, 8.6);
      // 4-point star sparkle inside eye
      ctx.save();
      ctx.translate(cx - 1.2, cy - 1.2);
      ctx.scale(twinkle, twinkle);
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 5.6 : 2.0;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Tiny secondary dot
      ctx.fillStyle = '#ffffff';
      oval(ctx, cx + 3.2, cy + 2.8, 1.8, 1.8);
    }
    // Excited open happy mouth
    ctx.fillStyle = '#f28ba6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(103, 114);
    ctx.quadraticCurveTo(111, 126, 119, 114);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'pout') {
    // Slightly furrowed brows + narrow intense eyes
    ctx.fillStyle = ink;
    oval(ctx, lx, ly + 1, 6.8, 5.6);
    oval(ctx, rx, ry + 1, 6.8, 5.6);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(lx - 8, ly - 11);
    ctx.lineTo(lx + 7, ly - 7);
    ctx.moveTo(rx + 8, ry - 11);
    ctx.lineTo(rx - 7, ry - 7);
    ctx.stroke();

    // Puffed rosy cheek highlight arcs
    ctx.strokeStyle = '#e27d7d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(62, 124, 9, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(160, 124, 9, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();

    // Tiny grumpy pout mouth
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(104, 118);
    ctx.quadraticCurveTo(111, 112, 118, 118);
    ctx.stroke();
  } else if (kind === 'teary') {
    const wobble = Math.sin(now / 150) * 0.8;
    for (const [cx, cy] of [
      [lx, ly],
      [rx, ry],
    ] as const) {
      ctx.fillStyle = ink;
      oval(ctx, cx, cy, 8.2, 8.4);
      // Big glossy tear highlights
      ctx.fillStyle = '#ffffff';
      oval(ctx, cx - 2.4, cy - 2.5, 3.0, 3.2);
      oval(ctx, cx + 2.6, cy + 2.4, 1.9, 1.9);
      // Shimmering tear pool at lower lid
      ctx.fillStyle = '#9be2ff';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6.5 + wobble * 0.4, 6.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sad slanted brows
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(lx - 7, ly - 8);
    ctx.lineTo(lx + 6, ly - 12);
    ctx.moveTo(rx + 7, ry - 8);
    ctx.lineTo(rx - 6, ry - 12);
    ctx.stroke();
    // Wobbly little mouth
    ctx.beginPath();
    ctx.moveTo(104, 117 + wobble * 0.4);
    ctx.quadraticCurveTo(111, 113 - wobble * 0.4, 118, 117 + wobble * 0.4);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a cute desk prop in scene coordinates (600x500) on the right corner of the desk.
 */
export function drawDeskProp(
  ctx: CanvasRenderingContext2D,
  prop: DeskProp,
  now: number,
): void {
  if (prop === 'none') return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;

  if (prop === 'snowGlobe') {
    const cx = 532;
    const cy = 372;
    // Wooden base
    ctx.fillStyle = '#b94448';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(cx - 22, cy + 12, 44, 14, 5);
    ctx.fill();
    ctx.stroke();

    // Glass dome
    ctx.fillStyle = 'rgba(218, 242, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 23, Math.PI * 0.85, Math.PI * 2.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mini Christmas tree inside
    ctx.fillStyle = '#3ea66b';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 17);
    ctx.lineTo(cx - 11, cy + 4);
    ctx.lineTo(cx + 11, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Golden star on tree
    ctx.fillStyle = '#ffd452';
    ctx.beginPath();
    ctx.arc(cx, cy - 17, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Drifting snow specks inside dome
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const t = ((now / 1800) + i * 0.19) % 1;
      const sx = cx - 12 + ((i * 9) % 24) + Math.sin(now / 500 + i) * 2.5;
      const sy = cy - 16 + t * 24;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop === 'coolDuck') {
    const cx = 534;
    const cy = 376;
    const bob = Math.sin(now / 450) * 1.5;

    // Cute duck body
    ctx.fillStyle = '#ffd95a';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4 + bob, 18, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Duck head
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 10 + bob, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Matching tiny black sunglasses on duck!
    ctx.fillStyle = '#221c1e';
    ctx.strokeStyle = '#221c1e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - 14, cy - 15 + bob, 8.5, 5.5, 2);
    ctx.roundRect(cx - 4.5, cy - 15 + bob, 8.5, 5.5, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 5.5, cy - 13 + bob);
    ctx.lineTo(cx - 4, cy - 13 + bob);
    ctx.stroke();

    // Beak
    ctx.strokeStyle = ink;
    ctx.fillStyle = '#ff8a3d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx - 15, cy - 7 + bob, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'icedCoffee') {
    const cx = 534;
    const cy = 368;
    // Straw
    ctx.strokeStyle = '#3b6f4e';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(cx + 3, cy - 28);
    ctx.lineTo(cx - 2, cy - 6);
    ctx.stroke();

    // Transparent plastic cup
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy - 14);
    ctx.lineTo(cx + 15, cy - 14);
    ctx.lineTo(cx + 11, cy + 20);
    ctx.lineTo(cx - 11, cy + 20);
    ctx.closePath();
    ctx.fillStyle = '#8b573c';
    ctx.fill();

    // Lighter milk swirl at top
    ctx.fillStyle = '#d9b596';
    ctx.fillRect(cx - 13, cy - 12, 26, 9);

    // Floating ice cubes
    ctx.fillStyle = 'rgba(245, 252, 255, 0.72)';
    ctx.fillRect(cx - 8, cy - 9, 7, 7);
    ctx.fillRect(cx + 2, cy - 7, 6, 6);

    // Cup outline
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy - 14);
    ctx.lineTo(cx + 15, cy - 14);
    ctx.lineTo(cx + 11, cy + 20);
    ctx.lineTo(cx - 11, cy + 20);
    ctx.closePath();
    ctx.stroke();

    // Dome lid
    ctx.beginPath();
    ctx.roundRect(cx - 17, cy - 18, 34, 6, 3);
    ctx.fillStyle = '#f8f9fa';
    ctx.fill();
    ctx.stroke();

    // Green sleeve
    ctx.fillStyle = '#e6c69c';
    ctx.beginPath();
    ctx.roundRect(cx - 13, cy + 1, 26, 12, 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
