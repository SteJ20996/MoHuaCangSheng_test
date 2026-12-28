// v0.9.219 桌面版的兩顆鈕（使用者 2026-12-28「好的开始」）：離開遊戲、全螢幕開關。
// 殼（desktop/preload.js）給了 window.XIEYI_WIN 才出現；網頁版沒有，兩處都照舊藏著（.hidden，手柄也走不到）。
(() => {
  const W = window.XIEYI_WIN; if (!W || typeof W.quit !== 'function' || typeof W.setFull !== 'function') return;
  const $ = (id) => document.getElementById(id), game = () => window.XIEYI && XIEYI.game;
  for (const id of ['btn-quit', 'pause-quit', 'pause-full-row', 'start-full-row']) { const el = $(id); if (el) el.classList.remove('hidden'); }

  // 全螢幕：暫停面板「設定」與起始頁最下一行各一組開／關；F11 切的也跟著亮對的那一格
  let full = W.isFull ? W.isFull() : false;
  const show = () => { for (const id of ['pause-full', 'start-full']) { const sg = $(id); if (sg) for (const b of sg.querySelectorAll('button')) { const on = (b.dataset.v === '1') === full; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); } } };
  for (const id of ['pause-full', 'start-full']) { const sg = $(id); if (sg) sg.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; full = b.dataset.v === '1'; W.setFull(full); show(); }); }
  if (W.onFull) W.onFull((on) => { full = on; show(); });
  show();

  // 離開遊戲：起始頁直接關。暫停面板先存「繼續遊戲」再關；存不進去就先說一聲，再按一次才照樣關（跟「回到主頁」同一個規矩）
  { const b = $('btn-quit'); if (b) b.addEventListener('click', () => W.quit()); }
  { const b = $('pause-quit'); let arm = false, t = 0;
    const name = () => tr('離開遊戲', 'Quit Game', 'ゲームを終了');
    if (b) b.addEventListener('click', () => {
      const g = game(); clearTimeout(t);
      if (!arm && g && g.save() === false) {
        arm = true; b.classList.add('arm'); b.textContent = tr('沒存進去，再按一次照樣離開', 'Not saved. Press again to quit anyway', '保存できなかった。もう一度押せばそのまま終了');
        t = setTimeout(() => { arm = false; b.classList.remove('arm'); b.textContent = name(); }, 5000); return;
      }
      W.quit();
    }); }
})();
