export type UserRole =
  | "SUPER_ADMIN"
  | "INSTITUTION_ADMIN"
  | "DEPARTMENT_ADMIN"
  | "FACULTY"
  | "STUDENT";

export type AccountStatus = "ACTIVE" | "INACTIVE";
export type EntityStatus = "ACTIVE" | "INACTIVE";
export type CourseDuration = "1" | "2" | "3" | "4" | "5";
export type ManagedUserRole = "DEPARTMENT_ADMIN" | "FACULTY" | "STUDENT";
export type RepositoryPermissionLevel = "READ_ONLY" | "READ_WRITE" | "REVIEW";

export type SubmissionStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "RETURNED"
  | "EVALUATED";

export type SubmissionAction =
  | "SUBMIT"
  | "WITHDRAW"
  | "BEGIN_REVIEW"
  | "RETURN"
  | "EVALUATE"
  | "REDRAFT";

export type AuditEvent = "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "FAILURE";

export interface ApiResponse<T = unknown> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
}

export interface ApiErrorIssue {
  code?: string;
  message: string;
  path?: (string | number)[];
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors: ApiErrorIssue[] | null;
  stack?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
  institutionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionData {
  user: AuthUser;
  accessToken: string;
  csrfToken: string;
}

export interface HealthData {
  service: string;
  status: string;
}

export interface InstitutionRegistrationPayload {
  name: string;
  email: string;
  website?: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2?: string;
  district: string;
  state: string;
  postalCode: string;
}

export interface Institution {
  id: string;
  name: string;
  email: string;
  website: string | null;
  phoneNumber: string;
  addressLine1: string;
  addressLine2: string | null;
  district: string;
  state: string;
  postalCode: string;
  status: EntityStatus;
  createdAt: string;
  updatedAt: string;
}

export interface InstitutionVerification {
  id: string;
  institutionId: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  description: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  institution?: Institution;
}

export interface Department {
  id: string;
  name: string;
  courseDuration: CourseDuration;
  status: EntityStatus;
  institutionId: string;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Batch {
  id: string;
  departmentId: string;
  startingYear: number;
  endingYear: number;
  createdAt: string;
  updatedAt: string;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: ManagedUserRole;
  accountStatus: AccountStatus;
  institutionId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Repository {
  id: string;
  name: string;
  description: string | null;
  departmentId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface RepositoryPermission {
  id: string;
  repositoryId: string;
  userId: string;
  permission: RepositoryPermissionLevel;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  repositoryId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface FolderItem {
  id: string;
  name: string;
  repositoryId: string | null;
  projectId: string | null;
  parentFolderId: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface FileItem {
  id: string;
  name: string;
  type: string;
  repositoryId: string | null;
  projectId: string | null;
  folderId: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Submission {
  id: string;
  projectId: string;
  submittedBy: string;
  status: SubmissionStatus;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  submissionId: string;
  reviewedBy: string;
  score: number;
  maxScore: number;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  createdBy: string | null;
  targetType: "PLATFORM" | "INSTITUTION" | "DEPARTMENT" | "DIRECT";
  departmentId: string | null;
  institutionId: string | null;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  resourceLink: string | null;
  readAt: string | null;
}

export interface NotificationFeedData {
  notifications: NotificationItem[];
  nextCursor: string | null;
}

export interface CreateNotificationPayload {
  title: string;
  description: string;
  resourceLink?: string | null;
  targetType: "PLATFORM" | "INSTITUTION" | "DEPARTMENT";
  institutionId?: string | null;
  departmentId?: string | null;
}

export interface AuditLogRecord {
  id: string;
  event: AuditEvent;
  userId: string | null;
  institutionId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLogPageData {
  records: AuditLogRecord[];
  pageInfo: {
    hasNextPage: boolean;
    nextCursor: string | null;
    count: number;
  };
}
