export const App = jest.fn().mockImplementation(() => ({
  vault: {
    adapter: {
      read: jest.fn(),
      write: jest.fn(),
    },
    create: jest.fn(),
    createFolder: jest.fn(),
    getAbstractFileByPath: jest.fn(),
    delete: jest.fn(),
  },
  workspace: {
    getActiveViewOfType: jest.fn(),
  },
  setting: {
    open: jest.fn(),
    openTabById: jest.fn(),
  },
}));

export const Plugin = jest.fn().mockImplementation(() => ({
  addRibbonIcon: jest.fn(),
  addCommand: jest.fn(),
  addSettingTab: jest.fn(),
  registerDomEvent: jest.fn(),
  registerInterval: jest.fn(),
  loadData: jest.fn(),
  saveData: jest.fn(),
  manifest: { id: 'email-sync' },
}));

export const PluginSettingTab = jest.fn();
export const Setting = jest.fn().mockImplementation(() => ({
  setName: jest.fn().mockReturnThis(),
  setDesc: jest.fn().mockReturnThis(),
  addText: jest.fn().mockReturnThis(),
  addDropdown: jest.fn().mockReturnThis(),
  addToggle: jest.fn().mockReturnThis(),
  addButton: jest.fn().mockReturnThis(),
}));

export const Notice = jest.fn();
export const Modal = jest.fn();
export const MarkdownView = jest.fn();
export const Editor = jest.fn();
