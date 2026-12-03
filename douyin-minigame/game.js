'use strict';
const { PlatformManager } = require('./PlatformManager');
const sdk = typeof tt !== 'undefined' ? tt : null;
const pm = new PlatformManager('douyin', sdk);
pm.initShare('星际火力网：异星防线 — 单手满屏弹幕守卫战！', './og-cover.jpg');
if (typeof globalThis !== 'undefined') {
  globalThis.__STARFIRE_PLATFORM__ = pm;
}
