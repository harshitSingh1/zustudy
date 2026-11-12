import {
  BookOpen,
  Brain,
  Briefcase,
  Calculator,
  Compass,
  FolderKanban,
  Globe,
  GraduationCap,
  Landmark,
  Laptop,
  Newspaper,
  Rocket,
  School,
  Target,
  Trophy,
  Zap,
  type LucideProps,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  calculator: Calculator,
  brain: Brain,
  briefcase: Briefcase,
  'book-open': BookOpen,
  globe: Globe,
  landmark: Landmark,
  newspaper: Newspaper,
  laptop: Laptop,
  zap: Zap,
  'graduation-cap': GraduationCap,
  school: School,
  target: Target,
  compass: Compass,
  trophy: Trophy,
  rocket: Rocket,
  spark: Zap,
};

interface OnboardingIconProps extends LucideProps {
  iconKey: string;
}

export function OnboardingIcon({ iconKey, ...rest }: OnboardingIconProps) {
  const IconComponent = ICON_MAP[iconKey] ?? FolderKanban;
  return <IconComponent aria-hidden="true" {...rest} />;
}
