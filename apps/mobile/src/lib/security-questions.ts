import { createSecurityQuestionsApi } from '@educard/shared';

import { apiClient } from '@/api/client';
import { nativeLoginEncryptor } from '@/lib/login-encryptor';

export const securityQuestionsApi = createSecurityQuestionsApi(
  apiClient,
  nativeLoginEncryptor,
);
