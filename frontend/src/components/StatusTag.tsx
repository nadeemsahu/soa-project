import { Token } from '@astryxdesign/core/Token';

interface StatusTagProps {
  status: string;
  size?: 'sm' | 'md';
}

export function StatusTag({ status, size = 'sm' }: StatusTagProps) {
  const normalized = status.toUpperCase();

  let color: 'green' | 'orange' | 'red' | 'blue' | 'purple' | 'gray' = 'gray';
  if (
    normalized === 'PAID' ||
    normalized === 'COMPLETED' ||
    normalized === 'ACTIVE' ||
    normalized === 'UP' ||
    normalized === 'VERIFIED' ||
    normalized.includes('SYNCHRONIZED')
  ) {
    color = 'green';
  } else if (
    normalized === 'PENDING' ||
    normalized === 'UPCOMING' ||
    normalized.includes('FALLBACK') ||
    normalized.includes('KAFKA')
  ) {
    color = 'orange';
  } else if (
    normalized === 'CANCELLED' ||
    normalized === 'DOWN' ||
    normalized === 'UNREGISTERED' ||
    normalized === 'ERROR'
  ) {
    color = 'red';
  } else if (normalized.includes('DOCTOR') || normalized.includes('ADMIN')) {
    color = 'purple';
  } else if (normalized.includes('PATIENT') || normalized.includes('BILLING')) {
    color = 'blue';
  }

  return <Token label={status} color={color} size={size} />;
}
