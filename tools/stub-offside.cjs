// 이게 옾이야? 화면만 찍기 위한 가짜 offsideAPI: 실제 기록·바탕화면 없이 새 시작 상태로 띄운다
const { contextBridge } = require('electron')
contextBridge.exposeInMainWorld('offsideAPI', {
  getFieldInit: async () => ({ gradeIndex: 0, promoStreak: 0, finalStreak: 0, daily: null }),
  finishMatch: async () => {}, onEndMatchRequest: () => {}, saveCard: async () => null,
  getDex: async () => ({}), onDexUpdated: () => {},
})
