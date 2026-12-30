import { deepStrictEqual, strictEqual } from 'node:assert'
import { test } from 'node:test'
import {
  mergePlaylistSessions,
  playerSessionSchema,
  playerSessionSignature,
  rememberPlaylist,
  type PlayerSession,
} from './player-session'
import { removeFromQueue } from './priority-queue'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/supabase/types'
import { readPlayerSession, savePlayerSession } from './player-session-sync'

const tracks = ['one', 'two', 'three'].map(id => ({
  id,
  title: id,
  channel: 'Test',
  duration: '3:00',
}))
const a: PlayerSession = {
  currentTrack: tracks[1],
  queue: [tracks[0], tracks[1], tracks[0], tracks[2]],
  nextQueue: [tracks[2], tracks[0], tracks[1]],
  queueIndex: 1,
  queuePlaylistId: 'A',
  queueTiers: { 'A:one': 1, 'A:two': 2 },
  repeatTrack: false,
  repeatQueue: true,
  time: 95.5,
  duration: 180,
  playlistSessions: {},
}
const first = '2026-12-30T12:00:00.000Z'
const second = '2026-12-30T12:01:00.000Z'

test('A → B → A preserves the exact queue, next cycle, track, and timeline', () => {
  const savedA = rememberPlaylist(a, {}, first)
  const b = { ...a, queuePlaylistId: 'B', queue: [tracks[2]], time: 12 }
  const sessions = rememberPlaylist(b, savedA, second)
  const restored = playerSessionSchema.parse(
    JSON.parse(
      JSON.stringify({
        ...b,
        playlistSessions: sessions,
      })
    )
  )
  deepStrictEqual(restored.playlistSessions.A.queue, a.queue)
  deepStrictEqual(restored.playlistSessions.A.nextQueue, a.nextQueue)
  deepStrictEqual(restored.playlistSessions.A.currentTrack, a.currentTrack)
  strictEqual(restored.playlistSessions.A.queueIndex, 1)
  strictEqual(restored.playlistSessions.A.time, 95.5)
  strictEqual(restored.playlistSessions.B.time, 12)
  strictEqual('playlistSessions' in restored.playlistSessions.A, false)
})

test('queue removals persist and a fresh play replaces only that playlist', () => {
  const removed = { ...a, ...removeFromQueue(a, 'three') }
  const sessions = rememberPlaylist(removed, {}, first)
  strictEqual(
    sessions.A.queue.some(track => track.id === 'three'),
    false
  )
  strictEqual(
    sessions.A.nextQueue.some(track => track.id === 'three'),
    false
  )
  const withB = rememberPlaylist(
    { ...a, queuePlaylistId: 'B' },
    sessions,
    first
  )
  const reset = rememberPlaylist(
    { ...a, time: 0, queueIndex: 0 },
    withB,
    second
  )
  strictEqual(reset.A.time, 0)
  strictEqual(reset.A.queueIndex, 0)
  deepStrictEqual(reset.B, withB.B)
})

test('device merging preserves the newest snapshot of each playlist', () => {
  const older = rememberPlaylist(a, {}, first)
  const newer = rememberPlaylist({ ...a, time: 120 }, {}, second)
  const withB = rememberPlaylist({ ...a, queuePlaylistId: 'B' }, newer, second)
  deepStrictEqual(mergePlaylistSessions(withB, older), withB)
  deepStrictEqual(mergePlaylistSessions(older, withB), withB)
})

test('sessions from before this feature still load', () => {
  const { playlistSessions, time, duration, queueTiers, ...legacy } = a
  const restored = playerSessionSchema.parse(legacy)
  deepStrictEqual(restored.playlistSessions, {})
  deepStrictEqual(restored.queue, a.queue)
  strictEqual(restored.time, 0)
})

