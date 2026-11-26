import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import * as Three from 'three';

const native = Capacitor.isNativePlatform();
const snapshotKey = 'devourer.local.v1';
let lastSnapshot = '';
let flushQueue = Promise.resolve();

// WKWebView 存储意外被清理时，可从 App 的独立偏好存储恢复。
if (native && localStorage.length === 0) {
  try {
    const { value } = await Preferences.get({ key: snapshotKey });
    if (value) {
      for (const [key, item] of Object.entries(JSON.parse(value))) {
        if (typeof item === 'string') localStorage.setItem(key, item);
      }
    }
  } catch (error) { console.warn('App 本地备份读取失败', error); }
}

async function persist() {
  if (!native) return;
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) data[key] = localStorage.getItem(key);
  }
  const snapshot = JSON.stringify(data);
  if (snapshot === lastSnapshot) return;
  flushQueue = flushQueue.catch(() => {}).then(() => Preferences.set({ key: snapshotKey, value: snapshot }));
  await flushQueue;
  lastSnapshot = snapshot;
}

window.DevourNative = {
  isNative: native,
  Three,
  persist,
  async request(url, options) {
    const response = await CapacitorHttp.request({
      url, method: options.method || 'GET', headers: options.headers,
      data: options.body ? JSON.parse(options.body) : undefined,
      connectTimeout: 15000, readTimeout: 15000, responseType: 'json'
    });
    let data = response.data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); }
      catch (_) { throw new Error('云服务未返回有效数据，请稍后重试。'); }
    }
    if (response.status < 200 || response.status >= 300) throw new Error(data?.message || '云账号操作失败。');
    return data;
  },
  async exportSave(contents, filename) {
    const file = await Filesystem.writeFile({ path: filename, data: contents, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: '吞噬模拟器存档', files: [file.uri], dialogTitle: '保存或分享游戏存档' });
  }
};

if (native) {
  document.documentElement.classList.add('native-app');
  localStorage.setItem('controlMode', 'mobile');
  await App.addListener('appStateChange', async ({ isActive }) => {
    window.dispatchEvent(new CustomEvent('devour:app-state', { detail: { isActive } }));
    if (!isActive) await persist();
  }).catch(error => console.warn('App 状态监听未启用', error));
  document.addEventListener('click', event => {
    const anchor = event.target.closest?.('a[href]');
    if (anchor && /^https?:/.test(anchor.href)) {
      event.preventDefault();
      Browser.open({ url: anchor.href }).catch(error => console.warn('外部页面打开失败', error));
    }
  });
  setInterval(() => persist().catch(error => console.warn('本地备份保存失败', error)), 2000);
}

const script = document.createElement('script');
script.src = 'game.js';
document.body.appendChild(script);
