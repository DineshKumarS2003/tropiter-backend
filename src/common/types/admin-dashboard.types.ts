export type PublicAdminUserListItem = {
  userId: string;
  email: string;
  name: string;
  phoneNumber: string;
  courseIds: string[];
  deviceType: string | null;
  country: string;
};

export type PublicAdminUserDetail = {
  userId: string;
  email: string;
  name: string;
  phoneNumber: string;
  role: string;
  courseIds: string[];
  country: string;
  deviceType: string | null;
  institution: string;
  programme: string;
  occupation: string;
  experienceLevel: string;
  areasOfInterest: string[];
  professionalMembership: string;
  identificationNumber: string | null;
  lastLoginAt: number | null;
  lastActiveAt: number | null;
  createdAt: number;
};

export type PublicPayment = {
  id: string;
  userId: string | null;
  transactionId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  paymentType: string;
  paymentMode: string;
  amount: number;
  currency: string;
  platform: string;
  status: string;
  orderId: string | null;
  pdfDownloadId: string | null;
  timestamp: number;
  isPaymentReceiptSent: boolean;
  paymentReceiptSentAt: number | null;
};

export type PublicAdminNotification = {
  id: string;
  eventType: string;
  action: string;
  message: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  entityId: string | null;
  entityName: string;
  entityType: string;
  metadata: Record<string, unknown>;
  priority: string;
  source: string;
  status: string | null;
  isRead: boolean;
  readAt: number | null;
  createdAt: number;
  updatedAt: number | null;
};

export type PublicStudentNotification = {
  id: string;
  userId: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  isRead: boolean;
  createdAt: number;
};
