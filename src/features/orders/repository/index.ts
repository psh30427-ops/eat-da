import { LocalStorageMockAdapter } from './LocalStorageMockAdapter';
import { OrderRepository } from './OrderRepository';
// 백엔드 연동 시 아래 주석을 해제하고 아래 1줄만 교체하면 전체 앱이 REST API로 전환됩니다.
// import { RestApiAdapter } from './RestApiAdapter';

export const orderRepository: OrderRepository = new LocalStorageMockAdapter();
// export const orderRepository: OrderRepository = new RestApiAdapter('/api/v1');

export type { OrderRepository };
export { LocalStorageMockAdapter };
export { RestApiAdapter } from './RestApiAdapter';
