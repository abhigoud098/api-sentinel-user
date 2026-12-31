import type {
  IAuthForgotPasswordReq,
  IAuthForgotPasswordRes,
  IAuthLoginReq,
  IAuthLoginRes,
  IAuthResetPasswordReq,
  IAuthResetPasswordRes,
  IAuthSendCodeReq,
  IAuthSendCodeRes,
  IAuthSignupReq,
  IAuthSignupRes,
} from '@/interface';
import { request } from './sentinel';

export const authLoginApi = (data: IAuthLoginReq): Promise<IAuthLoginRes> =>
  request<IAuthLoginRes>('POST', '/auth/login', { data });

export const authSignupApi = (data: IAuthSignupReq): Promise<IAuthSignupRes> =>
  request<IAuthSignupRes>('POST', '/auth/register', { data });

export const authSendCodeApi = (
  data: IAuthSendCodeReq
): Promise<IAuthSendCodeRes> =>
  request<IAuthSendCodeRes>('POST', '/auth/send-code', { data });

export const authForgotPasswordApi = (
  data: IAuthForgotPasswordReq
): Promise<IAuthForgotPasswordRes> =>
  request<IAuthForgotPasswordRes>('POST', '/auth/forgot-password', { data });

export const authResetPasswordApi = (
  data: IAuthResetPasswordReq
): Promise<IAuthResetPasswordRes> =>
  request<IAuthResetPasswordRes>('POST', '/auth/reset-password', { data });

export const authLogoutApi = (): Promise<{ status: 'success' }> =>
  request<{ status: 'success' }>('POST', '/auth/session/logout');
