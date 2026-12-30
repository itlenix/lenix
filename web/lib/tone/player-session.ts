import { z } from 'zod'

const trackSchema = z.object({
  id: z.string(),
  title: z.string(),
  channel: z.string(),
  duration: z.string(),
})

const queueSchema = z.object({
  currentTrack: trackSchema.nullable(),
  queue: z.array(trackSchema),
  nextQueue: z.array(trackSchema),
  queueIndex: z.int(),
  queuePlaylistId: z.string().nullable(),
  queueTiers: z.record(z.string(), z.number()).optional(),
  repeatTrack: z.boolean(),
  repeatQueue: z.boolean(),
  time: z.number().nonnegative().default(0),
  duration: z.number().nonnegative().default(0),
})

export const playlistSessionSchema = queueSchema.extend({
  currentTrack: trackSchema,
  queuePlaylistId: z.string(),
  savedAt: z.iso.datetime(),
})

export const playerSessionSchema = queueSchema.extend({
  playlistSessions: z.record(z.string(), playlistSessionSchema).default({}),
})

export type PlaylistSession = z.infer<typeof playlistSessionSchema>
export type PlayerSession = z.infer<typeof playerSessionSchema>

export function playerSessionSignature(
  session: Omit<PlayerSession, 'playlistSessions'>,
  playing: boolean
) {
  // Metadata loading can change duration while a restored player stays paused.
  return JSON.stringify([
    session.currentTrack,
    session.queue,
    session.nextQueue,
    session.queueIndex,
    session.queuePlaylistId,
    session.queueTiers,
    session.repeatTrack,
    session.repeatQueue,
    session.time,
    playing,
  ])
}

export function mergePlaylistSessions(
  current: Record<string, PlaylistSession>,
  incoming: Record<string, PlaylistSession>
) {
  const merged = { ...current }
  for (const [id, session] of Object.entries(incoming)) {
    if (session.queuePlaylistId !== id) continue
    if (!merged[id] || session.savedAt > merged[id].savedAt)
      merged[id] = session
  }
  return merged
}

export function rememberPlaylist(
  session: z.infer<typeof queueSchema>,
  sessions: Record<string, PlaylistSession>,
  savedAt: string
) {
  if (!session.queuePlaylistId || !session.currentTrack) return sessions
  return {
    ...sessions,
    [session.queuePlaylistId]: {
      currentTrack: session.currentTrack,
      queue: session.queue,
      nextQueue: session.nextQueue,
      queueIndex: session.queueIndex,
      queuePlaylistId: session.queuePlaylistId,
      queueTiers: session.queueTiers,
      repeatTrack: session.repeatTrack,
      repeatQueue: session.repeatQueue,
      time: session.time,
      duration: session.duration,
      savedAt,
    },
  }
}
