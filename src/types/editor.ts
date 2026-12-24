export type ElementType = 'text' | 'shape' | 'image' | 'icon';
export type ShapeKind =
  | 'rect'
  | 'pill'
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'hexagon'
  | 'semicircle'
  | 'line';
export type ShadowPreset = 'none' | 'soft' | 'medium' | 'hard' | 'float';

export interface BaseElement {
  id: string;
  type: ElementType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  radius: number;
  shadow: ShadowPreset;
  locked: boolean;
  hidden: boolean;
}

export interface TextElement extends BaseElement {
  type: 'text';
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  textDecoration: 'none' | 'underline' | 'line-through';
  textAlign: 'left' | 'center' | 'right';
  textTransform: 'none' | 'uppercase' | 'lowercase';
  color: string;
  backgroundColor: string;
  lineHeight: number;
  letterSpacing: number;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  blur: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  objectFit: 'cover' | 'contain';
  brightness: number;
  grayscale: number;
}

export interface IconElement extends BaseElement {
  type: 'icon';
  iconName: string;
  color: string;
  strokeWidth: number;
}

export type EditorElement = TextElement | ShapeElement | ImageElement | IconElement;

export interface PageBackground {
  type: 'color' | 'gradient' | 'image';
  value: string;
  overlay: string;
}

export interface EditorDoc {
  name: string;
  width: number;
  height: number;
  background: PageBackground;
  elements: EditorElement[];
}

export interface FormatPreset {
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  category: string;
}

export interface TemplateItem {
  id: string;
  title: string;
  category: 'Posters' | 'Social' | 'Quotes' | 'Tech' | 'Editorial';
  doc: EditorDoc;
}

export type PanelKey =
  | 'templates'
  | 'text'
  | 'elements'
  | 'uploads'
  | 'icons'
  | 'backgrounds'
  | 'layers';

export type AlignAction = 'left' | 'centerX' | 'right' | 'top' | 'middleY' | 'bottom';
export type ReorderAction = 'front' | 'back' | 'forward' | 'backward';
