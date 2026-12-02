import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { floorTo10 } from '@/domain/settlement'
import { isPotCapacity, POT_CAPACITIES, POT_PICKUP_ZONES } from '@/domain/potPolicy'
import { useEatda } from '@/features/orders/context/EatdaProvider'
import { defaultSchedule, formatSchedule, parseSeoulDateTime, seoulDateTime } from '@/domain/pickupTime'
import { Search, Plus, MapPin, Clock3, Users, ArrowLeft, X, Utensils, ChevronRight, SlidersHorizontal, CheckCircle2 } from 'lucide-react'
import { categories, pickupPlaces } from './seedPots'
import { getPot, getPots, createPot, joinPot, isPotOpen, linkPotToOrder } from './potRepository'
import { ORDER_TYPE_LABEL } from '@/features/orders/utils/orderLabels'
import TeamRecommendations from '@/features/recommendation/TeamRecommendations'

const money = (n) => `${Number(n).toLocaleString('ko-KR')}원`

const emptyForm = () => ({
  store: '', menu: '', category: '한식', type: '따로 먹기', orderType: 'INDIVIDUAL',
  place: '일송기념도서관', maxPeople: 4, minOrder: 18000, currentAmount: 0,
  foodPrice: 0, deliveryFee: 0, serviceFee: 0, description: '',
  ...defaultSchedule(),
})

const teamPlaces = { '기숙사': '기숙사 1관' }

function PotDiscoveryPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { orders, actions, virtualNow, currentUser, openAuthModal } = useEatda()
  const [creatingOrder, setCreatingOrder] = useState(false)
  const [pots, setPots] = useState([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('전체')
  const [place, setPlace] = useState('전체 장소')
  const [type, setType] = useState('전체')
  const [sort, setSort] = useState('마감 임박순')
  const [selected, setSelected] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [joinMenu, setJoinMenu] = useState('')
  const [joinPrice, setJoinPrice] = useState('')

  useEffect(() => {
    setJoinMenu('')
    setJoinPrice('')
  }, [selected?.id])

  async function refresh() {
    const data = await getPots()
    setPots(data)
    if (selected) setSelected(data.find((p) => p.id === selected.id) || null)
  }
  useEffect(() => {
    let active = true
    getPots().then(data => {
      if (!active) return
      setPots(data)
      const state = location.state
      if (state?.openCreate || state?.recruitment || state?.potId) {
        navigate(location.pathname, { replace: true, state: null })
      }
      if (state?.openCreate) {
        setSelected(null)
        setShowCreate(true)
        if (!currentUser) openAuthModal('login')
      }
      if (state?.potId) setSelected(data.find(pot => String(pot.id) === state.potId) ?? null)
      if (state?.recruitment && isPotCapacity(state.recruitment.people)) {
        const draft = state.recruitment
        const initial = emptyForm()
        const place = teamPlaces[draft.pickupZone] ?? draft.pickupZone
        setForm({
          ...initial,
          menu: draft.menu ?? '',
          type: draft.mealStyle === '같이 먹어요' ? '같이 먹기' : '따로 먹기',
          place: pickupPlaces.includes(place) ? place : initial.place,
          maxPeople: draft.people,
          deadline: seoulDateTime(parseSeoulDateTime(draft.pickupTime) - 20 * 60_000),
          pickupTime: draft.pickupTime,
          description: draft.description,
        })
        setSelected(null)
        setShowCreate(true)
      }
    })
    return () => { active = false }
  }, [location.state])

  const filtered = useMemo(() => {
    let result = pots.filter((p) => {
      const textMatch = `${p.store} ${p.menu} ${p.place} ${p.host}`.toLowerCase().includes(query.toLowerCase())
      return textMatch &&
        (category === '전체' || p.category === category) &&
        (place === '전체 장소' || p.place === place) &&
        (type === '전체' || p.type === type) &&
        isPotOpen(p)
    })
    if (sort === '마감 임박순') result = [...result].sort((a, b) => a.deadline.localeCompare(b.deadline))
    if (sort === '인원 적은 순') result = [...result].sort((a, b) => a.people - b.people)
    return result
  }, [pots, query, category, place, type, sort])

  const updateForm = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))
  const notify = (message) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2600)
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!currentUser) return openAuthModal('login')
    if (!form.store.trim() || !form.menu.trim()) return notify('가게 이름과 메뉴를 입력해 주세요.')
    try {
      const created = await createPot(form, currentUser)
      await refresh()
      setShowCreate(false)
      setForm(emptyForm())
      setSelected(created)
      notify('새로운 팟을 만들었어요!')
    } catch (error) {
      notify(error.message)
    }
  }

  async function handleJoin(id) {
    if (!currentUser) return openAuthModal('login')
    try {
      const updated = await joinPot(id, currentUser, { menu: joinMenu, foodPrice: Number(joinPrice) })
      await refresh()
      setSelected(updated)
      notify('팟 참여가 완료됐어요!')
    } catch (error) {
      notify(error.message)
    }
  }

  async function openOrderDemo(pot) {
    const sourcePotId = String(pot.id)
    const existingId = orders.find(order => order.sourcePotId === sourcePotId)?.id ?? pot.orderId
    if (existingId) return navigate('/orders/' + existingId)
    if (creatingOrder || !currentUser) return

    setCreatingOrder(true)
    try {
      const latest = await getPot(pot.id)
      if (!latest || latest.hostId !== currentUser.id) {
        return notify('팟장만 주문을 시작할 수 있어요.')
      }
      if (latest.orderId) return navigate('/orders/' + latest.orderId)
      if (latest.participants.length < 2) return notify('두 명 이상 참여하면 주문을 시작할 수 있어요.')

      const isShared = latest.orderType === 'FOOD_SHARE'
      if (!isShared && latest.currentAmount < latest.minOrder) {
        return notify('최소 주문 금액을 채운 뒤 주문을 시작해 주세요.')
      }
      const menuItems = [{ id: sourcePotId + '-menu', name: latest.menu, price: latest.foodPrice, quantity: 1 }]
      const recruitMinutes = Math.max(5, Math.floor((parseSeoulDateTime(latest.deadline) - virtualNow.getTime()) / 60_000))
      const result = await actions.createOrder({
        sourcePotId,
        title: latest.menu,
        storeName: latest.store,
        storeCategory: latest.category,
        orderType: latest.orderType || 'INDIVIDUAL',
        sharedTotalFoodAmount: isShared ? latest.foodPrice * latest.participants.length : undefined,
        recruitDeadlineAt: new Date(parseSeoulDateTime(latest.deadline)).toISOString(),
        plannedPickupAt: new Date(parseSeoulDateTime(latest.pickupTime)).toISOString(),
        pickupZoneId: POT_PICKUP_ZONES[latest.place],
        totalDeliveryFee: latest.deliveryFee,
        soloDeliveryFee: latest.deliveryFee,
        platformFeePerPerson: latest.serviceFee,
        minOrderAmount: latest.minOrder,
        targetParticipantCount: latest.participants.length,
        recruitMinutes,
        leaderItems: menuItems,
        initialParticipants: latest.participants
          .filter(participant => participant.userId !== latest.hostId)
          .map(participant => ({ ...participant, items: isShared ? [] : [{
            id: sourcePotId + '-' + participant.userId,
            name: participant.menu || latest.menu,
            price: participant.foodPrice || latest.foodPrice,
            quantity: 1,
          }] })),
      })
      if (result) {
        linkPotToOrder(latest.id, result.order.id)
        if (result.order.status === 'RECRUITING') await actions.closeRecruitment(result.order.id)
        navigate('/orders/' + result.order.id)
      }
    } catch (error) {
      notify(error.message)
    } finally {
      setCreatingOrder(false)
    }
  }


  const progress = (pot) => Math.min(100, Math.round((pot.currentAmount / pot.minOrder) * 100))

  const isMember = selected?.participants?.some(participant => participant.userId === currentUser?.id)
  const orderStarted = selected && (selected.orderId || orders.some(order => order.sourcePotId === String(selected.id)))

  return (
    <div className={selected ? "pot-app" : "pot-app pot-home"}>
      <div className="main">
        {selected ? (
          <section className="detail-page">
            <button className="back-btn" onClick={() => setSelected(null)}><ArrowLeft size={17}/> 목록으로</button>
            <div className="detail-card">
              <div className={`detail-visual ${selected.color || 'lavender'}`}><span>{selected.emoji}</span><label>{selected.status}</label></div>
              <div className="detail-content">
                <div className="eyebrow">{selected.category} · {selected.type} · {ORDER_TYPE_LABEL[selected.orderType || 'INDIVIDUAL']}</div>
                <h1>{selected.store}</h1><p className="muted">{selected.menu}</p>
                <div className="detail-stats">
                  <div><Users/><b>{selected.people}/{selected.maxPeople}명</b><small>현재 참여 인원</small></div>
                  <div><Clock3/><b>{formatSchedule(selected.deadline)}</b><small>모집 마감</small></div>
                  <div><MapPin/><b>{selected.place}</b><small>픽업 장소</small></div>
                </div>
                <div className="progress-heading"><b>최소 주문 금액 달성 현황</b><strong>{money(selected.currentAmount)} <span>/ {money(selected.minOrder)}</span></strong></div>
                <div className="progress-track"><div style={{ width: `${progress(selected)}%` }}/></div>
                <p className="progress-caption">최소 주문 금액까지 {money(Math.max(0, selected.minOrder - selected.currentAmount))} 남았어요.</p>
                <div className="description"><b>팟 소개</b><p>{selected.description || '함께 주문할 분을 찾고 있어요.'}</p></div>
                <div className="host-line"><span className="avatar">{selected.host?.[0] || '잇'}</span><span><b>{selected.host}</b><small>팟장</small></span></div>
                {!isMember && !orderStarted && isPotOpen(selected) && selected.orderType !== 'FOOD_SHARE' && (
                  <div className="form-grid">
                    <label>내가 주문할 메뉴<input value={joinMenu} onChange={(e) => setJoinMenu(e.target.value)} placeholder="예: 마라탕"/></label>
                    <label>내 메뉴 금액 (원)<input type="number" min="1" step="1" value={joinPrice} onChange={(e) => setJoinPrice(e.target.value)}/></label>
                  </div>
                )}
                <button className="primary-btn wide" disabled={isMember || orderStarted || !isPotOpen(selected)} onClick={() => handleJoin(selected.id)}>
                  {isMember ? '이미 참여한 팟이에요' : orderStarted || !isPotOpen(selected) ? '모집이 완료됐어요' : '이 팟에 참여하기'}
                </button>
                {(orderStarted || (selected.hostId && selected.hostId === currentUser?.id)) && selected.foodPrice > 0 && (
                  <button type="button" className="text-btn mt-3" disabled={creatingOrder} onClick={() => void openOrderDemo(selected)}>{orderStarted ? '연결된 주문 보기' : '이 팟으로 주문 시연'}</button>
                )}
                <p className="fineprint">※ 현재 버전은 화면 시연용이며 실제 결제·주문은 진행되지 않습니다.</p>
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="hero">
              <div className="hero-copy">
                <div className="hero-tag"><span/> 한림대학교 캠퍼스 공동배달</div>
                <h1>혼자 시키기엔 아까울 때,<br/><em>잇다</em>에서 함께 주문해요.</h1>
                <p>최소 주문 금액은 함께 채우고, 배달비 부담은 가볍게!</p>
              </div>
              <div className="hero-art"><span className="art-sun">✦</span><span className="food-bowl">🍜</span><span className="art-spark">✳</span><div className="art-note">같이 시켜요<br/>잇다!</div></div>
            </section>

            <TeamRecommendations pots={pots} onOpenPot={id => {
              setSelected(pots.find(pot => String(pot.id) === id) ?? null)
              window.scrollTo(0, 0)
            }} />

            <section className="search-panel">
              <div className="search-box"><Search size={20}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="가게, 메뉴, 픽업 장소를 검색해 보세요"/></div>
              <button className="filter-select"><SlidersHorizontal size={16}/><select value={place} onChange={(e) => setPlace(e.target.value)}><option>전체 장소</option>{pickupPlaces.map((p) => <option key={p}>{p}</option>)}</select></button>
            </section>

            <section className="content-section">
              <div className="section-heading"><div><h2>지금 모집 중인 팟 <span>{filtered.length}</span></h2><p>마음에 드는 팟을 찾아 참여해 보세요.</p></div><button className="primary-btn create-btn" onClick={() => { if (!currentUser) return openAuthModal('login'); setForm(emptyForm()); setShowCreate(true) }}><Plus size={18}/> 팟 만들기</button></div>
              <div className="filter-row">
                <div className="chips">{categories.map((c) => <button key={c} className={category === c ? 'chip active' : 'chip'} onClick={() => setCategory(c)}>{c}</button>)}</div>
                <div className="sort-wrap"><select value={type} onChange={(e) => setType(e.target.value)}><option value="전체">전체 식사 방식</option><option>따로 먹기</option><option>같이 먹기</option></select><select value={sort} onChange={(e) => setSort(e.target.value)}><option>마감 임박순</option><option>인원 적은 순</option></select></div>
              </div>
              {filtered.length ? <div className="pot-grid">{filtered.map((pot) => {
                const splitCount = pot.people + (pot.people < pot.maxPeople ? 1 : 0)
                const hasPrice = pot.foodPrice > 0 && [pot.foodPrice, pot.deliveryFee, pot.serviceFee]
                  .every(price => Number.isSafeInteger(price) && price >= 0)
                const estimate = hasPrice
                  ? money(pot.foodPrice + floorTo10(pot.deliveryFee / splitCount) + pot.serviceFee)
                  : '미정'

                return (
                  <button className="pot-card" key={pot.id} onClick={() => setSelected(pot)}>
                    <div className="pot-card-top">
                      <span className={pot.status === '마감 임박' ? 'pot-status urgent' : 'pot-status'}>{pot.status}</span>
                      <span className="pot-category">{pot.category}</span>
                      <span className="pot-category">{ORDER_TYPE_LABEL[pot.orderType || 'INDIVIDUAL']}</span>
                      <span className="pot-deadline"><Clock3 size={14} aria-hidden="true"/>{formatSchedule(pot.deadline)} 마감</span>
                    </div>
                    <p className="pot-store">{pot.store}</p>
                    <div className="pot-card-summary">
                      <h3>{pot.menu}</h3>
                      <div className="pot-price"><span>1인 예상 가격</span><strong>{estimate}</strong></div>
                    </div>
                    <div className="pot-card-meta">
                      <span><MapPin size={16} aria-hidden="true"/><b>{pot.place}</b></span>
                      <span><Users size={15} aria-hidden="true"/>{pot.people}/{pot.maxPeople}명</span>
                    </div>
                    <div className="pot-card-bottom">
                      <span>최소 주문 {money(pot.minOrder)} · {progress(pot)}% 달성</span>
                      <strong>상세 보기 <ChevronRight size={15} aria-hidden="true"/></strong>
                    </div>
                  </button>
                )
              })}</div> : <div className="empty"><span>🔎</span><b>조건에 맞는 팟이 없어요.</b><p>검색어나 필터를 바꾸거나 새로운 팟을 만들어 보세요.</p><button className="text-btn" onClick={() => {setQuery('');setCategory('전체');setPlace('전체 장소');setType('전체')}}>필터 초기화</button></div>}
            </section>
          </>
        )}
      </div>

      <footer><b>잇다</b><span>한림대학교 캠퍼스 공동배달 서비스 · 팟 탐색/모집 프로토타입</span></footer>

      {showCreate && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowCreate(false) }}>
        <form className="create-modal" onSubmit={handleCreate}>
          <div className="modal-heading"><div><div className="eyebrow">CREATE A POT</div><h2>새로운 팟 만들기</h2><p>함께 주문할 사람들을 모집해 보세요.</p></div><button type="button" className="icon-btn" onClick={() => setShowCreate(false)}><X/></button></div>
          <div className="form-grid">
            <label>가게 이름<input required value={form.store} onChange={(e) => updateForm('store', e.target.value)} placeholder="예: 마라공방"/></label>
            <label>메뉴<input required value={form.menu} onChange={(e) => updateForm('menu', e.target.value)} placeholder="예: 마라탕, 꿔바로우"/></label>
            <label>음식 카테고리<select value={form.category} onChange={(e) => updateForm('category', e.target.value)}>{categories.filter(c => c !== '전체').map(c => <option key={c}>{c}</option>)}</select></label>
            <label>식사 방식<select value={form.type} onChange={(e) => updateForm('type', e.target.value)}><option>따로 먹기</option><option>같이 먹기</option></select></label>
            <label>공동배달 방식<select value={form.orderType} onChange={(e) => updateForm('orderType', e.target.value)}><option value="INDIVIDUAL">각자 메뉴 주문</option><option value="MIN_ORDER">각자 메뉴로 최소금액 채우기</option><option value="FOOD_SHARE">한 메뉴 나눠 먹기</option></select></label>
            <label>픽업 장소<select value={form.place} onChange={(e) => updateForm('place', e.target.value)}>{pickupPlaces.map(p => <option key={p}>{p}</option>)}</select></label>
            <label>모집 마감 (한국 시간)<input type="datetime-local" required value={form.deadline} onInput={(e) => updateForm('deadline', e.currentTarget.value)}/></label>
            <label>픽업 예정 (한국 시간)<input type="datetime-local" required value={form.pickupTime} onInput={(e) => updateForm('pickupTime', e.currentTarget.value)}/></label>
            <label>{form.orderType === 'FOOD_SHARE' ? '1인 예상 음식값 (원)' : '팟장 메뉴값 (원)'}<input type="number" required min="1" step="1" value={form.foodPrice || ''} onChange={(e) => updateForm('foodPrice', Number(e.target.value))}/></label>
            <label>전체 배달비 (원)<input type="number" required min="0" step="1" value={form.deliveryFee} onChange={(e) => updateForm('deliveryFee', Number(e.target.value))}/></label>
            <label>1인 이용료 (원)<input type="number" required min="0" step="1" value={form.serviceFee} onChange={(e) => updateForm('serviceFee', Number(e.target.value))}/></label>
            <label>최대 참여 인원<select value={form.maxPeople} onChange={(e) => updateForm('maxPeople', Number(e.target.value))}>{POT_CAPACITIES.map(n => <option key={n} value={n}>{n}명</option>)}</select></label>
            <label>최소 주문 금액<input type="number" min="0" value={form.minOrder} onChange={(e) => updateForm('minOrder', Number(e.target.value))}/></label>
          </div>
          <label className="full-label">팟 소개<textarea value={form.description} onChange={(e) => updateForm('description', e.target.value)} placeholder="함께 주문할 사람들에게 전할 내용을 적어주세요."/></label>
          <button className="primary-btn wide" type="submit"><Plus size={18}/> 팟 생성하기</button>
        </form>
      </div>}
      {notice && <div className="toast"><CheckCircle2 size={18}/>{notice}</div>}
    </div>
  )
}

export default PotDiscoveryPage
