import React from 'react';
import type { CustomIcon, ShapeOption } from '../types/christmas';

export interface BuiltInChristmasShape {
  id: string;
  label: string;
  accentColor: string;
  renderSvg: (className?: string) => React.ReactNode;
}

export const CHRISTMAS_STICKERS: Array<{ id: string; label: string; accentColor: string }> = [
  { id: 'hitsuji', label: 'ひつじ(未年)', accentColor: '#F2E6D0' },
  { id: 'daruma', label: 'だるま', accentColor: '#D7263D' },
  { id: 'kagami-mochi', label: '鏡餅', accentColor: '#F4A259' },
  { id: 'kadomatsu', label: '門松', accentColor: '#2E7D52' },
  { id: 'ema', label: '絵馬', accentColor: '#C9833E' },
  { id: 'hamaya', label: '破魔矢', accentColor: '#C8302B' },
  { id: 'koi', label: '鯉', accentColor: '#FF6B35' },
  { id: 'fuji', label: '富士山', accentColor: '#3B6EA5' },
  { id: 'hatsuhinode', label: '初日の出', accentColor: '#F6B93B' },
  { id: 'sensu', label: '扇子', accentColor: '#C8302B' },
  { id: 'suzu', label: '鈴', accentColor: '#E0B04A' },
  { id: 'tai', label: '鯛', accentColor: '#E5493B' },
  { id: 'osechi', label: 'おせち', accentColor: '#B93A32' },
  { id: 'ozoni', label: 'お雑煮', accentColor: '#E8C07A' },
  { id: 'otoshidama', label: 'お年玉', accentColor: '#D63B35' },
  { id: 'sakura', label: '桜', accentColor: '#F6A5C0' },
  { id: 'ume', label: '梅', accentColor: '#E75480' },
  { id: 'maneki', label: '招き猫', accentColor: '#F5C26B' },
  { id: 'takarabune', label: '宝船', accentColor: '#C79A6B' },
  { id: 'mizuhiki', label: '水引', accentColor: '#D63B35' },
  { id: 'tako', label: '凧', accentColor: '#3B6EA5' },
  { id: 'koma', label: '独楽', accentColor: '#E5493B' },
  { id: 'hagoita', label: '羽子板', accentColor: '#C8302B' },
  { id: 'hanabi', label: '花火', accentColor: '#F5C26B' },
  { id: 'torii', label: '鳥居', accentColor: '#C8302B' },
  { id: 'tsuru', label: '鶴', accentColor: '#D63B35' },
  { id: 'maneki-shiro', label: '招き猫(白)', accentColor: '#F5C26B' },
  { id: 'sakura-hana', label: '桜の花', accentColor: '#F6A5C0' },
  { id: 'daruma-aka', label: 'だるま(赤)', accentColor: '#D7263D' },
  { id: 'octopus', label: 'タコ', accentColor: '#F2542D' },
  { id: 'sakura-eda', label: '桜の枝', accentColor: '#F6A5C0' },
  { id: 'take', label: '竹', accentColor: '#4C9A6A' },
  { id: 'sushi', label: '寿司', accentColor: '#F2542D' },
  { id: 'okinawa', label: '沖縄', accentColor: '#E8643A' },
  { id: 'shisa', label: 'シーサー', accentColor: '#E8A23A' },
  { id: 'eisa', label: 'エイサー', accentColor: '#D7263D' },
  { id: 'jinbeizame', label: 'ジンベエザメ', accentColor: '#5A7C9C' },
  { id: 'shurijo', label: '首里城', accentColor: '#B93A32' },
  { id: 'awamori', label: '泡盛', accentColor: '#C79A6B' },
  { id: 'ryukyu', label: '琉球', accentColor: '#C8002F' },
  { id: 'sanshin', label: '三線', accentColor: '#8A5A3A' },
];

/** Stickers drawn as images (WebP with a transparent background); every other built-in is an SVG. */
const WEBP_STICKERS = new Set([
  'maneki-shiro', 'sakura-hana', 'daruma-aka', 'octopus', 'sakura-eda', 'take', 'sushi', 'okinawa',
  'shisa', 'eisa', 'jinbeizame', 'shurijo', 'awamori', 'ryukyu', 'sanshin',
]);
export const stickerSrc = (id: string) => `/stickers/${id}.${WEBP_STICKERS.has(id) ? 'webp' : 'svg'}`;

