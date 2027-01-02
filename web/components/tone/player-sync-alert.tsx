'use client'

import { useState } from 'react'
import { XIcon } from '@phosphor-icons/react'
import { useApp } from '@/app/tone/provider'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

export function PlayerSyncAlert() {
  const { state, setState, syncPlayerSession } = useApp()
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  return (
    <AlertDialog
      open={state.syncAlertOpen}
      onOpenChange={syncAlertOpen => {
        setError('')
        setState(previous => ({ ...previous, syncAlertOpen }))
      }}
    >
      <AlertDialogContent>
        <AlertDialogCancel
          variant='ghost'
          size='icon-sm'
          className='absolute end-2 top-2'
          aria-label='Dismiss playback alert'
        >
          <XIcon />
        </AlertDialogCancel>
        <AlertDialogHeader className='pe-6'>
          <AlertDialogTitle>
            Playback updated on another device
          </AlertDialogTitle>
          <AlertDialogDescription>
            Sync its latest queue, track, and position. Playback will stay
            paused.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role='alert'>{error}</p>}
        <AlertDialogFooter>
          <AlertDialogAction
            disabled={syncing}
            onClick={async event => {
              event.preventDefault()
              setSyncing(true)
              setError('')
              try {
                await syncPlayerSession()
              } catch {
                setError('Couldn’t sync playback. Try again.')
              } finally {
                setSyncing(false)
              }
            }}
          >
            {syncing ? 'Syncing…' : 'Sync'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
