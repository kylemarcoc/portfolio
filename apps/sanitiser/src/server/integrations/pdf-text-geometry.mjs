import { Util } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { measurementFontFamily } from './pdf-fonts.mjs';

// Match PDF.js text-layer positioning, including page rotation and crop offsets.
export function textMatchRect(item, style, viewport, context, start, end) {
  const transform = Util.transform(viewport.transform, item.transform);
  let angle = Math.atan2(transform[1], transform[0]);
  if (style.vertical) angle += Math.PI / 2;
  const fontHeight = Math.hypot(transform[2], transform[3]);
  const ascent = (style.ascent ?? (style.descent ? 1 + style.descent : 0.8)) * fontHeight;
  const descent = (style.descent ?? -0.2) * fontHeight;
  const advance = (style.vertical ? item.height : item.width) * viewport.scale;

  // Always use a known font for proportional measurements. Host fallback fonts
  // can give identical widths for different substrings on serverless runtimes.
  context.font = `${fontHeight}px "${measurementFontFamily}"`;
  const measuredWidth = context.measureText(item.str).width;
  const fractionAt = (index) =>
    measuredWidth > 0
      ? context.measureText(item.str.slice(0, index)).width / measuredWidth
      : index / item.str.length;
  let from = fractionAt(start);
  let to = fractionAt(end);
  if (item.dir === 'rtl') [from, to] = [1 - to, 1 - from];

  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const corners = [
    [from * advance, -ascent],
    [to * advance, -ascent],
    [from * advance, -descent],
    [to * advance, -descent],
  ].map(([x, y]) => ({
    x: transform[4] + x * cosine - y * sine,
    y: transform[5] + x * sine + y * cosine,
  }));
  const left = Math.min(...corners.map((point) => point.x));
  const top = Math.min(...corners.map((point) => point.y));
  return {
    x: left,
    y: top,
    width: Math.max(...corners.map((point) => point.x)) - left,
    height: Math.max(...corners.map((point) => point.y)) - top,
  };
}
