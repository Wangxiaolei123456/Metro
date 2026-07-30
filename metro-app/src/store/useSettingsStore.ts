import {create} from 'zustand';
import {NotificationSettings, PrivacySettings} from '@/types';
import {storage, STORAGE_KEYS} from '@/services/storage';

interface SettingsState {
  notification: NotificationSettings;
  privacy: PrivacySettings;
  init: () => Promise<void>;
  setNotification: (patch: Partial<NotificationSettings>) => Promise<void>;
  setPrivacy: (patch: Partial<PrivacySettings>) => Promise<void>;
}

const DEFAULT_NOTIF: NotificationSettings = {
  tripAlert: true,
  activityPush: true,
  airdropAlert: true,
};
const DEFAULT_PRIV: PrivacySettings = {
  locationEnabled: true,
  dataSharing: false,
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  notification: DEFAULT_NOTIF,
  privacy: DEFAULT_PRIV,
  async init() {
    const n = await storage.get<NotificationSettings>(STORAGE_KEYS.settings + ':notif');
    const p = await storage.get<PrivacySettings>(STORAGE_KEYS.settings + ':priv');
    set({
      notification: n ?? DEFAULT_NOTIF,
      privacy: p ?? DEFAULT_PRIV,
    });
  },
  async setNotification(patch) {
    const next = {...get().notification, ...patch};
    set({notification: next});
    await storage.set(STORAGE_KEYS.settings + ':notif', next);
  },
  async setPrivacy(patch) {
    const next = {...get().privacy, ...patch};
    set({privacy: next});
    await storage.set(STORAGE_KEYS.settings + ':priv', next);
  },
}));
