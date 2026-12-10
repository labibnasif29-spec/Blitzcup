import { AppLogo } from './AppLogo';

interface BrandMarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function BrandMark({ size = 'md', className }: BrandMarkProps) {
  return <AppLogo size={size} className={className} />;
}
