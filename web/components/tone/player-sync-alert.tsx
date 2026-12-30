'use client'

import { useState } from 'react'
import { XIcon } from '@phosphor-icons/react'
import { useApp } from '@/app/tone/provider'
import { Button } from '@/components/ui/button'
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'

export function PlayerSyncAlert() {
  const { state, setState, syncPlayerSession } = useApp()
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  if (!state.syncAlertOpen) return null
  return (
    <Alert className='shrink-0'>
      <AlertTitle>Playback updated on another device</AlertTitle>
      <AlertDescription>
        <span>
          Sync its latest queue, track, and position. Playback will stay paused.
        </span>
        {error && <p role='alert'>{error}</p>}
        <Button
          className='mt-2'
          size='sm'
          disabled={syncing}
          onClick={async () => {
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
        </Button>
      </AlertDescription>
      <AlertAction>
        <Button
          variant='ghost'
          size='icon-xs'
          aria-label='Dismiss playback alert'
          onClick={() =>
            setState(previous => ({ ...previous, syncAlertOpen: false }))
          }
        >
          <XIcon />
        </Button>
      </AlertAction>
    </Alert>
  )
}
