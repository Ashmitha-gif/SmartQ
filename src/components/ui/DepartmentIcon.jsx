import React from 'react';
import {
  Baby,
  Bone,
  Brain,
  HeartPulse,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

const ICON_MAP = {
  HeartPulse,
  Bone,
  Stethoscope,
  Baby,
  Sparkles,
  Brain,
};

export function DepartmentIcon({ name, className = 'h-5 w-5' }) {
  const Icon = ICON_MAP[name] || Stethoscope;
  return <Icon className={className} />;
}
