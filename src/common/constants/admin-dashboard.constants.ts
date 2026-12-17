export const DEFAULT_CURRENCY = 'MYR';
export const ADMIN_NOTIFICATION_PAGE_SIZE = 25;
export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
export const DASHBOARD_RECENT_PAYMENTS_LIMIT = 5;
export const DASHBOARD_COURSES_OVERVIEW_LIMIT = 10;
export const DEFAULT_WAU_TREND_WEEKS = 8;

export const ADMIN_EVENT_TYPES = [
  'donation',
  'download',
  'other',
] as const;

export type AdminClientEventType = (typeof ADMIN_EVENT_TYPES)[number];

export const NEST_EVENT_TYPES = [
  'course_purchase',
  'payment_success',
  'certificate_issued',
] as const;

export const FCM_PLATFORMS = ['android', 'ios'] as const;

export const BULK_ENROLL_MODES = ['add', 'remove', 'add_to_all'] as const;

export const USER_ENROLLED_FILTERS = [
  'all',
  'enrolled',
  'not_enrolled',
] as const;
