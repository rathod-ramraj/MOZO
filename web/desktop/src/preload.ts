import { contextBridge, ipcRenderer } from 'electron';
import {
  BRIDGE_CHANNEL,
  errorResponse,
  isBridgeRequest,
  type BridgeEvent,
  type BridgeEventMessage,
} from '@MUZO/shared/bridge';

/**
 * The desktop app's half of the bridge's relay transport, the one the
 * Firefox extension's content script (web/extension/entrypoints/relay.content.ts)
 * provides: the page's window messages go to the main process over IPC, and
 * the answers and pushes come back as window messages. The page's own code
 * (detectExtension, relayBridge) is unchanged.
 *
 * It runs in an isolated world, so the page can't reach ipcRenderer.
 */

/**
 * Tells the site it's the desktop app (web/app/src/config.ts), so it doesn't
 * ask for the extension, and gives its Settings page the app's own settings
 * (web/app/src/desktop.ts).
 */
contextBridge.exposeInMainWorld('MUZODesktop', {
  platform: process.platform,
  settings: {
    get: () => ipcRenderer.invoke('MUZO-desktop:settings'),
    set: (change: unknown) => ipcRenderer.invoke('MUZO-desktop:set-settings', change),
  },
  paths: {
    root: () => ipcRenderer.invoke('MUZO-app:get-root'),
  },
  downloads: {
    save: (name: string, extension: string, bytes: Uint8Array) =>
      ipcRenderer.invoke('MUZO-downloads:save', name, extension, bytes),
    saveLyrics: (name: string, extension: string, content: string) =>
      ipcRenderer.invoke('MUZO-downloads:save-lyrics', name, extension, content),
    readLyrics: (path: string) => ipcRenderer.invoke('MUZO-downloads:read-lyrics', path),
    saveAnimatedArt: (name: string, extension: string, bytes: Uint8Array) =>
      ipcRenderer.invoke('MUZO-downloads:save-animated-art', name, extension, bytes),
    findAnimatedArt: (query: { songPath?: string | null; title?: string | null; artist?: string | null; album?: string | null }) =>
      ipcRenderer.invoke('MUZO-downloads:find-animated-art', query),
    exists: (path: string) => ipcRenderer.invoke('MUZO-downloads:exists', path),
    list: () => ipcRenderer.invoke('MUZO-downloads:list'),
    remove: (path: string) => ipcRenderer.invoke('MUZO-downloads:remove', path),
    reveal: (path: string | null) => ipcRenderer.invoke('MUZO-downloads:reveal', path),
  },
  config: {
    get: () => ipcRenderer.invoke('MUZO-config:get'),
    set: (patch: unknown) => ipcRenderer.invoke('MUZO-config:set', patch),
  },
  playback: {
    get: () => ipcRenderer.invoke('MUZO-playback:get'),
    set: (state: unknown) => ipcRenderer.invoke('MUZO-playback:set', state),
    saveNow: (state: unknown) => ipcRenderer.send('MUZO-playback:save-now', state),
    updateThumbar: (state: {
      hasTrack: boolean;
      playing: boolean;
      hasNext: boolean;
      shuffle: boolean;
      repeat: 'off' | 'all' | 'one';
    }) => ipcRenderer.send('MUZO-playback:thumbar', state),
    onThumbarAction: (callback: (action: 'toggleShuffle' | 'previous' | 'togglePlay' | 'next' | 'cycleRepeat') => void) => {
      const handler = (_event: unknown, action: 'toggleShuffle' | 'previous' | 'togglePlay' | 'next' | 'cycleRepeat') =>
        callback(action);
      ipcRenderer.on('MUZO-playback:thumbar-action', handler);
      return () => ipcRenderer.removeListener('MUZO-playback:thumbar-action', handler);
    },
    updateTray: (state: {
      hasTrack: boolean;
      playing: boolean;
      hasNext: boolean;
      shuffle: boolean;
      repeat: 'off' | 'all' | 'one';
      muted: boolean;
      canRate: boolean;
      canRadio?: boolean;
      radioActive?: boolean;
      liked: boolean;
      title: string | null;
      artist: string | null;
      artworkUrl: string | null;
    }) => ipcRenderer.send('MUZO-playback:tray', state),
    onTrayAction: (
      callback: (
        action:
          | 'togglePlay'
          | 'previous'
          | 'next'
          | 'toggleShuffle'
          | 'cycleRepeat'
          | 'repeatOff'
          | 'repeatAll'
          | 'repeatOne'
          | 'toggleMute'
          | 'toggleLike'
          | 'startRadio'
          | 'openArtist'
          | 'openSong',
      ) => void,
    ) => {
      const handler = (
        _event: unknown,
        action:
          | 'togglePlay'
          | 'previous'
          | 'next'
          | 'toggleShuffle'
          | 'cycleRepeat'
          | 'repeatOff'
          | 'repeatAll'
          | 'repeatOne'
          | 'toggleMute'
          | 'toggleLike'
          | 'startRadio'
          | 'openArtist'
          | 'openSong',
      ) => callback(action);
      ipcRenderer.on('MUZO-playback:tray-action', handler);
      return () => ipcRenderer.removeListener('MUZO-playback:tray-action', handler);
    },
    onTrayRpc: (
      callback: (request: { id: number; type: 'getPlaylists' } | { id: number; type: 'addToPlaylist'; playlistId: string }) => void,
    ) => {
      const handler = (
        _event: unknown,
        request: { id: number; type: 'getPlaylists' } | { id: number; type: 'addToPlaylist'; playlistId: string },
      ) => callback(request);
      ipcRenderer.on('MUZO-playback:tray-rpc', handler);
      return () => ipcRenderer.removeListener('MUZO-playback:tray-rpc', handler);
    },
    sendTrayRpcResult: (result: {
      id: number;
      ok: boolean;
      playlists?: { playlistId: string; title: string }[];
      error?: string;
    }) => ipcRenderer.send('MUZO-playback:tray-rpc-result', result),
  },
  connect: {
    snapshot: () => ipcRenderer.invoke('MUZO-connect:snapshot'),
    set: (change: unknown) => ipcRenderer.invoke('MUZO-connect:set', change),
    pair: (id: string) => ipcRenderer.invoke('MUZO-connect:pair', id),
    cancelPairing: () => ipcRenderer.invoke('MUZO-connect:cancel-pairing'),
    forget: (id: string) => ipcRenderer.invoke('MUZO-connect:forget', id),
    rescan: () => ipcRenderer.invoke('MUZO-connect:rescan'),
    send: (id: string, message: unknown) => ipcRenderer.invoke('MUZO-connect:send', id, message),
    onEvent: (callback: (event: unknown) => void) => {
      const handler = (_event: unknown, value: unknown) => callback(value);
      ipcRenderer.on('MUZO-connect:event', handler);
      return () => ipcRenderer.removeListener('MUZO-connect:event', handler);
    },
  },
  windowControls: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },
  window: {
    state: () => ipcRenderer.invoke('MUZO-window:state'),
    setFullScreen: (on: boolean) => ipcRenderer.invoke('MUZO-window:set-fullscreen', on),
    onStateChange: (callback: (state: { maximized: boolean; fullscreen: boolean }) => void) => {
      const handler = (_event: unknown, value: { maximized: boolean; fullscreen: boolean }) => callback(value);
      ipcRenderer.on('MUZO-desktop:window-state', handler);
      return () => ipcRenderer.removeListener('MUZO-desktop:window-state', handler);
    },
  },
  openExternal: (url: string) => ipcRenderer.send('MUZO-desktop:open-external', url),
  // Bit-Perfect (WASAPI Exclusive) is Windows-only: elsewhere the page sees no bridge and keeps shared output.
  exclusiveAudio: process.platform !== 'win32' ? undefined : {
    supported: () => ipcRenderer.invoke('MUZO-exclusive:supported'),
    capabilities: () => ipcRenderer.invoke('MUZO-exclusive:capabilities'),
    listDevices: () => ipcRenderer.invoke('MUZO-exclusive:devices'),
    state: () => ipcRenderer.invoke('MUZO-exclusive:state'),
    start: (options: unknown) => ipcRenderer.invoke('MUZO-exclusive:start', options),
    pause: () => ipcRenderer.invoke('MUZO-exclusive:pause'),
    resume: () => ipcRenderer.invoke('MUZO-exclusive:resume'),
    seek: (sec: number) => ipcRenderer.invoke('MUZO-exclusive:seek', sec),
    stop: () => ipcRenderer.invoke('MUZO-exclusive:stop'),
    onStateChange: (callback: (state: unknown) => void) => {
      const handler = (_event: unknown, state: unknown) => callback(state);
      ipcRenderer.on('MUZO-exclusive:state', handler);
      return () => ipcRenderer.removeListener('MUZO-exclusive:state', handler);
    },
  },
});

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window || event.origin !== location.origin) return;
  if (!isBridgeRequest(event.data)) return;
  const request = event.data;
  ipcRenderer
    .invoke('MUZO-bridge:call', request)
    .then((response: unknown) => {
      if (response) window.postMessage(response, location.origin);
    })
    .catch((error: unknown) => window.postMessage(errorResponse(request.id, 'internal', String(error)), location.origin));
});

ipcRenderer.on('MUZO-bridge:event', (_event, payload: BridgeEvent) => {
  const message: BridgeEventMessage = { channel: BRIDGE_CHANNEL, direction: 'event', payload };
  window.postMessage(message, location.origin);
});
