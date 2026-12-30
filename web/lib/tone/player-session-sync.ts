import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/supabase/types'
import {
  mergePlaylistSessions,
  playerSessionSchema,
  type PlayerSession,
} from './player-session'

export async function savePlayerSession(
  client: SupabaseClient<Database>,
  userId: string,
  session: PlayerSession,
  playing: boolean
) {
  if (!session.currentTrack) return
  // Compare-and-set keeps another device's playlist progress when writes overlap.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: remote, error: readError } = await client
      .from('player')
      .select('session, saved_at')
      .eq('id', userId)
      .maybeSingle()
    if (readError) throw readError
    const remoteSession = playerSessionSchema.safeParse(remote?.session).data
    const playlistSessions = mergePlaylistSessions(
      remoteSession?.playlistSessions ?? {},
      session.playlistSessions
    )
    const row = {
      id: userId,
      video_id: session.currentTrack.id,
      time: Math.floor(session.time),
      playing,
      session: { ...session, playlistSessions },
      saved_at: new Date(
        Math.max(Date.now(), Date.parse(remote?.saved_at ?? '') + 1 || 0)
      ).toISOString(),
    }
    if (!remote) {
      const { error } = await client.from('player').insert(row)
      if (!error) return
      if (error.code === '23505') continue
      throw error
    }
    const query = client.from('player').update(row).eq('id', userId)
    const { data, error } = await (
      remote.saved_at
        ? query.eq('saved_at', remote.saved_at)
        : query.is('saved_at', null)
    )
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (data) return
  }
  throw new Error('Couldn’t sync your player session. Please try again.')
}
