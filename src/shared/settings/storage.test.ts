import { DEFAULT_SETTINGS, loadSettings, saveSettings, SETTINGS_KEY, storage } from './storage';

// 네이티브 모듈이 없는 Jest에서는 MMKV가 자체 메모리 구현을 쓴다
jest.mock('react-native-nitro-modules', () => ({ NitroModules: {} }));

beforeEach(() => storage.clearAll());

describe('설정 저장소', () => {
  it('저장된 값이 없으면 기본값(실물, 격자 ON)을 반환한다', () => {
    expect(loadSettings()).toEqual({ mode: 'real', showGrid: true });
  });

  it('저장한 설정을 그대로 읽는다', () => {
    saveSettings({ mode: 'mirror', showGrid: false });
    expect(loadSettings()).toEqual({ mode: 'mirror', showGrid: false });
  });

  it.each(['{', 'null', '1', '"text"', ''])('손상된 값 %j은 기본값으로 읽는다', (json) => {
    storage.set(SETTINGS_KEY, json);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('없거나 잘못된 필드만 기본값으로 채운다', () => {
    storage.set(SETTINGS_KEY, JSON.stringify({ mode: 'mirror' }));
    expect(loadSettings()).toEqual({ mode: 'mirror', showGrid: true });

    storage.set(SETTINGS_KEY, JSON.stringify({ mode: 'unknown', showGrid: false }));
    expect(loadSettings()).toEqual({ mode: 'real', showGrid: false });
  });
});
