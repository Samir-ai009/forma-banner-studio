import { useEffect, useRef } from 'react';
import type { EditorElement, PageBackground, ShapeElement } from '../types/editor';
import { ICON_MAP } from '../data/icons';
import { shadowCss, starPoints } from '../utils/geometry';

function dropShadowFilter(preset: ShapeElement['shadow']): string | null {
  switch (preset) {
    case 'soft':
      return 'drop-shadow(0 12px 22px rgba(0,0,0,0.18))';
    case 'medium':
      return 'drop-shadow(0 20px 32px rgba(0,0,0,0.3))';
    case 'hard':
      return 'drop-shadow(10px 10px 0 #111111)';
    case 'float':
      return 'drop-shadow(0 28px 38px rgba(0,0,0,0.42))';
    default:
      return null;
  }
}

function ShapeSvg({ el }: { el: ShapeElement }) {
  const w = el.width;
  const h = el.height;
  const common = {
    fill: el.fill,
    stroke: el.strokeWidth > 0 && el.stroke !== 'transparent' ? el.stroke : 'none',
    strokeWidth: el.strokeWidth > 0 && el.stroke !== 'transparent' ? el.strokeWidth : 0,
  };

  let body: React.ReactNode = null;
  switch (el.shape) {
    case 'rect':
      body = <rect x={0} y={0} width={w} height={h} rx={Math.min(el.radius, w / 2, h / 2)} {...common} />;
      break;
    case 'pill':
      body = <rect x={0} y={0} width={w} height={h} rx={h / 2} {...common} />;
      break;
    case 'circle':
      body = <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} {...common} />;
      break;
    case 'triangle':
      body = <polygon points={`${w / 2},0 ${w},${h} 0,${h}`} {...common} strokeLinejoin="round" />;
      break;
    case 'diamond':
      body = <polygon points={`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`} {...common} strokeLinejoin="round" />;
      break;
    case 'star':
      body = <polygon points={starPoints(w, h)} {...common} strokeLinejoin="round" />;
      break;
    case 'hexagon':
      body = (
        <polygon
          points={`${w * 0.25},0 ${w * 0.75},0 ${w},${h / 2} ${w * 0.75},${h} ${w * 0.25},${h} 0,${h / 2}`}
          {...common}
          strokeLinejoin="round"
        />
      );
      break;
    case 'semicircle':
      body = <path d={`M 0 ${h} A ${w / 2} ${h} 0 0 1 ${w} ${h} Z`} {...common} />;
      break;
    case 'line':
      body = (
        <line
          x1={0}
          y1={h / 2}
          x2={w}
          y2={h / 2}
          stroke={el.fill}
          strokeWidth={el.strokeWidth || 10}
          strokeLinecap="round"
        />
      );
      break;
  }

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ display: 'block', overflow: 'visible' }}
    >
      {body}
    </svg>
  );
}

export function ElementContent({
  el,
  onMeasureHeight,
  children,
}: {
  el: EditorElement;
  onMeasureHeight?: (id: string, height: number) => void;
  children?: React.ReactNode;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const heightRef = useRef(el.height);
  heightRef.current = el.height;
  const textDeps = el.type === 'text' ? [el.content, el.fontSize, el.fontFamily, el.fontWeight, el.fontStyle, el.textAlign, el.textTransform, el.lineHeight, el.letterSpacing, el.width] : [];

  useEffect(() => {
    if (el.type !== 'text' || !onMeasureHeight || !innerRef.current) return;
    const node = innerRef.current;
    const report = () => {
      const measured = node.offsetHeight;
      if (measured > 0 && Math.abs(measured - heightRef.current) > 1) {
        onMeasureHeight(el.id, measured);
      }
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(node);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [el.type, onMeasureHeight, el.id, ...textDeps]);

  if (el.type === 'text') {
    return (
      <div
        ref={innerRef}
        style={{
          width: '100%',
          minHeight: el.fontSize * el.lineHeight,
          fontFamily: el.fontFamily,
          fontSize: el.fontSize,
          fontWeight: el.fontWeight,
          fontStyle: el.fontStyle,
          textDecoration: el.textDecoration === 'none' ? undefined : el.textDecoration,
          textAlign: el.textAlign,
          textTransform: el.textTransform,
          color: el.color,
          backgroundColor: el.backgroundColor !== 'transparent' ? el.backgroundColor : undefined,
          lineHeight: el.lineHeight,
          letterSpacing: `${el.letterSpacing}px`,
          whiteSpace: 'pre-wrap',
          overflowWrap: 'break-word',
          wordBreak: 'break-word',
          textShadow: shadowCss(el.shadow, true),
          margin: 0,
          padding: 0,
          userSelect: 'none',
        }}
      >
        {el.content}
        {children}
      </div>
    );
  }

  if (el.type === 'shape') {
    const filters: string[] = [];
    if (el.blur > 0) filters.push(`blur(${el.blur}px)`);
    const drop = dropShadowFilter(el.shadow);
    if (drop) filters.push(drop);
    return (
      <div style={{ width: '100%', height: '100%', filter: filters.length ? filters.join(' ') : undefined }}>
        <ShapeSvg el={el} />
        {children}
      </div>
    );
  }

  if (el.type === 'image') {
    const filters: string[] = [];
    if (el.brightness !== 100) filters.push(`brightness(${el.brightness}%)`);
    if (el.grayscale > 0) filters.push(`grayscale(${el.grayscale}%)`);
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: el.radius,
          overflow: 'hidden',
          boxShadow: shadowCss(el.shadow),
          filter: filters.length ? filters.join(' ') : undefined,
          background: el.radius > 0 ? undefined : undefined,
        }}
      >
        <img
          src={el.src}
          alt={el.name}
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: el.objectFit, display: 'block', userSelect: 'none' }}
        />
        {children}
      </div>
    );
  }

  const IconComp = ICON_MAP[el.iconName] ?? ICON_MAP.Star;
  const drop = dropShadowFilter(el.shadow);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        filter: drop ?? undefined,
      }}
    >
      <IconComp width="100%" height="100%" color={el.color} strokeWidth={el.strokeWidth} />
      {children}
    </div>
  );
}

export function PageBackgroundLayer({ background, width, height }: { background: PageBackground; width: number; height: number }) {
  const style: React.CSSProperties = { position: 'absolute', inset: 0, width, height, overflow: 'hidden' };
  if (background.type === 'color') {
    return <div style={{ ...style, backgroundColor: background.value }} />;
  }
  if (background.type === 'gradient') {
    return <div style={{ ...style, background: background.value }} />;
  }
  return (
    <div style={style}>
      <img
        src={background.value}
        alt=""
        draggable={false}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
      />
      {background.overlay ? <div style={{ position: 'absolute', inset: 0, background: background.overlay }} /> : null}
    </div>
  );
}

export function StaticDocContent({ doc, width, height }: { doc: { background: PageBackground; elements: EditorElement[] }; width: number; height: number }) {
  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden' }}>
      <PageBackgroundLayer background={doc.background} width={width} height={height} />
      {doc.elements.map((el) =>
        el.hidden ? null : (
          <div
            key={el.id}
            style={{
              position: 'absolute',
              left: el.x,
              top: el.y,
              width: el.width,
              height: el.type === 'text' ? undefined : el.height,
              opacity: el.opacity,
              transform: `rotate(${el.angle}deg)`,
              transformOrigin: 'center center',
            }}
          >
            <ElementContent el={el} />
          </div>
        ),
      )}
    </div>
  );
}
