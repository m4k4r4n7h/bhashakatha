import type { ComparisonStatus } from '../types';

interface StatusBadgeProps {
  status: ComparisonStatus;
}

const labels: Record<ComparisonStatus, string> = {
  ALIGNED: 'ALIGNED',
  DISCREPANCY: 'DISCREPANCY',
  NEEDS_CLARIFICATION: 'UNVERIFIED / NEEDS CLARIFICATION'
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const className = status === 'ALIGNED' ? 'badge badge-green' : status === 'DISCREPANCY' ? 'badge badge-red' : 'badge badge-amber';
  return <span className={className}>{labels[status]}</span>;
}
