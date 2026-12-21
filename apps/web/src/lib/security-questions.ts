import { createSecurityQuestionsApi } from '@educard/shared';
import api from '@/lib/api';
import { webLoginEncryptor } from '@/lib/login-encryptor';

export const securityQuestionsApi = createSecurityQuestionsApi(api, webLoginEncryptor);
