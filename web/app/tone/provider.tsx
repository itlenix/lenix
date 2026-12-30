'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { SidebarProvider } from '@/components/ui/sidebar'
import { createClient } from '@/supabase/client'
import { toast } from 'sonner'
import { z } from 'zod'
import { loadHistory, type HistoryEntry } from '@/lib/tone/history-actions'
import { storage } from '@lenix/lenix'
import type { SpotifyImportResult } from '@/lib/tone/spotify-actions'
import type { YouTubePlayer } from 'react-youtube'
import type { PriorityTier } from '@/lib/tone/priority-queue'
import type { Lyrics } from '@/lib/tone/lyrics'
import type { SearchTrack } from '@/lib/tone/search-actions'
import {
  playerSessionSchema,
  playerSessionSignature,
  rememberPlaylist,
  mergePlaylistSessions,
  type PlaylistSession,
} from '@/lib/tone/player-session'
import {
  readPlayerSession,
  savePlayerSession,
} from '@/lib/tone/player-session-sync'

const playbackSchema = z.object({
  id: z.string().nullable(),
  time: z.number().nonnegative(),
  duration: z.number().nonnegative(),
  volume: z.number().min(0).max(100),
  muted: z.boolean(),
  rate: z.number().positive(),
})

interface AppState {
  syncRequired: boolean
  syncAlertOpen: boolean
  lyricsOpen: boolean
  lyricsAutoOpen: boolean
  lyricsNotifyOnFailure: boolean
  lyrics:
    | (Lyrics & {
        id: string
        status: 'loading' | 'ready'
        following: boolean
      })
    | null
  history: HistoryEntry[] | null
  pendingPlaylistPlay: string | null
  pendingSearchPlay: string | null
  trackTiers: Record<string, PriorityTier>
  player: YouTubePlayer | null
  playback: {
    playing: boolean
    time: number
    duration: number
    volume: number
    muted: boolean
    rate: number
    rates: number[]
  }
  currentTrack: SearchTrack | null
  nextQueue: SearchTrack[]
  queue: SearchTrack[]
  queueIndex: number
  queuePlaylistId: string | null
  queueTiers: Record<string, PriorityTier>
  repeatQueue: boolean
  repeatTrack: boolean
  searchQuery: string
  searchResults: SearchTrack[] | null
  searchLoading: boolean
  autoFitPending: boolean
  searchMoreLoading: boolean
  searchActiveQuery: string
  searchNextPageToken: string | null
  playlistAction: { type: 'rename' | 'delete'; id: string; name: string } | null
  newPlaylistOpen: boolean
  spotifyImportOpen: boolean
  spotifyImportResult: SpotifyImportResult | null
  spotifyImportProgress: {
    checked: number
    total: number
    matched: number
  } | null
  spotifyImportStep: number
  spotifyPlaylistUrl: string
  playlistSaving: boolean
  playlists: { id: string; name: string; tracks: string[] }[]
  playlistsOpen: boolean
  sidebarsRestored: boolean
  queueOpen: boolean
  pocketMode: 'locked' | 'unlock' | null
  playerExpanded: boolean
  queueMobileOpen: boolean
}

const AppContext = createContext<{
  basePath: string
  state: AppState
  setState: Dispatch<SetStateAction<AppState>>
  loadPlaylistSession: (id: string) => Promise<PlaylistSession | undefined>
  syncPlayerSession: () => Promise<void>
} | null>(null)

