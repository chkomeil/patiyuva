import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { TrackingRecord } from '../types'
import { usePatiData } from './DataContext'

export function useSubmission(category: 'adoption' | 'donation' | 'volunteer', target?: string) {
  const { currentUser } = usePatiData()
  const userId = currentUser?.role === 'citizen' ? currentUser.id : null
  const [submitted, setSubmitted] = useState('')
  const [history, setHistory] = useState<TrackingRecord[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userId) return
    let active = true
    function refresh() {
      api<TrackingRecord[]>('/me/requests')
        .then(rows => {
          if (active) {
            setHistory(rows)
            setError('')
            setSubmitted('')
          }
        })
        .catch(err => { if (active) setError(err.message) })
    }
    refresh()
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      window.removeEventListener('focus', refresh)
    }
  }, [userId])

  const existing = history?.find(row => {
    if (row.category !== category) return false
    if (row.category === 'adoption') return row.animal_id === target
    if (row.category === 'donation') return row.campaign_id === target
    return true
  })
  return { id: submitted || existing?.id, setSubmitted, loading: userId && !history, error, existing }
}
