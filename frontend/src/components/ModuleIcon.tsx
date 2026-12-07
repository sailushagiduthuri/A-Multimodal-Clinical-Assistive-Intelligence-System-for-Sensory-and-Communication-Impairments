import { Ear, Eye, Hand, ShieldAlert } from 'lucide-react-native';
import React from 'react';

import { ModuleId } from '@/types/module';

interface ModuleIconProps {
  moduleId: ModuleId;
  size?: number;
  color: string;
}

export function ModuleIcon({ moduleId, size = 24, color }: ModuleIconProps) {
  switch (moduleId) {
    case 'vision':
      return <Eye size={size} color={color} strokeWidth={2.2} />;
    case 'hearing':
      return <Ear size={size} color={color} strokeWidth={2.2} />;
    case 'sign':
      return <Hand size={size} color={color} strokeWidth={2.2} />;
    case 'safety':
      return <ShieldAlert size={size} color={color} strokeWidth={2.2} />;
  }
}
