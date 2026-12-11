export type PublicPdfDownload = {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  paymentId: string;
  amount: number;
  currency: string;
  downloadDate: number;
  lastDownloadedAt: number | null;
  downloadCount: number;
  classificationData: Record<string, unknown>;
  projectData: Record<string, unknown> | null;
  projectInformation: Record<string, unknown> | null;
  pdfFileName: string;
  pdfUrl: string | null;
  pdfSizeBytes: number;
  isActive: boolean;
  status: string;
  expiresAt: number | null;
  createdAt: number;
  updatedAt: number | null;
};

export type PublicPdfDownloadList = {
  items: PublicPdfDownload[];
  total: number;
};

export type PublicPdfDownloadStats = {
  totalPdfs: number;
  totalAmountSpent: number;
  totalDownloads: number;
  lastDownload: number | null;
};
