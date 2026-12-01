import { useEatda } from '@/features/orders/context/EatdaProvider';
import { PICKUP_ZONE_SHORT_LABEL } from '@/features/orders/utils/orderLabels';

export function ProfilePage() {
  const { currentUser, isLoading, openAuthModal, auth } = useEatda();
  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-orange-100 bg-white p-6 dark:bg-[#1E1A17]">
      <h1 className="mb-4 text-2xl font-bold">프로필</h1>
      {isLoading ? <p role="status">프로필을 불러오는 중이에요.</p> : currentUser ? (
        <>
          <h2 className="text-xl font-bold">{currentUser.avatarEmoji} {currentUser.name}</h2>
          <dl className="my-4 grid grid-cols-2 gap-2">
            <dt>학번</dt><dd>{currentUser.studentId}</dd>
            <dt>소속</dt><dd>{currentUser.department}</dd>
            <dt>기본 픽업존</dt><dd>{PICKUP_ZONE_SHORT_LABEL[currentUser.defaultPickupZoneId]}</dd>
            <dt>신뢰도</dt><dd>{currentUser.trustScore}</dd>
          </dl>
          <button type="button" className="primary-btn" onClick={() => void auth.logout()}>로그아웃</button>
        </>
      ) : (
        <>
          <p className="mb-4">로그인하면 내 프로필을 볼 수 있어요.</p>
          <button type="button" className="primary-btn" onClick={() => openAuthModal('login')}>프로필 로그인</button>
        </>
      )}
    </section>
  );
}