export function AppProvider({
  basePath,
  children,
  userId,
  cloudSession,
  cloudSavedAt,
  playlists,
  trackTiers,
  spotifyPlaylistUrl,
}: {
  basePath: string
  children: ReactNode
  cloudSession: unknown
  cloudSavedAt: string | null
  userId: string
  playlists: AppState['playlists']
  trackTiers: AppState['trackTiers']
  spotifyPlaylistUrl: string
}) {
  const key = `tone.player.${userId}`
  const initialCloud = useRef(cloudSession).current
  const pending = useRef<(() => void) | null>(null)
  const playlistSessions = useRef<Record<string, PlaylistSession>>({})
  const writes = useRef(Promise.resolve())
  const savedAt = useRef(
    cloudSavedAt ? new Date(cloudSavedAt).toISOString() : null
  )
  const syncBlocked = useRef(false)
  const syncEpoch = useRef(0)
  const [state, setState] = useState<AppState>({
    syncRequired: false,
    syncAlertOpen: false,
    lyricsOpen: false,
    lyricsAutoOpen: false,
    lyricsNotifyOnFailure: false,
    lyrics: null,
    history: null,
    pendingPlaylistPlay: null,
    pendingSearchPlay: null,
    trackTiers,
    player: null,
    playback: {
      playing: false,
      time: 0,
      duration: 0,
      volume: 100,
      muted: false,
      rate: 1,
      rates: [1],
    },
    currentTrack: null,
    queue: [],
    nextQueue: [],
    queueIndex: -1,
    queuePlaylistId: null,
    queueTiers: {},
    repeatQueue: false,
    repeatTrack: false,
    searchQuery: '',
    searchResults: null,
    searchLoading: false,
    autoFitPending: false,
    searchMoreLoading: false,
    searchActiveQuery: '',
    searchNextPageToken: null,
    playlistAction: null,
    newPlaylistOpen: false,
    spotifyImportOpen: false,
    spotifyPlaylistUrl,
    spotifyImportResult: null,
    spotifyImportStep: 0,
    spotifyImportProgress: null,
    playlists,
    playlistSaving: false,
    playlistsOpen: true,
    sidebarsRestored: false,
    queueOpen: true,
    pocketMode: null,
    playerExpanded: false,
    queueMobileOpen: false,
  })
  const liveState = useRef(state)
  liveState.current = state

  const requireSync = useCallback(() => {
    syncBlocked.current = true
    syncEpoch.current++
    pending.current = null
    liveState.current.player?.pauseVideo()
    setState(previous => ({
      ...previous,
      syncRequired: true,
      syncAlertOpen: true,
      pendingPlaylistPlay: null,
      playback: { ...previous.playback, playing: false },
    }))
  }, [])

  useEffect(() => {
    let playlistsOpen = true
    let queueOpen = true
    try {
      playlistsOpen =
        storage.get<Record<string, boolean>, string>('tone.playlistsOpen') !==
        'false'
      queueOpen =
        storage.get<Record<string, boolean>, string>('tone.queueOpen') !==
        'false'
    } catch {}
    let session: z.infer<typeof playerSessionSchema> | undefined,
      playback: z.infer<typeof playbackSchema> | undefined
    try {
      session = playerSessionSchema.safeParse(
        JSON.parse(localStorage.getItem(key) ?? 'null')
      ).data
      playback = playbackSchema.safeParse(
        JSON.parse(localStorage.getItem(key + '.playback') ?? 'null')
      ).data
    } catch {}
    const remote = playerSessionSchema.safeParse(initialCloud).data
    playlistSessions.current = mergePlaylistSessions(
      session?.playlistSessions ?? {},
      remote?.playlistSessions ?? {}
    )
    const restored = remote ?? session
    if (
      restored?.queuePlaylistId &&
      !playlistSessions.current[restored.queuePlaylistId]
    )
      playlistSessions.current = rememberPlaylist(
        restored,
        playlistSessions.current,
        new Date(0).toISOString()
      )
    if (initialCloud === undefined)
      toast.error('Couldn’t load your synced player session.')
    const saved = playback
    const position =
      remote ?? (saved?.id === session?.currentTrack?.id ? saved : session)
    setState(previous => ({
      ...previous,
      ...(remote ?? session),
      queueTiers: (remote ?? session)?.queueTiers ?? previous.trackTiers,
      playback: {
        ...previous.playback,
        volume: saved?.volume ?? 100,
        muted: saved?.muted ?? false,
        rate: saved?.rate ?? 1,
        time: position?.time ?? 0,
        duration: position?.duration ?? 0,
      },
      playlistsOpen,
      queueOpen,
      sidebarsRestored: true,
    }))
  }, [key, initialCloud])

  useEffect(() => {
    let active = true
    const refresh = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const result = await loadHistory()
        if (!active) return
        if ('error' in result) throw new Error(result.error)
        setState(previous => ({ ...previous, history: result.entries }))
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof Error
              ? error.message
              : 'Couldn’t load your history.'
          )
          setState(previous => ({
            ...previous,
            history: previous.history ?? [],
          }))
        }
      }
    }
    void refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      active = false
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [userId])

  const {
    currentTrack,
    queue,
    nextQueue,
    queueIndex,
    queuePlaylistId,
    queueTiers,
    repeatTrack,
    repeatQueue,
    sidebarsRestored,
  } = state
  const { time, duration, volume, muted, rate } = state.playback
  const lastSnapshot = useRef('')
  const lastWrite = useRef(0)
  const reportedError = useRef(false)
  useEffect(() => {
    if (!sidebarsRestored || syncBlocked.current) return
    const activeSession = {
      currentTrack,
      queue,
      nextQueue,
      queueIndex,
      queuePlaylistId,
      queueTiers,
      repeatQueue,
      repeatTrack,
      time,
      duration,
    }
    const signature = playerSessionSignature(
      activeSession,
      state.playback.playing
    )
    if (signature === lastSnapshot.current) return
    const first = !lastSnapshot.current
    lastSnapshot.current = signature
    if (!first || !initialCloud)
      playlistSessions.current = rememberPlaylist(
        activeSession,
        playlistSessions.current,
        new Date().toISOString()
      )
    const session = {
      ...activeSession,
      playlistSessions: playlistSessions.current,
    }
    try {
      localStorage.setItem(key, JSON.stringify(session))
    } catch {}
    if (initialCloud === undefined || !currentTrack) return
    if (first && initialCloud) return
    const epoch = syncEpoch.current
    const save = () => {
      if (syncBlocked.current || epoch !== syncEpoch.current) return
      pending.current = null
      lastWrite.current = Date.now()
      writes.current = writes.current
        .then(async () => {
          if (syncBlocked.current || epoch !== syncEpoch.current) return
          const result = await savePlayerSession(
            createClient(),
            userId,
            session,
            state.playback.playing,
            savedAt.current
          )
          if (result?.status === 'conflict') requireSync()
          else if (result?.status === 'saved') savedAt.current = result.savedAt
          reportedError.current = false
        })
        .catch(() => {
          if (!reportedError.current)
            toast.error('Couldn’t sync your player session.')
          reportedError.current = true
        })
    }
    pending.current = save
    const timer = window.setTimeout(
      save,
      state.playback.playing
        ? Math.max(0, 5000 - (Date.now() - lastWrite.current))
        : 0
    )
    return () => window.clearTimeout(timer)
  }, [
    sidebarsRestored,
    key,
    initialCloud,
    userId,
    currentTrack,
    queue,
    nextQueue,
    queueIndex,
    queuePlaylistId,
    queueTiers,
    repeatQueue,
    repeatTrack,
    time,
    duration,
    state.playback.playing,
    state.syncRequired,
    requireSync,
  ])

  useEffect(() => {
    if (
      !sidebarsRestored ||
      state.playback.playing ||
      initialCloud === undefined
    )
      return
    let active = true
    let checking = false
    const check = async () => {
      if (
        document.visibilityState === 'hidden' ||
        checking ||
        syncBlocked.current
      )
        return
      checking = true
      try {
        await writes.current
        const expected = savedAt.current
        const epoch = syncEpoch.current
        const remote = await readPlayerSession(createClient(), userId)
        if (
          active &&
          !liveState.current.playback.playing &&
          !syncBlocked.current &&
          epoch === syncEpoch.current &&
          expected === savedAt.current &&
          remote?.session?.currentTrack &&
          remote.savedAt !== expected
        )
          requireSync()
      } catch {
        // Retry on the next check. Saves independently verify the cloud revision.
      } finally {
        checking = false
      }
    }
    void check()
    const timer = window.setInterval(check, 5000)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      active = false
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [
    sidebarsRestored,
    state.playback.playing,
    initialCloud,
    userId,
    requireSync,
  ])

  const syncPlayerSession = useCallback(async () => {
    pending.current = null
    await writes.current
    const remote = await readPlayerSession(createClient(), userId)
    if (!remote?.session?.currentTrack)
      throw new Error('Couldn’t load the latest playback. Try again.')
    const {
      playlistSessions: sessions,
      time,
      duration,
      ...session
    } = remote.session
    const queueTiers = session.queueTiers ?? liveState.current.trackTiers
    await liveState.current.player?.cueVideoById({
      videoId: session.currentTrack!.id,
      startSeconds: time,
    })
    savedAt.current = remote.savedAt
    playlistSessions.current = sessions
    lastSnapshot.current = playerSessionSignature(
      { ...session, queueTiers, time, duration },
      false
    )
    syncEpoch.current++
    syncBlocked.current = false
    try {
      localStorage.setItem(key, JSON.stringify(remote.session))
    } catch {}
    setState(previous => ({
      ...previous,
      ...session,
      queueTiers,
      syncRequired: false,
      syncAlertOpen: false,
      pendingPlaylistPlay: null,
      pendingSearchPlay: null,
      playback: { ...previous.playback, playing: false, time, duration },
    }))
  }, [key, userId])

  const loadPlaylistSession = useCallback(
    async (id: string) => {
      pending.current?.()
      await writes.current
      if (syncBlocked.current) {
        requireSync()
        throw new Error('Sync your playback first.')
      }
      const remote = await readPlayerSession(createClient(), userId)
      if ((remote?.savedAt ?? null) !== savedAt.current) {
        requireSync()
        throw new Error('Sync your playback first.')
      }
      playlistSessions.current = mergePlaylistSessions(
        playlistSessions.current,
        remote?.session?.playlistSessions ?? {}
      )
      return playlistSessions.current[id]
    },
    [userId, requireSync]
  )

  useEffect(() => {
    const flush = () => pending.current?.()
    const hidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])
  useEffect(() => {
    if (!sidebarsRestored) return
    const save = () => {
      try {
        const live = state.player as unknown as {
          getVideoData(): { video_id?: string }
          getPlayerState(): number
          getCurrentTime(): number
        } | null
        localStorage.setItem(
          key + '.playback',
          JSON.stringify({
            id: currentTrack?.id ?? null,
            time:
              live &&
              live.getVideoData()?.video_id === currentTrack?.id &&
              live.getPlayerState() !== 5
                ? live.getCurrentTime()
                : time,
            duration,
            volume,
            muted,
            rate,
          })
        )
      } catch {}
    }
    save()
    window.addEventListener('pagehide', save)
    return () => window.removeEventListener('pagehide', save)
  }, [
    key,
    sidebarsRestored,
    currentTrack,
    state.player,
    time,
    duration,
    volume,
    muted,
    rate,
  ])

  useEffect(() => {
    if (!state.sidebarsRestored) return
    try {
      storage.set<Record<string, boolean>, string>(
        'tone.playlistsOpen',
        state.playlistsOpen
      )
      storage.set<Record<string, boolean>, string>(
        'tone.queueOpen',
        state.queueOpen
      )
    } catch {}
  }, [state.sidebarsRestored, state.playlistsOpen, state.queueOpen])

  if (!state.sidebarsRestored) return null

  return (
    <AppContext.Provider
      value={{
        basePath,
        state,
        setState,
        loadPlaylistSession,
        syncPlayerSession,
      }}
    >
      <SidebarProvider
        className='h-dvh min-h-0 flex-col'
        keyboardShortcut={null}
        open={state.playlistsOpen}
        onOpenChange={playlistsOpen =>
          setState(previous => ({ ...previous, playlistsOpen }))
        }
      >
        {children}
      </SidebarProvider>
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
