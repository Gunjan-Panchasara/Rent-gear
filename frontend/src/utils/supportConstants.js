export const TICKET_STATUSES = ['open', 'assigned', 'in_progress', 'resolved', 'closed'];

export const TICKET_STATUS_STYLES = {
  open: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  resolved: 'bg-green-50 text-green-700 border-green-200',
  closed: 'bg-gray-100 text-gray-600 border-gray-200',
};

export const TICKET_PRIORITY_MAP = {
  low: { label: 'Low', cls: 'text-gray-500' },
  medium: { label: 'Medium', cls: 'text-yellow-600' },
  high: { label: 'High', cls: 'text-orange-600' },
  urgent: { label: 'Urgent', cls: 'text-red-600 font-semibold' },
};

export const TICKET_TYPES = [
  { value: 'dispute', label: 'Dispute' },
  { value: 'damage_claim', label: 'Damage Claim' },
  { value: 'payment_issue', label: 'Payment Issue' },
  { value: 'cancellation', label: 'Cancellation' },
  { value: 'general', label: 'General' },
];

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];
