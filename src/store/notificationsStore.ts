import { create } from 'zustand'

type NotificationPreferences = {
  enabled: boolean
  sound: boolean
}

interface NotificationsState {
  prefs: NotificationPreferences
  setEnabled: (enabled: boolean) => void
  setSound: (sound: boolean) => void
  loadPrefs: () => void
}

const STORAGE_KEY = 'mc_notification_prefs'

export const useNotificationsStore = create<NotificationsState>((set) => ({
  prefs: { enabled: false, sound: false },
  setEnabled: (enabled) => {
    set((s) => {
      const prefs = { ...s.prefs, enabled }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
      return { prefs }
    })
  },
  setSound: (sound) => {
    set((s) => {
      const prefs = { ...s.prefs, sound }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
      return { prefs }
    })
  },
  loadPrefs: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const prefs = JSON.parse(raw) as NotificationPreferences
        set({ prefs })
      }
    } catch {
      // ignore
    }
  },
}))