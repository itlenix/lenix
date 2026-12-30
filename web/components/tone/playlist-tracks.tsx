'use client'

import Link from 'next/link'
import {
  createPriorityQueue,
  getPlaylistTiers,
} from '@/lib/tone/priority-queue'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { markPlaylistPlayed } from '@/lib/tone/playlist-actions'
import { toast } from 'sonner'
import type { SearchTrack } from '@/lib/tone/search-actions'
import type { PlaylistSession } from '@/lib/tone/player-session'
import { TrackTable } from './track-table'
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/ui/empty'
import { Button } from '@/components/ui/button'
import { ArrowLeftIcon, DotIcon, PlayIcon } from '@phosphor-icons/react'
import { notFound, useParams } from 'next/navigation'
import { useApp } from '@/app/tone/provider'
import { Separator } from '../ui/separator'

export function PlaylistTracks({
  tracks,
  error,
}: {
  tracks: SearchTrack[]
  error?: string
}) {
  const { playlistId } = useParams<{ playlistId: string }>()
  const { basePath, state, setState, loadPlaylistSession } = useApp()
  const playlist = state.playlists.find(playlist => playlist.id === playlistId)
  const playRequest = useRef(0)
  const handledPlay = useRef(false)
  useEffect(
    () => () => {
      playRequest.current++
      handledPlay.current = false
    },
    [playlistId]
  )

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])
  const tiers = useMemo(
    () =>
      getPlaylistTiers(playlist?.tracks ?? [], playlist?.id, state.trackTiers),
    [playlist, state.trackTiers]
  )
  const visibleTracks = useMemo(() => {
    const ids = new Set(playlist?.tracks)
    return tracks
      .filter(track => ids.has(track.id))
      .sort((a, b) => tiers[a.id] - tiers[b.id])
  }, [tracks, playlist, tiers])

  const playPlaylist = useCallback(
    async (resume = false) => {
      if (!playlist) return
      const request = ++playRequest.current
      if (
        resume &&
        state.queuePlaylistId === playlist.id &&
        state.currentTrack
      ) {
        state.player?.playVideo()
        setState(previous => ({
          ...previous,
          pendingPlaylistPlay: null,
          playback: { ...previous.playback, playing: true },
        }))
        return
      }
      let saved: PlaylistSession | undefined
      try {
        if (resume) saved = await loadPlaylistSession(playlist.id)
      } catch {
        if (request !== playRequest.current) return
        toast.error('Couldn’t load your saved playlist progress. Try again.')
        setState(previous => ({ ...previous, pendingPlaylistPlay: null }))
        return
      }
      if (request !== playRequest.current) return
      if (!saved && !visibleTracks.length) {
        setState(previous => ({ ...previous, pendingPlaylistPlay: null }))
        return
      }
      const queueTiers =
        saved?.queueTiers ??
        Object.fromEntries(
          visibleTracks.map(track => {
            const key = `${playlist.id}:${track.id}`
            return [key, state.trackTiers[key] ?? 1]
          })
        )
      const queue =
        saved?.queue ??
        createPriorityQueue(visibleTracks, playlist.id, queueTiers)
      const currentTrack = saved?.currentTrack ?? queue[0]
      state.player?.loadVideoById({
        videoId: currentTrack.id,
        startSeconds: saved?.time ?? 0,
      })
      setState(previous => ({
        ...previous,
        playlists: [
          playlist,
          ...previous.playlists.filter(item => item.id !== playlist.id),
        ],
        queue,
        nextQueue: previous.repeatQueue
          ? saved?.nextQueue.length
            ? saved.nextQueue
            : createPriorityQueue(queue, playlist.id, queueTiers)
          : [],
        queueIndex: saved?.queueIndex ?? 0,
        queuePlaylistId: playlist.id,
        queueTiers,
        currentTrack,
        playback: {
          ...previous.playback,
          playing: true,
          time: saved?.time ?? 0,
          duration: saved?.duration ?? 0,
        },
        pendingSearchPlay: null,
        pendingPlaylistPlay: null,
      }))
      void markPlaylistPlayed(playlist.id)
        .then(saved => {
          if (!saved) toast.error('Couldn’t sync the playlist order.')
        })
        .catch(() => toast.error('Couldn’t sync the playlist order.'))
    },
    [
      playlist,
      visibleTracks,
      state.player,
      state.trackTiers,
      state.queuePlaylistId,
      state.currentTrack,
      setState,
      loadPlaylistSession,
    ]
  )

  useEffect(() => {
    if (state.pendingPlaylistPlay !== playlistId) {
      handledPlay.current = false
      return
    }
    if (handledPlay.current) return
    handledPlay.current = true
    if (error) {
      setState(previous => ({ ...previous, pendingPlaylistPlay: null }))
      return
    }
    void playPlaylist(true)
  }, [
    state.pendingPlaylistPlay,
    playlistId,
    error,
    visibleTracks.length,
    playPlaylist,
    setState,
  ])

  if (!playlist) notFound()

  return (
    <div className='not-typeset flex flex-1 flex-col gap-6 p-4 md:p-6'>
      <Button asChild variant='ghost' size='icon' className='self-start'>
        <Link href={basePath || '/'} aria-label='Back to home'>
          <ArrowLeftIcon />
        </Link>
      </Button>
      <h1 className='text-4xl font-bold wrap-break-word md:text-6xl xl:text-8xl'>
        {playlist.name}
      </h1>
      <Separator />
      <div className='flex items-center'>
        <Button
          className='size-12 rounded-full'
          size='icon-lg'
          aria-label='Play playlist'
          disabled={!visibleTracks.length}
          onClick={() => void playPlaylist()}
        >
          <PlayIcon className='size-1/2' weight='fill' />
        </Button>
        <DotIcon className='text-5xl' />
        <p>{visibleTracks.length} Track</p>
      </div>
      {visibleTracks.length ? (
        <TrackTable
          tracks={visibleTracks}
          playlistId={playlist.id}
          tiers={tiers}
        />
      ) : (
        !error && (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No tracks yet</EmptyTitle>
              <EmptyDescription>
                Search for music and add tracks to this playlist.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )
      )}
    </div>
  )
}
