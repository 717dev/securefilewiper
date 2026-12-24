export type OperationType =
  | 'ENCRYPT'
  | 'DECRYPT'
  | 'UPLOAD_TEMP'
  | 'SERVER_TEMP_CLEANUP'
  | 'BROWSER_LOGICAL_DELETE'
  | 'DISPOSABLE_OVERWRITE_DEMO'
  | 'HASH_CHECK'
  | 'SANITIZATION_ANALYSIS'
  | 'REPORT_GENERATED';

export type OperationStatus =
  | 'COMPLETED'
  | 'FAILED'
  | 'PARTIALLY_COMPLETED'
  | 'NOT_VERIFIED'
  | 'UNSUPPORTED'
  | 'PENDING';

export type StorageScope =
  | 'LOCAL_DEVICE'
  | 'SERVER_TEMP_STORAGE'
  | 'DOWNLOADED_ENCRYPTED_COPY'
  | 'DISPOSABLE_DEMO';

export type VerificationStatus =
  | 'VERIFIED_AUTH_TAG'
  | 'VERIFIED_BYTES_MATCH'
  | 'VERIFIED_TEMP_REMOVED'
  | 'LOGICAL_ONLY_NOT_PHYSICALLY_VERIFIED'
  | 'NOT_VERIFIED'
  | 'FAILED_VERIFICATION';

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  fullName: string;
  roles: string[];
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInMs: number;
  user: UserProfile;
}

export interface FileOperation {
  id: number;
  operationUuid: string;
  operationType: OperationType;
  storageScope: StorageScope;
  fileDisplayName: string;
  fileExtension?: string;
  mimeType?: string;
  fileSizeBytes: number;
  sha256Hash?: string;
  storageReferenceId?: string;
  status: OperationStatus;
  verificationStatus: VerificationStatus;
  errorCategory?: string;
  resultDetails?: string;
  disposableDemo: boolean;
  tempFileDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: number;
  auditUuid: string;
  operationId?: number;
  operationType: OperationType;
  fileDisplayName?: string;
  fileSizeBytes?: number;
  sha256Hash?: string;
  status: OperationStatus;
  errorCategory?: string;
  resultDetails?: string;
  storageReferenceId?: string;
  createdAt: string;
}

export interface ReportRecord {
  id: number;
  reportUuid: string;
  operationId?: number;
  title: string;
  operationType: OperationType;
  fileDisplayName?: string;
  fileSizeBytes?: number;
  sha256Hash?: string;
  operationStatus: OperationStatus;
  verificationResult: string;
  limitationsSummary: string;
  sanitizationGuidance?: string;
  createdAt: string;
}

export interface DashboardStats {
  totalEncryptionOperations: number;
  totalDecryptionOperations: number;
  totalLogicalDeleteOperations: number;
  totalFailedOperations: number;
  totalPendingOperations: number;
  totalReports: number;
  totalTempUploadsActive: number;
  recentActivity: FileOperation[];
  recentReports: ReportRecord[];
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface SanitizationMethodInfo {
  id: string;
  name: string;
  nistCategory: string;
  summary: string;
  applicableMedia: string[];
  limitations: string[];
  verificationStandard: string;
  webBrowserCapable: boolean;
}

export interface SanitizationAnalyzeRequest {
  deviceCategory: string;
  storageTechnology: string;
  intendedOutcome: string;
  assuranceRequirement: string;
  reportedHardwareCapabilities: string[];
  hasExternalUsbBridge: boolean;
  hardwareEncryptionEnabled: boolean;
}

export interface SanitizationAnalyzeResponse {
  inputSourceLabel: string;
  deviceCategory: string;
  storageTechnology: string;
  nistTargetCategory: string;
  potentiallyApplicableMethods: string[];
  requiredCapabilityChecks: string[];
  knownLimitations: string[];
  verificationRequirements: string[];
  recommendedNextSteps: string[];
  honestyDisclaimer: string;
}

export interface SourceCitation {
  docKey: string;
  title: string;
  sourceName: string;
  sourceVersion: string;
  publicationDate: string;
  sourceUrl: string;
  excerpt: string;
  relevanceScore: number;
}

export interface AiChatResponse {
  answer: string;
  mode: string;
  evidenceSufficient: boolean;
  advisoryNotice: string;
  citations: SourceCitation[];
  modelUsed: string;
}

export interface RagSourceSummary {
  docKey: string;
  title: string;
  sourceName: string;
  sourceVersion: string;
  publicationDate: string;
  sourceUrl: string;
  category: string;
  chunkCount: number;
  indexedMode: string;
}