test('a concurrent write stops stale progress until the device explicitly syncs', async () => {
  let remote = {
    session: { ...a, playlistSessions: rememberPlaylist(a, {}, first) },
    saved_at: first,
  }
  let updates = 0
  const client = createClient<Database>('https://example.supabase.co', 'test', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input))
        strictEqual(url.searchParams.get('id'), 'eq.user')
        if (init?.method === 'GET') return Response.json([remote])
        strictEqual(init?.method, 'PATCH')
        updates++
        if (updates === 1) {
          remote = {
            session: {
              ...a,
              playlistSessions: rememberPlaylist(
                { ...a, queuePlaylistId: 'B', time: 40 },
                remote.session.playlistSessions,
                second
              ),
            },
            saved_at: second,
          }
          return Response.json([])
        }
        strictEqual(url.searchParams.get('saved_at'), `eq.${second}`)
        remote = JSON.parse(String(init.body))
        return Response.json([{ id: 'user' }])
      },
    },
  })
  const updated = {
    ...a,
    time: 120,
    playlistSessions: rememberPlaylist({ ...a, time: 120 }, {}, second),
  }
  deepStrictEqual(
    await savePlayerSession(client, 'user', updated, false, first),
    {
      status: 'conflict',
    }
  )
  strictEqual(updates, 1)
  strictEqual(remote.session.playlistSessions.A.time, 95.5)
  strictEqual(remote.session.playlistSessions.B.time, 40)
  const synced = await readPlayerSession(client, 'user')
  strictEqual(synced?.savedAt, second)
  const result = await savePlayerSession(
    client,
    'user',
    updated,
    false,
    synced!.savedAt
  )
  strictEqual(result?.status, 'saved')
  strictEqual(updates, 2)
  strictEqual(remote.session.playlistSessions.A.time, 120)
  strictEqual(remote.session.playlistSessions.B.time, 40)
})

test('newer phone progress rejects a paused or resumed stale device before any write', async () => {
  const phone = {
    ...a,
    time: 155,
    playlistSessions: rememberPlaylist({ ...a, time: 155 }, {}, second),
  }
  let reads = 0
  const client = createClient<Database>('https://example.supabase.co', 'test', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (_input, init) => {
        strictEqual(init?.method, 'GET')
        reads++
        return Response.json([{ session: phone, saved_at: second }])
      },
    },
  })
  for (const playing of [false, true]) {
    deepStrictEqual(
      await savePlayerSession(client, 'user', a, playing, first),
      {
        status: 'conflict',
      }
    )
  }
  strictEqual(reads, 2)
  strictEqual(phone.time, 155)
})

test('a refreshed duration does not save over the paused synced position', () => {
  strictEqual(
    playerSessionSignature(a, false),
    playerSessionSignature({ ...a, duration: 182 }, false)
  )
  strictEqual(
    playerSessionSignature(a, false) ===
      playerSessionSignature({ ...a, time: 100 }, false),
    false
  )
})

test('database timestamp formatting does not cause a false device conflict', async () => {
  const client = createClient<Database>('https://example.supabase.co', 'test', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (_input, init) => {
        if (init?.method === 'GET')
          return Response.json([
            { session: a, saved_at: '2026-12-30T12:00:00+00:00' },
          ])
        strictEqual(init?.method, 'PATCH')
        return Response.json([{ id: 'user' }])
      },
    },
  })
  strictEqual(
    (await savePlayerSession(client, 'user', a, false, first))?.status,
    'saved'
  )
})

test('a simultaneous first save preserves the other device session', async () => {
  const client = createClient<Database>('https://example.supabase.co', 'test', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (_input, init) => {
        if (init?.method === 'GET') return Response.json([])
        strictEqual(init?.method, 'POST')
        return Response.json(
          { code: '23505', message: 'duplicate key' },
          { status: 409 }
        )
      },
    },
  })
  deepStrictEqual(await savePlayerSession(client, 'user', a, false, null), {
    status: 'conflict',
  })
})
