import { createClient } from '@supabase/supabase-js'

const message = document.querySelector('#message')
const listMessage = document.querySelector('#list-message')
const login = document.querySelector('#login')
const workspace = document.querySelector('#workspace')
const pots = document.querySelector('#pots')
const config = import.meta.env

if (!config.VITE_SUPABASE_URL || !config.VITE_SUPABASE_PUBLISHABLE_KEY) {
  message.textContent = '테스트용 Supabase 프로젝트 설정이 필요합니다. README의 연결 절차를 확인하세요.'
} else {
  const db = createClient(config.VITE_SUPABASE_URL, config.VITE_SUPABASE_PUBLISHABLE_KEY)

  async function rpc(name, args) {
    const { data, error } = await db.rpc(name, args)
    if (error) throw error
    return data
  }

  const updateJoinButtons = []
  const updateDeadlines = () => updateJoinButtons.forEach(update => update())
  setInterval(updateDeadlines, 250)
  document.addEventListener('visibilitychange', updateDeadlines)

  async function refresh() {
    const rows = await rpc('list_pots')
    pots.replaceChildren()
    updateJoinButtons.length = 0
    listMessage.textContent = ''
    if (!rows.length) {
      const empty = document.createElement('li')
      empty.textContent = '등록된 팟이 없습니다.'
      pots.append(empty)
    }
    for (const pot of rows) {
      const item = document.createElement('li')
      const title = document.createElement('h3')
      title.textContent = pot.title
      const detail = document.createElement('p')
      const updateDetail = () => {
        detail.textContent = `${pot.pickup_zone} · ${pot.member_count}/${pot.capacity}명 · ${new Date(pot.closes_at).toLocaleString('ko-KR')} 마감`
      }
      updateDetail()
      const action = document.createElement('button')
      const closesAt = Date.parse(pot.closes_at)
      let pending = false
      const updateButton = () => {
        const expired = closesAt <= Date.now()
        const full = pot.member_count >= pot.capacity
        action.disabled = pending || expired || (pot.joined ? pot.is_host : full)
        const label = expired ? '모집 마감'
          : pot.joined ? (pot.is_host ? '참여 중 (팟장)' : '참여 취소')
            : full ? '모집 마감' : '참여하기'
        if (action.textContent !== label) action.textContent = label
      }
      updateJoinButtons.push(updateButton)
      updateButton()
      action.addEventListener('click', () => {
        updateButton()
        if (action.disabled) return
        const leaving = pot.joined
        pending = true
        updateButton()
        listMessage.textContent = ''
        void run(null, async () => {
          try {
            const mutation = leaving ? 'leave_pot' : 'join_pot'
            await rpc(mutation, { p_pot_id: pot.id })
            pot.joined = !leaving
            pot.member_count += leaving ? -1 : 1
            updateDetail()
            message.textContent = leaving ? '참여를 취소했습니다.' : '팟에 참여했습니다.'
          } catch (error) {
            message.textContent = error.message
          }
          try {
            await refresh()
          } catch {
            listMessage.textContent = '목록을 갱신하지 못했습니다. 목록 새로고침을 눌러 주세요.'
          } finally {
            pending = false
            updateButton()
          }
        })
      })
      item.append(title, detail, action)
      pots.append(item)
    }
  }

  async function run(button, action) {
    message.textContent = ''
    if (button) button.disabled = true
    try {
      await action()
    } catch (error) {
      message.textContent = error.message
    } finally {
      if (button) button.disabled = false
    }
  }

  function formAction(form, action) {
    form.addEventListener('submit', event => {
      event.preventDefault()
      const fields = new FormData(form)
      void run(form.querySelector('button'), () => action(fields))
    })
  }

  formAction(login, async fields => {
    const { error } = await db.auth.signInWithPassword({
      email: fields.get('email'), password: fields.get('password'),
    })
    if (error) throw error
    login.reset()
  })

  const create = document.querySelector('#create')
  formAction(create, async fields => {
    await rpc('create_pot', {
      p_title: fields.get('title'),
      p_pickup_zone: fields.get('pickup'),
      p_closes_at: new Date(fields.get('deadline')).toISOString(),
      p_capacity: Number(fields.get('capacity')),
    })
    create.reset()
    await refresh()
  })

  const refreshButton = document.querySelector('#refresh')
  refreshButton.addEventListener('click', () => run(refreshButton, refresh))
  const logout = document.querySelector('#logout')
  logout.addEventListener('click', () => run(logout, async () => {
    const { error } = await db.auth.signOut()
    if (error) throw error
  }))

  db.auth.onAuthStateChange((_event, session) => {
    login.hidden = Boolean(session)
    workspace.hidden = !session
    pots.replaceChildren()
    updateJoinButtons.length = 0
    listMessage.textContent = ''
    if (session) setTimeout(() => void run(null, refresh), 0)
  })
}
