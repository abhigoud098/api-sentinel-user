// Browser client. Create one instance per signed-in session, never a shared SSR singleton.
export type Session = {
  expiresIn: number;
  type: 'user' | 'admin';
};
export type Success = { status: 'success' };
export type Contact =
  | { email: string; mobile?: string }
  | { email?: string; mobile: string };
export type CodeResult = Partial<
  Record<
    'email' | 'mobile',
    {
      sentAt: string;
      timeout: number;
      attempt: number;
      maxAttempt: number;
    }
  >
>;
export type Registration = {
  firstname: string;
  lastname: string;
  email: string;
  country: string;
  password: string;
  emailVerificationCode: string;
  dialCode?: string;
  mobile?: string;
  mobileVerificationCode?: string;
};
export type Admin = {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  profileImage: string | null;
  status: 'Active';
  createdAt: string;
  updatedAt: string;
};
export type User = Omit<Admin, 'status'> & {
  username: string | null;
  dialCode: string | null;
  mobile: string | null;
  country: string | null;
  status: 'Active' | 'Blocked';
  isVerified: boolean;
};
export type AdminEdit = Partial<
  Pick<Admin, 'firstname' | 'lastname' | 'email'>
>;
export type UserEdit = AdminEdit & {
  username?: string;
  dialCode?: string;
  mobile?: string;
  country?: string;
};
export const monitorEnvironments = [
  'Production',
  'Staging',
  'Development',
  'Testing',
] as const;
export const monitorTypes = [
  'REST API',
  'GraphQL',
  'Website',
  'Other',
] as const;
export type MonitorDetails = {
  environment: (typeof monitorEnvironments)[number];
  type: (typeof monitorTypes)[number];
  tags: string[];
  description: string | null;
};
export type AlertSettings = {
  emailEnabled: boolean;
  notifyOnDown: boolean;
  notifyOnRecovery: boolean;
};
export type MonitorInput = Partial<MonitorDetails> & {
  name: string;
  url: string;
  method?: 'GET' | 'HEAD';
  intervalSeconds?: number;
  timeoutMs?: number;
  expectedStatusMin?: number;
  expectedStatusMax?: number;
  failureThreshold?: number;
  alertsEnabled?: boolean;
};
export type Monitor = Omit<Required<MonitorInput>, 'alertsEnabled'> & {
  alertsEnabled?: boolean;
  id: number;
  userId: number;
  consecutiveFailures: number;
  isActive: boolean;
  status: 'PENDING' | 'UP' | 'DOWN';
  lastCheckedAt: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  nextCheckAt: string;
  createdAt: string;
  updatedAt: string;
};
export type Check = {
  id: number;
  monitorId: number;
  success: boolean;
  statusCode: number | null;
  responseTimeMs: number | null;
  checkedAt: string;
  errorMessage: string | null;
  errorType:
    | 'UNEXPECTED_STATUS'
    | 'TIMEOUT'
    | 'DNS_ERROR'
    | 'TLS_ERROR'
    | 'NETWORK_ERROR'
    | 'BLOCKED_URL'
    | null;
};
export type Upload = {
  url: string;
  meta: {
    originalname: string;
    filename: string;
    mimetype: string;
    size: number;
  };
};
export type ImageResult = { profileImage: string | null };
export type PasswordChange = { oldPassword: string; newPassword: string };
export type Readiness = { status: 'ready' | 'not_ready'; timestamp: string };

export type AnalyticsRange = '24h' | '7d' | '30d';
type Metrics = {
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  uptimePercent: number | null;
  averageLatencyMs: number | null;
  p95LatencyMs: number | null;
};
export type MonitorAnalytics = Metrics & {
  range: AnalyticsRange;
  bucketSize: 'hour' | 'day';
  buckets: (Metrics & { start: string; end: string })[];
};

export type Incident = {
  id: number;
  monitorId: number;
  status: 'OPEN' | 'RESOLVED';
  startedAt: string;
  durationSeconds: number | null;

  resolvedAt: string | null;
  resolvedByCheckId: number | null;
  failureCount: number;
  lastErrorType: Check['errorType'];
  createdAt: string;
  updatedAt: string;
};
export type IncidentAnalysis = {
  id: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  summary: string | null;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  possibleCauses: string[] | null;
  investigationSteps: string[] | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};
export type IncidentDetail = Incident & {
  latestAnalysis: IncidentAnalysis | null;
  events: {
    type: 'OPENED' | 'CHECK_FAILED' | 'RECOVERED';
    timestamp: string;
    checkId?: number | null;
    statusCode?: number | null;
    responseTimeMs?: number | null;
    errorType?: Check['errorType'];
  }[];
};
