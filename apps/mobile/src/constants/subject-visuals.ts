import {
  BookOpen,
  Brain,
  Calculator,
  FlaskConical,
  type LucideIcon,
  Music,
  NotebookPen,
  School,
  Star,
  Trophy,
  UtensilsCrossed,
} from 'lucide-react-native';
import type { ImageSourcePropType } from 'react-native';

import { getSubjectColor } from '@educard/shared';

type SubjectCategory =
  | 'math'
  | 'science'
  | 'physics'
  | 'chemistry'
  | 'english'
  | 'hindi'
  | 'kannada'
  | 'tamil'
  | 'telugu'
  | 'social'
  | 'sports'
  | 'music'
  | 'lunch'
  | 'lab'
  | 'library'
  | 'default';

export interface SubjectVisual {
  accent: string;
  soft: string;
  text: string;
  icon: LucideIcon;
  image?: ImageSourcePropType;
  /** False when the subject fell back to the generic palette. */
  matched: boolean;
}

/** Subject pictures come from the folder the web app uses too (`apps/assets`), as 256×256 WebP. */
const SUBJECT_IMAGES: Partial<Record<SubjectCategory, ImageSourcePropType>> = {
  math: require('../../../assets/images/subjects/MATH.webp') as ImageSourcePropType,
  science:
    require('../../../assets/images/subjects/SCI.webp') as ImageSourcePropType,
  physics:
    require('../../../assets/images/subjects/PHY.webp') as ImageSourcePropType,
  chemistry:
    require('../../../assets/images/subjects/CHEM.webp') as ImageSourcePropType,
  english:
    require('../../../assets/images/subjects/ENG.webp') as ImageSourcePropType,
  hindi:
    require('../../../assets/images/subjects/HIN.webp') as ImageSourcePropType,
  kannada:
    require('../../../assets/images/subjects/KAN.webp') as ImageSourcePropType,
  tamil:
    require('../../../assets/images/subjects/TAM.webp') as ImageSourcePropType,
  telugu:
    require('../../../assets/images/subjects/TEL.webp') as ImageSourcePropType,
  social:
    require('../../../assets/images/subjects/SST.webp') as ImageSourcePropType,
  lab: require('../../../assets/images/subjects/LAB.webp') as ImageSourcePropType,
  library:
    require('../../../assets/images/subjects/LIB.webp') as ImageSourcePropType,
};

const SUBJECT_VISUALS: Record<
  SubjectCategory,
  Omit<SubjectVisual, 'matched'>
> = {
  math: {
    accent: '#2563eb',
    soft: '#dbeafe',
    text: '#1d4ed8',
    icon: Calculator,
    image: SUBJECT_IMAGES.math,
  },
  science: {
    accent: '#16a34a',
    soft: '#dcfce7',
    text: '#15803d',
    icon: Brain,
    image: SUBJECT_IMAGES.science,
  },
  physics: {
    accent: '#0284c7',
    soft: '#e0f2fe',
    text: '#0369a1',
    icon: Brain,
    image: SUBJECT_IMAGES.physics,
  },
  chemistry: {
    accent: '#059669',
    soft: '#d1fae5',
    text: '#047857',
    icon: FlaskConical,
    image: SUBJECT_IMAGES.chemistry,
  },
  english: {
    accent: '#7c3aed',
    soft: '#ede9fe',
    text: '#6d28d9',
    icon: NotebookPen,
    image: SUBJECT_IMAGES.english,
  },
  hindi: {
    accent: '#d97706',
    soft: '#fef3c7',
    text: '#b45309',
    icon: NotebookPen,
    image: SUBJECT_IMAGES.hindi,
  },
  kannada: {
    accent: '#e11d48',
    soft: '#ffe4e6',
    text: '#be123c',
    icon: NotebookPen,
    image: SUBJECT_IMAGES.kannada,
  },
  tamil: {
    accent: '#c026d3',
    soft: '#fae8ff',
    text: '#a21caf',
    icon: NotebookPen,
    image: SUBJECT_IMAGES.tamil,
  },
  telugu: {
    accent: '#0d9488',
    soft: '#ccfbf1',
    text: '#0f766e',
    icon: NotebookPen,
    image: SUBJECT_IMAGES.telugu,
  },
  social: {
    accent: '#db2777',
    soft: '#fce7f3',
    text: '#be185d',
    icon: School,
    image: SUBJECT_IMAGES.social,
  },
  sports: {
    accent: '#dc2626',
    soft: '#fee2e2',
    text: '#b91c1c',
    icon: Trophy,
  },
  music: {
    accent: '#9333ea',
    soft: '#f3e8ff',
    text: '#7e22ce',
    icon: Music,
  },
  lunch: {
    accent: '#ea580c',
    soft: '#ffedd5',
    text: '#c2410c',
    icon: UtensilsCrossed,
  },
  lab: {
    accent: '#0891b2',
    soft: '#cffafe',
    text: '#0e7490',
    icon: FlaskConical,
    image: SUBJECT_IMAGES.lab,
  },
  library: {
    accent: '#f59e0b',
    soft: '#fef3c7',
    text: '#b45309',
    icon: BookOpen,
    image: SUBJECT_IMAGES.library,
  },
  default: {
    accent: '#4f46e5',
    soft: '#e0e7ff',
    text: '#4338ca',
    icon: Star,
  },
};

// Checked in order; the first match wins. Mirrors apps/web/src/lib/subject-image.ts
// matching order.
const CATEGORY_RULES: readonly {
  category: SubjectCategory;
  matches: (name: string) => boolean;
}[] = [
  { category: 'lab', matches: name => /lab|practical/.test(name) },
  { category: 'english', matches: name => /english|grammar/.test(name) },
  {
    category: 'math',
    matches: name => /math|algebra|geometry|trigonometry/.test(name),
  },
  {
    category: 'social',
    matches: name => /social|history|geography|civics|economics|sst/.test(name),
  },
  { category: 'physics', matches: name => name.includes('physics') },
  { category: 'chemistry', matches: name => name.includes('chem') },
  { category: 'hindi', matches: name => name.includes('hindi') },
  { category: 'kannada', matches: name => name.includes('kannada') },
  { category: 'telugu', matches: name => name.includes('telugu') },
  { category: 'tamil', matches: name => name.includes('tamil') },
  { category: 'library', matches: name => /library|reading/.test(name) },
  {
    category: 'sports',
    matches: name => /sport|physical|game|^pt$|\bpt\b/.test(name),
  },
  { category: 'music', matches: name => /music|dance|art/.test(name) },
  { category: 'lunch', matches: name => /lunch|meal|food|break/.test(name) },
  { category: 'science', matches: name => /biology|evs/.test(name) },
  // "Computer Science" and "Political Science" are not the science visual.
  {
    category: 'science',
    matches: name =>
      name.includes('science') && !/computer|political/.test(name),
  },
];

function resolveCategory(subjectName?: string | null): SubjectCategory {
  const name = (subjectName ?? '').toLowerCase().trim();
  return CATEGORY_RULES.find(rule => rule.matches(name))?.category ?? 'default';
}

/** Unmatched subjects stay visually distinct using the shared palette. */
export function getSubjectVisual(subjectName?: string | null): SubjectVisual {
  const category = resolveCategory(subjectName);
  const visual = SUBJECT_VISUALS[category];
  if (category !== 'default') {
    return { ...visual, matched: true };
  }

  const palette = getSubjectColor(subjectName || 'Class');
  return {
    ...visual,
    accent: palette.hex,
    soft: palette.light,
    text: palette.hex,
    matched: false,
  };
}