export const BUILT_IN_CHRISTMAS_SHAPES: BuiltInChristmasShape[] = CHRISTMAS_STICKERS.map((sticker) => ({
  id: sticker.id,
  label: sticker.label,
  accentColor: sticker.accentColor,
  renderSvg: (className = 'w-10 h-10') => (
    <img
      src={stickerSrc(sticker.id)}
      alt={sticker.label}
      draggable={false}
      className={`${className} object-contain select-none`}
    />
  ),
}));

const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'path',
  'circle',
  'rect',
  'ellipse',
  'polygon',
  'polyline',
  'line',
  'g',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
]);

const ALLOWED_SVG_ATTRS = new Set([
  'viewbox',
  'width',
  'height',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
  'transform',
  'opacity',
  'offset',
  'stop-color',
  'stop-opacity',
  'id',
  'xmlns',
]);

export function sanitizeSvgMarkup(rawSvg: string): string | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawSvg.trim(), 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg || doc.querySelector('parsererror')) return null;

    const cleanNode = (node: Element): Element | null => {
      const tag = node.tagName.toLowerCase();
      if (!ALLOWED_SVG_TAGS.has(tag)) return null;
      const clone = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const attr of Array.from(node.attributes)) {
        const name = attr.name.toLowerCase();
        if (ALLOWED_SVG_ATTRS.has(name) && !attr.value.toLowerCase().includes('javascript:')) {
          clone.setAttribute(attr.name, attr.value);
        }
      }
      if (tag === 'svg') {
        if (!clone.getAttribute('viewBox')) {
          clone.setAttribute('viewBox', '0 0 64 64');
        }
        clone.setAttribute('class', 'w-full h-full');
        clone.removeAttribute('width');
        clone.removeAttribute('height');
      }
      for (const child of Array.from(node.children)) {
        const cleanedChild = cleanNode(child);
        if (cleanedChild) clone.appendChild(cleanedChild);
      }
      return clone;
    };

    const cleanedRoot = cleanNode(svg);
    return cleanedRoot ? cleanedRoot.outerHTML : null;
  } catch {
    return null;
  }
}

export function buildAllShapeOptions(
  customIcons: CustomIcon[],
  disabledBuiltInIds: string[] = [],
  includeInactive = false,
): ShapeOption[] {
  const builtInOptions: ShapeOption[] = BUILT_IN_CHRISTMAS_SHAPES.map((shape) => ({
    id: shape.id,
    label: shape.label,
    accentColor: shape.accentColor,
    source: 'builtin' as const,
    active: !disabledBuiltInIds.includes(shape.id),
  })).filter((opt) => includeInactive || opt.active);

  const customOptions: ShapeOption[] = customIcons
    .filter((icon) => includeInactive || icon.active)
    .map((icon) => ({
      id: icon.id,
      label: icon.label,
      accentColor: icon.accentColor,
      source: 'custom' as const,
      customIcon: icon,
      active: icon.active,
    }));

  return [...builtInOptions, ...customOptions];
}

export const ChristmasShapeGraphic: React.FC<{
  shapeId: string;
  customIcons?: CustomIcon[];
  className?: string;
}> = ({ shapeId, customIcons = [], className = 'w-10 h-10' }) => {
  const builtIn = BUILT_IN_CHRISTMAS_SHAPES.find((item) => item.id === shapeId);
  if (builtIn) {
    return <>{builtIn.renderSvg(className)}</>;
  }

  const custom = customIcons.find((item) => item.id === shapeId);
  if (custom) {
    if (custom.kind === 'image' && custom.imageUrl) {
      return (
        <img
          src={custom.imageUrl}
          alt={custom.label}
          referrerPolicy="no-referrer"
          className={`${className} object-contain rounded-lg`}
        />
      );
    }
    if (custom.kind === 'svg' && custom.svgMarkup) {
      const safeSvg = sanitizeSvgMarkup(custom.svgMarkup);
      if (safeSvg) {
        return (
          <span
            className={`inline-flex items-center justify-center ${className}`}
            dangerouslySetInnerHTML={{ __html: safeSvg }}
          />
        );
      }
    }
  }

  // Fallback to festive Bethlehem star
  return <>{BUILT_IN_CHRISTMAS_SHAPES[7].renderSvg(className)}</>;
};
