import { Badge } from './badge';

const statusConfig = {
  // Vehicle statuses
  AVAILABLE: { variant: 'success', label: 'Available' },
  ON_TRIP: { variant: 'info', label: 'On Trip' },
  IN_SHOP: { variant: 'warning', label: 'In Shop' },
  RETIRED: { variant: 'secondary', label: 'Retired' },
  // Driver statuses
  ON_DUTY: { variant: 'success', label: 'On Duty' },
  OFF_DUTY: { variant: 'secondary', label: 'Off Duty' },
  SUSPENDED: { variant: 'danger', label: 'Suspended' },
  // Trip statuses
  DRAFT: { variant: 'secondary', label: 'Draft' },
  DISPATCHED: { variant: 'info', label: 'Dispatched' },
  IN_PROGRESS: { variant: 'info', label: 'In Progress' },
  COMPLETED: { variant: 'success', label: 'Completed' },
  CANCELLED: { variant: 'danger', label: 'Cancelled' },
  // Maintenance statuses
  pending: { variant: 'warning', label: 'Pending' },
  in_progress: { variant: 'info', label: 'In Progress' },
  completed: { variant: 'success', label: 'Completed' },
};

function StatusBadge({ status }) {
  const config = statusConfig[status] || { variant: 'outline', label: status };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

export { StatusBadge };
