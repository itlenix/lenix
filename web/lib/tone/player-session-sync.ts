import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/supabase/types'
import {
  mergePlaylistSessions,
  playerSessionSchema,
  type PlayerSession,
} from './player-session'

export async function readPlayerSession(
  client: SupabaseClient<Database>,
  userId: string
) {
  const { data, error } = await client
    .from('player')
    .select('session, saved_at')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    session: playerSessionSchema.safeParse(data.session).data ?? null,
    savedAt: data.saved_at ? new Date(data.saved_at).toISOString() : null,
  }
}

export async function savePlayerSession(
  client: SupabaseClient<Database>,
  userId: string,
  session: PlayerSession,
  playing: boolean,
  expectedSavedAt: string | null
) {
  if (!session.currentTrack) return
  const remote = await readPlayerSession(client, userId)
  // A stale device must sync before it can replace newer progress.
  if ((remote?.savedAt ?? null) !== expectedSavedAt)
    return { status: 'conflict' as const }
  const playlistSessions = mergePlaylistSessions(
    remote?.session?.playlistSessions ?? {},
    session.playlistSessions
  )
  const row = {
    id: userId,
    video_id: session.currentTrack.id,
    time: Math.floor(session.time),
    playing,
    session: { ...session, playlistSessions },
    saved_at: new Date(
      Math.max(Date.now(), Date.parse(remote?.savedAt ?? '') + 1 || 0)
    ).toISOString(),
  }
  if (!remote) {
    const { error } = await client.from('player').insert(row)
    if (!error) return { status: 'saved' as const, savedAt: row.saved_at }
    if (error.code === '23505') return { status: 'conflict' as const }
    throw error
  }
  const query = client.from('player').update(row).eq('id', userId)
  const { data, error } = await (
    remote.savedAt
      ? query.eq('saved_at', remote.savedAt)
      : query.is('saved_at', null)
  )
    .select('id')
    .maybeSingle()
  if (error) throw error
  return data
    ? { status: 'saved' as const, savedAt: row.saved_at }
    : { status: 'conflict' as const }
}
