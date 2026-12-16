import { contextBridge, ipcRenderer } from 'electron';

export type TrayPopupAction =
  | 'togglePlay'
  | 'previous'
  | 'next'
  | 'toggleShuffle'
  | 'cycleRepeat'
  | 'toggleMute'
  | 'toggleLike'
  | 'startRadio'
  | 'openArtist'
  | 'openSong'
  | 'show'
  | 'hide'
  | 'quit';

contextBridge.exposeInMainWorld('MUZOTray', {
  getState: () => ipcRenderer.invoke('MUZO-tray:get-state'),
  onState: (callback: (state: unknown) => void) => {
    const handler = (_event: unknown, state: unknown) => callback(state);
    ipcRenderer.on('MUZO-tray:state', handler);
    return () => ipcRenderer.removeListener('MUZO-tray:state', handler);
  },
  onReset: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('MUZO-tray:reset', handler);
    return () => ipcRenderer.removeListener('MUZO-tray:reset', handler);
  },
  getPlaylists: () => ipcRenderer.invoke('MUZO-tray:get-playlists'),
  addToPlaylist: (playlistId: string) => ipcRenderer.invoke('MUZO-tray:add-to-playlist', playlistId),
  sendAction: (action: TrayPopupAction) => ipcRenderer.send('MUZO-tray:action', action),
  resize: (height: number) => ipcRenderer.send('MUZO-tray:resize', height),
  dismiss: () => ipcRenderer.send('MUZO-tray:dismiss'),
});
