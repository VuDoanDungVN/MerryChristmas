import React from 'react';
import type { CustomIcon, ShapeOption } from '../types/christmas';

export interface BuiltInChristmasShape {
  id: string;
  label: string;
  accentColor: string;
  renderSvg: (className?: string) => React.ReactNode;
}

export const CHRISTMAS_STICKERS: Array<{ id: string; label: string; accentColor: string }> = [
  { id: 'santa', label: 'サンタクロース', accentColor: '#E5493B' },
  { id: 'santa-face', label: '陽気なサンタクロース', accentColor: '#E5493B' },
  { id: 'santa-hat', label: 'サンタの帽子', accentColor: '#C8302B' },
  { id: 'reindeer', label: 'トナカイ', accentColor: '#C79A6B' },
  { id: 'snowman', label: '雪だるま', accentColor: '#DCE8F0' },
  { id: 'snowman-beanie', label: 'ニット帽の雪だるま', accentColor: '#E5493B' },
  { id: 'penguin', label: 'ペンギン', accentColor: '#2F3A44' },
  { id: 'star', label: 'クリスマスの星', accentColor: '#F5C26B' },
  { id: 'gnome', label: 'ノームの小人', accentColor: '#D63B35' },
  { id: 'gingerbread', label: 'ジンジャーブレッド', accentColor: '#C9833E' },
  { id: 'gingerbread-hat', label: 'シルクハットのジンジャーブレッド', accentColor: '#C9833E' },
  { id: 'gift', label: 'プレゼントボックス', accentColor: '#C8453F' },
  { id: 'tree-dark', label: 'クリスマスツリー', accentColor: '#2E7D52' },
  { id: 'tree-green', label: 'きらめくツリー', accentColor: '#7FA277' },
  { id: 'stocking', label: 'クリスマスソックス', accentColor: '#B93A32' },
  { id: 'stockings', label: 'クリスマスソックス(ペア)', accentColor: '#B93A32' },
  { id: 'bells', label: 'クリスマスベル', accentColor: '#E0B04A' },
  { id: 'bow-holly', label: 'ヒイラギのリボン', accentColor: '#D0302B' },
  { id: 'bow-stripe', label: 'ストライプのリボン', accentColor: '#C8302B' },
  { id: 'cocoa', label: 'ココアカップ', accentColor: '#B93A32' },
  { id: 'beanie', label: 'ニット帽', accentColor: '#D94A3F' },
];

export const stickerSrc = (id: string) => `/stickers/${id}.webp`;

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
