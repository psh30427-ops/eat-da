import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

test('로그인, 공유 목록, 참여 규칙, 테이블 접근 제한', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    `)
    await db.exec(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
    const users = [1, 2, 3].map(n => `00000000-0000-4000-8000-00000000000${n}`)
    for (const id of users) await db.query('insert into auth.users values ($1)', [id])
    await db.exec('set role anon')
    await assert.rejects(db.query('select * from public.list_pots()'), /permission denied/)
    await db.exec('set role authenticated')
    const login = id => db.query("select set_config('request.jwt.claim.sub', $1, false)", [id])
    await login(users[0])
    const create = when => db.query(`
      select public.create_pot('국수 팟', '사회 경영관 앞', now() + $1::interval, 2) as id
    `, [when])
    await assert.rejects(create('-1 hour'), /모집 마감은/)
    await assert.rejects(db.query(
      "select public.create_pot('국수 팟', '등록되지 않은 장소', now() + interval '1 hour', 2)"
    ), /pots_registered_pickup_zone/)
    const { rows: [{ id }] } = await create('1 hour')
    await assert.rejects(db.query('select * from public.pot_members'), /permission denied/)
    const list = async () => (await db.query('select * from public.list_pots()')).rows[0]
    const leave = () => db.query('select public.leave_pot($1)', [id])
    assert.equal((await list()).joined, true)
    assert.equal((await list()).is_host, true)
    await assert.rejects(leave(), /팟장은/)
    await login(users[1])
    assert.equal((await list()).joined, false)
    const join = () => db.query('select public.join_pot($1)', [id])
    await join()
    assert.equal((await list()).member_count, 2)
    assert.equal((await list()).joined, true)
    await assert.rejects(join(), /이미 참여/)
    await login(users[2])
    await assert.rejects(join(), /정원이 찼습니다/)
    await assert.rejects(leave(), /참여 중인 팟이 아닙니다/)
    await login(users[1])
    await leave()
    assert.equal((await list()).member_count, 1)
    assert.equal((await list()).joined, false)
    await assert.rejects(leave(), /참여 중인 팟이 아닙니다/)
    await login(users[2])
    await join()
    assert.equal((await list()).member_count, 2)
    await db.exec('reset role')
    await db.query("update public.pots set closes_at = now() - interval '1 second' where id = $1", [id])
    await db.exec('set role authenticated')
    await assert.rejects(join(), /모집이 마감/)
    await assert.rejects(leave(), /모집이 마감/)
    assert.equal((await list()).member_count, 2)
  } finally {
    await db.close()
  }
})
