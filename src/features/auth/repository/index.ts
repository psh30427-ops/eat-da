import { AuthRepository } from './AuthRepository';
import { LocalStorageAuthAdapter } from './LocalStorageAuthAdapter';
// 백엔드 인증 API 연동 시 아래 1줄만 교체하면 됩니다.
// import { RestApiAuthAdapter } from './RestApiAuthAdapter';

export const authRepository: AuthRepository = new LocalStorageAuthAdapter();
// export const authRepository: AuthRepository = new RestApiAuthAdapter('/api/v1');

export type { AuthRepository };
export { LocalStorageAuthAdapter };
export { RestApiAuthAdapter } from './RestApiAuthAdapter';
