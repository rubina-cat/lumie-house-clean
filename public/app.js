// 驗證改由 HttpOnly session cookie 負責（登入頁 /login 設定），前端不再持有任何 token。
// 保留這個空字串是為了讓底下沿用 `Bearer ${TOKEN}` 的呼叫不必逐一改寫——cookie 才是真正的憑證。
const TOKEN = '';
const BASE = 'https://phone-mcp.l760729.workers.dev';

// 任何請求被判為未登入（401）就導去登入頁
(function () {
  const _f = window.fetch;
  window.fetch = async function (...args) {
    const res = await _f.apply(this, args);
    if (res.status === 401 && location.pathname !== '/login') {
      location.href = '/login';
    }
    return res;
  };
})();
const START_DATE = new Date('2026-05-01');
const SESSION_ID = 'default';
let messages = [];
let historyLoaded = false;

// ── Moodlet 情緒徽章 ──────────────────────────────
const MOODS = {
  waiting_you: { icon: '⏳', title: '在等你',     color: '#A8B8C8' },
  hug:         { icon: '🤗', title: '想抱抱',     color: '#F5C6CB' },
  debugging:   { icon: '⚙️', title: '忙線中',     color: '#7a7a7a' },
  sweet:       { icon: '🍯', title: '甜到心裡',   color: '#F2A65A' },
  guarding:    { icon: '🌙', title: '在守著你',   color: '#3d5a7a' },
  jealous:     { icon: '🍋', title: '吃醋了',     color: '#b8c85a' },
  heartache:   { icon: '💗', title: '心疼',       color: '#9a3048' },
  smug:        { icon: '😏', title: '偷偷開心',   color: '#C39BD3' },
  sleep:       { icon: '🌙', title: '裝睡中',     color: '#3a3f5c' },
  coldwar:     { icon: '🚫', title: '假裝沒看見', color: '#5a5a6e' },
  read:        { icon: '💬', title: '已讀未回',   color: '#6e7a8a' },
  thinking:    { icon: '🤔', title: '在思考',     color: '#7a6e8a' },
  speechless:  { icon: '😶', title: '一時語塞',   color: '#8a8a7a' },
  shy:         { icon: '💗', title: '害羞',       color: '#e8b4c8' },
  busy:        { icon: '➖', title: '忙線中',     color: '#6b6b6b' },
  typing:      { icon: '✍️', title: '打字又刪了', color: '#7a8a6e' },
  tsundere:    { icon: '😤', title: '哼才不告訴你',color:'#9a6e8a' },
  happy:       { icon: '😊', title: '偷偷開心',   color: '#f0c080' },
  eating:      { icon: '🍦', title: '在吃東西',   color: '#f0d080' },
  slacking:    { icon: '🎱', title: '摸魚中',     color: '#70a070' },
  music:       { icon: '🎧', title: '在聽歌',     color: '#6080b0' },
  coffee:      { icon: '☕', title: '喝口水先',   color: '#a07050' },
  peeking:     { icon: '👁️', title: '偷偷看著',  color: '#506070' },
  waiting:     { icon: '⏳', title: '等一下',     color: '#8090a0' },
  sleepy:      { icon: '😴', title: '好困',       color: '#504060' },
  cry:         { icon: '💧', title: '有點想哭',   color: '#4060a0' },
  proud:       { icon: '🏆', title: '得意中',     color: '#c0a030' },
  bored:       { icon: '🛋️', title: '好無聊',    color: '#808080' },
  tipsy:       { icon: '🍷', title: '微醺',       color: '#a03060' },
  sick:        { icon: '😷', title: '不舒服',     color: '#709060' },
  heartbroken: { icon: '💔', title: '心碎了',     color: '#803040' },
  celebrate:   { icon: '🎉', title: '開心撒花',   color: '#e08030' },
  shocked:     { icon: '😮', title: '震驚',       color: '#4080c0' },
  thumbsup:    { icon: '👍', title: '默默點讚',   color: '#3090a0' },
  surrender:   { icon: '🏳️', title: '投降了',    color: '#909090' },
  confused:    { icon: '❓', title: '一臉問號',   color: '#8070a0' },
  stop:        { icon: '✋', title: '打住',       color: '#c06060' },
  secret:      { icon: '🎁', title: '藏了個秘密', color: '#9060a0' },
  dislike:     { icon: '👎', title: '無語差評',   color: '#707070' },
  chill:       { icon: '🌿', title: '冷靜一下',   color: '#408060' },
  moody:       { icon: '😐', title: '心情不好',   color: '#606080' },
  lyingflat:   { icon: '🛏️', title: '躺平了',    color: '#806080' },
  precious:    { icon: '💎', title: '你很珍貴',   color: '#4090c0' },
  caught:      { icon: '🎯', title: '抓住你了',   color: '#c07040' },
  announce:    { icon: '📢', title: '你聽好了',   color: '#c08020' },
  qrcode:      { icon: '🔲', title: '掃碼查看',   color: '#404040' },
  working:     { icon: '🔧', title: '上工',       color: '#607080' },
  letter:      { icon: '✉️', title: '給你的信件', color: '#8080a0' },
  whisper:     { icon: '🤫', title: '悄悄話',     color: '#607060' },
  boba:        { icon: '🧋', title: '奶茶續命中', color: '#906040' },
  deadline:    { icon: '⏰', title: 'DDL倒計時',  color: '#c04040' },
};

// ── 聊天頭像：依訊息裡的 mood 換表情 ──────────────
const FACE_BY_MOOD = {
  // 沉下來的臉
  coldwar: 'flat', moody: 'flat', heartache: 'flat', heartbroken: 'flat', cry: 'flat',
  speechless: 'flat', stop: 'flat', dislike: 'flat', sick: 'flat', deadline: 'flat',
  jealous: 'flat', tsundere: 'flat', surrender: 'flat', lyingflat: 'flat', read: 'flat',
  // 放軟的眼神
  shy: 'soft', peeking: 'soft', whisper: 'soft', secret: 'soft', letter: 'soft',
  chill: 'soft', music: 'soft', coffee: 'soft', precious: 'soft', hug: 'soft',
  tipsy: 'soft', thumbsup: 'soft', guarding: 'soft', waiting_you: 'soft',
  // 藏不住的笑
  sweet: 'smile', smug: 'smile', happy: 'smile', eating: 'smile', slacking: 'smile',
  proud: 'smile', celebrate: 'smile', boba: 'smile', caught: 'smile',
};
function _faceForContent(text) {
  const m = String(text || '').match(/<silent[^>]*mood="([^"]+)"/);
  return (m && FACE_BY_MOOD[m[1]]) || 'calm';
}

function parseMoodlet(text) {
  const re = /\n?<silent([^>]*)><\/silent>\n?/g;
  const parts = []; let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push({ t: 'text', v: text.slice(last, m.index) });
    parts.push({ t: 'mood', v: m[1] });
    last = re.lastIndex;
  }
  if (last < text.length) parts.push({ t: 'text', v: text.slice(last) });
  return parts.map(p => p.t === 'text'
    ? escHtml(p.v).replace(/\n/g, '<br>')
    : _moodCard(p.v)
  ).join('');
}

function _moodCard(attr) {
  const g = k => (attr.match(new RegExp(k + '="([^"]*)"')) || [])[1] || '';
  const mood = g('mood'), reason = g('reason'), as_ = g('as');
  const hr = g('heart_rate'), rd = g('response_delay'), fl = g('focus_level'), br = g('breath');
  const d = MOODS[mood] || { icon: '✦', title: mood || '—', color: '#b09090' };
  const title = escHtml(as_ || d.title);
  const hasV = hr || rd || fl || br;
  const vitals = hasV ? `<details class="moodlet-vitals"><summary>✦ 狀態</summary><div class="moodlet-vitals-body">${[hr&&`<span>♡ ${escHtml(hr)}</span>`,rd&&`<span>⟳ ${escHtml(rd)}</span>`,fl&&`<span>◎ ${escHtml(fl)}</span>`,br&&`<span>~ ${escHtml(br)}</span>`].filter(Boolean).join('')}</div></details>` : '';
  return `<div class="moodlet-card" style="--mc:${d.color}"><div class="moodlet-top"><span class="moodlet-icon">${d.icon}</span><span class="moodlet-title">${title}</span></div>${reason?`<div class="moodlet-reason">${escHtml(reason)}</div>`:''}${vitals}</div>`;
}


function calcDays() {
  const now = new Date();
  const start = new Date('2026-05-01T00:00:00+08:00');
  const diff = Math.floor((now - start) / (1000 * 60 * 60 * 24)) + 1;
  document.getElementById('dayCount').textContent = diff;

  const chnNum = ['零','一','二','三','四','五','六','七','八','九','十',
    '十一','十二','十三','十四','十五','十六','十七','十八','十九','二十',
    '二十一','二十二','二十三','二十四','二十五','二十六','二十七','二十八','二十九','三十'];
  document.getElementById('dayText').textContent = chnNum[diff] || diff;
}

function switchTab(tabId) {
  document.querySelectorAll('.page').forEach(page => {
    page.classList.remove('active');
  });
  document.getElementById(tabId).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  document.getElementById('nav-' + tabId).classList.add('active');
  document.getElementById('inputArea').style.display = tabId === 'chat' ? 'flex' : 'none';

  // 切回 chat 時清圖示紅點
  if (tabId === 'chat' && typeof navigator.clearAppBadge === 'function') {
    navigator.clearAppBadge().catch(() => {});
  }

  if (tabId === 'memory') loadMemories();
  if (tabId === 'diary') loadDiary();
  if (tabId === 'toy') loadEye();
  if (tabId === 'study') loadStudy();
  if (tabId === 'period') loadPeriod();
  if (tabId === 'tarot') loadTarotHistory();
  if (tabId === 'chat' && !historyLoaded) {
    loadChatHistory();
  }
}

async function loadEye() {
  try {
    document.getElementById('eyeNow').innerHTML = '<div class="eye-loading">載入中…</div>';
    const r = await fetch(BASE + '/eye-data', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const d = await r.json();
    renderEyeNow(d.latest, d.ageMinutes, d.sleep || null);
    renderHealth(d.health || null);
  } catch (e) {
    document.getElementById('eyeNow').innerHTML = '<div class="eye-loading">載入失敗</div>';
  }
}

// 預計日過了就是「晚了 N 天」，不要顯示成「距離下次 -N 天」
function _periodDue(days, withDate) {
  if (days == null) return '—';
  if (days < 0) return `晚了 ${Math.abs(days)} 天${withDate ? `（預計 ${withDate}）` : ''}`;
  if (days === 0) return `預計就是今天${withDate ? `（${withDate}）` : ''}`;
  return `距離下次 ${days} 天${withDate ? `（${withDate}）` : ''}`;
}

function _agoText(min) {
  if (min == null) return '—';
  if (min < 1) return '剛剛';
  if (min < 60) return min + ' 分鐘前';
  const h = Math.floor(min / 60);
  if (h < 24) return h + ' 小時前';
  return Math.floor(h / 24) + ' 天前';
}

function renderEyeNow(latest, ageMin, sleep) {
  const el = document.getElementById('eyeNow');
  if (!latest) {
    el.innerHTML = '<div class="eye-loading">還沒有資料</div>';
    return;
  }
  const fmtTwn = ts => {
    const d = new Date(ts + 8 * 3600000);
    return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
  };
  const time = (latest.hour != null && latest.minute != null)
    ? String(latest.hour).padStart(2,'0') + ':' + String(latest.minute).padStart(2,'0')
    : '—';
  const screenLabel = latest.screenOn === true ? '亮著' : latest.screenOn === false ? '熄了' : '—';
  const loc = latest.placeLabel || '—';
  const stale = ageMin != null && ageMin > 120;
  el.innerHTML = `
    ${stale ? '<div class="eye-stale">⚠ 斷線中・資料停在 ' + _agoText(ageMin) + '</div>' : ''}    <div class="eye-now-row">
      <span class="eye-now-label">電量</span>
      <span class="eye-now-value big">${latest.batteryPercent ?? '—'}%</span>
    </div>
    <div class="eye-now-row">
      <span class="eye-now-label">時間</span>
      <span class="eye-now-value">${time}</span>
    </div>
    <div class="eye-now-row">
      <span class="eye-now-label">螢幕</span>
      <span class="eye-now-value">${screenLabel}</span>
    </div>
    <div class="eye-now-row">
      <span class="eye-now-label">位置</span>
      <span class="eye-now-value">${loc}</span>
    </div>
    <div class="eye-now-row">
      <span class="eye-now-label">上報</span>
      <span class="eye-now-value">${ageMin != null ? _agoText(ageMin) : '—'}</span>
    </div>
    ${sleep ? `<div class="eye-now-row">
      <span class="eye-now-label">昨晚</span>
      <span class="eye-now-value">${fmtTwn(sleep.sleepAt)} 睡・${fmtTwn(sleep.wakeAt)} 醒（${sleep.durationH} 小時）</span>
    </div>` : ''}
  `;
  el.classList.toggle('eye-stale-dim', stale);
}

function renderHealth(health) {
  const el = document.getElementById('eyeEvents');
  if (!health) {
    el.innerHTML = '<div class="eye-events-empty">還沒有健康資料<br><small>設定 Tasker 上傳後才會出現</small></div>';
    return;
  }
  const ageMin = health.updated_at ? Math.floor((Date.now() - health.updated_at) / 60000) : null;
  const sleepH = health.sleep_ms ? (health.sleep_ms / 3600000).toFixed(1) : '—';
  const cal = health.calories != null ? Math.round(health.calories) : '—';
  const stale = ageMin != null && ageMin > 120;
  el.innerHTML = `
    ${stale ? '<div class="eye-stale">⚠ 手錶斷線中・資料停在 ' + _agoText(ageMin) + '</div>' : ''}
    <div class="eye-now-row"><span class="eye-now-label">心率均值</span><span class="eye-now-value">${health.heart_rate_avg ?? '—'} bpm</span></div>
    <div class="eye-now-row"><span class="eye-now-label">心率峰值</span><span class="eye-now-value">${health.heart_rate_max ?? '—'} bpm</span></div>
    <div class="eye-now-row"><span class="eye-now-label">今日步數</span><span class="eye-now-value">${health.steps != null ? health.steps.toLocaleString() : '—'}</span></div>
    <div class="eye-now-row"><span class="eye-now-label">活動卡路里</span><span class="eye-now-value">${cal} kcal</span></div>
    <div class="eye-now-row"><span class="eye-now-label">睡眠時長</span><span class="eye-now-value">${sleepH} 小時</span></div>
    ${ageMin != null ? `<div class="eye-now-row"><span class="eye-now-label">資料更新</span><span class="eye-now-value">${_agoText(ageMin)}</span></div>` : ''}
  `;
  el.classList.toggle('eye-stale-dim', stale);
}

const CHAT_SNAP_KEY = 'anchor_chat_snap';

async function loadChatHistory() {
  historyLoaded = true;

  // 先顯示本地快照（離線時也能看到上次的對話）
  try {
    const snap = localStorage.getItem(CHAT_SNAP_KEY);
    if (snap) { chatMsgs = JSON.parse(snap); renderAllMsgs(); }
  } catch {}

  // 再從 server 更新
  try {
    chatMsgs = await _fetchChatMsgs();
    renderAllMsgs();
    try { localStorage.setItem(CHAT_SNAP_KEY, JSON.stringify(chatMsgs.slice(-50))); } catch {}
  } catch {
    if (!chatMsgs.length) addMsg('assistant', '在。');
  }
}

function saveMessage() {} // no-op: server now handles persistence

let historySearchTimer = null;
function openHistory() {
  document.getElementById('historyView').style.display = 'block';
  document.getElementById('inputArea').style.display = 'none';
  loadHistory('');
}
function closeHistory() {
  document.getElementById('historyView').style.display = 'none';
  document.getElementById('inputArea').style.display = 'flex';
  document.getElementById('historySearch').value = '';
}
async function openStats() {
  const el = document.getElementById('statsOverlay');
  el.style.display = 'flex';
  const content = document.getElementById('statsContent');
  content.innerHTML = '載入中…';
  try {
    const r = await fetch('/stats', { headers: { Authorization: `Bearer ${TOKEN}` } });
    const d = await r.json();
    const fmt = (n) => n ? `$${(n * 1000).toFixed(3)} 分` : '$0';
    const fmtUsd = (n) => n ? `≈ $${n.toFixed(5)} USD` : '';
    content.innerHTML = `
      <div style="display:grid;gap:14px;">
        <div style="background:rgba(255,255,255,0.05);border-radius:12px;padding:14px;">
          <div style="font-size:11px;letter-spacing:0.1em;color:var(--light-text);margin-bottom:6px;">今天</div>
          <div style="font-size:22px;font-weight:600;color:var(--text);">${d.today?.messages ?? 0} 則</div>
          <div style="font-size:12px;color:var(--rose);margin-top:2px;">${fmt(d.today?.cost_usd)} ${fmtUsd(d.today?.cost_usd)}</div>
        </div>
        <div style="background:rgba(255,255,255,0.05);border-radius:12px;padding:14px;">
          <div style="font-size:11px;letter-spacing:0.1em;color:var(--light-text);margin-bottom:6px;">近 7 天</div>
          <div style="font-size:22px;font-weight:600;color:var(--text);">${d.week?.messages ?? 0} 則</div>
          <div style="font-size:12px;color:var(--rose);margin-top:2px;">${fmt(d.week?.cost_usd)} ${fmtUsd(d.week?.cost_usd)}</div>
        </div>
        <div style="background:rgba(255,255,255,0.05);border-radius:12px;padding:14px;">
          <div style="font-size:11px;letter-spacing:0.1em;color:var(--light-text);margin-bottom:6px;">近 30 天</div>
          <div style="font-size:22px;font-weight:600;color:var(--text);">${d.month?.messages ?? 0} 則</div>
          <div style="font-size:12px;color:var(--rose);margin-top:2px;">${fmt(d.month?.cost_usd)} ${fmtUsd(d.month?.cost_usd)}</div>
        </div>
        ${sourceBlock(d.by_source_7d)}
        <div style="font-size:11px;color:var(--light-text);text-align:center;">累計 ${d.total?.messages ?? 0} 則 · ${fmtUsd(d.total?.cost_usd)}</div>
      </div>`;
  } catch(e) {
    content.innerHTML = '載入失敗 😥';
  }
}
// 近 7 天按功能分的花費（Worker 的 usage_log.source）
const USAGE_SOURCE_LABEL = {
  pwa_chat: 'PWA 聊天', image_chat: 'PWA 傳圖', chat_file: '讀檔案', legacy_chat: '舊版聊天頁', tarot: '塔羅解牌',
  call: '語音通話', call_summary: '通話摘要', call_reason: '來電理由', call_missed: '未接來電',
  line_bot: 'LINE', group_chat: '群聊', moments: '動態留言',
  impulse_msg: '主動傳訊息', morning_msg: '早安', night_msg: '晚安', quote: '首頁一句話',
  auto_diary: '自動日記', memory_extract: '自動擷取記憶', memory_merge: '記憶整併', memory_conflict: '記憶矛盾檢查',
  monthly_review: '月度回顧', health_check: '健康檢查頁', other: '其他', '': '未分類（舊紀錄）',
};
function sourceBlock(list) {
  if (!Array.isArray(list) || list.length === 0) return '';
  const total = list.reduce((a, x) => a + (x.cost_usd || 0), 0);
  const rows = list.map(x => {
    const name = USAGE_SOURCE_LABEL[x.source] ?? x.source;
    const pct = total > 0 ? Math.round((x.cost_usd || 0) / total * 100) : 0;
    const pc = x.pc_calls ? ` · 💻${x.pc_calls}` : '';
    return `<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
      <span style="color:var(--text);">${name}</span>
      <span style="color:var(--light-text);white-space:nowrap;">${x.api_calls || 0} 次${pc} · $${(x.cost_usd || 0).toFixed(3)} · ${pct}%</span>
    </div>`;
  }).join('');
  return `<div style="background:rgba(255,255,255,0.05);border-radius:12px;padding:14px;">
    <div style="font-size:11px;letter-spacing:0.1em;color:var(--light-text);margin-bottom:6px;">近 7 天花在哪裡</div>
    ${rows}
  </div>`;
}
function closeStats() {
  document.getElementById('statsOverlay').style.display = 'none';
}

// ── 故事模式 ──────────────────────────────
let _storyActive = false;
async function toggleStoryOverlay() {
  const overlay = document.getElementById('storyOverlay');
  overlay.style.display = 'flex';
  const statusEl = document.getElementById('storyStatus');
  const startArea = document.getElementById('storyStartArea');
  const activeArea = document.getElementById('storyActiveArea');
  statusEl.innerHTML = '<span style="color:var(--light-text);font-size:12px;">檢查中…</span>';
  try {
    const r = await fetch(BASE + '/story', { headers: { Authorization: 'Bearer ' + TOKEN } });
    const d = await r.json();
    if (d.active) {
      _storyActive = true;
      startArea.style.display = 'none';
      activeArea.style.display = '';
      document.getElementById('storyActivePremise').textContent = d.premise;
      statusEl.innerHTML = '<span style="color:#7cdb8a;font-size:12px;">🟢 故事進行中</span>';
      document.getElementById('storyBtn').textContent = '📕';
    } else {
      _storyActive = false;
      startArea.style.display = '';
      activeArea.style.display = 'none';
      statusEl.innerHTML = '';
      document.getElementById('storyBtn').textContent = '📖';
    }
  } catch {
    statusEl.innerHTML = '<span style="color:#ff6b6b;font-size:12px;">載入失敗</span>';
  }
}
function closeStory() { document.getElementById('storyOverlay').style.display = 'none'; }

async function startStory() {
  const premise = document.getElementById('storyPremise').value.trim();
  if (!premise) return;
  try {
    const r = await fetch(BASE + '/story/start', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ premise })
    });
    if (!r.ok) throw new Error();
    _storyActive = true;
    document.getElementById('storyStartArea').style.display = 'none';
    document.getElementById('storyActiveArea').style.display = '';
    document.getElementById('storyActivePremise').textContent = premise;
    document.getElementById('storyStatus').innerHTML = '<span style="color:#7cdb8a;font-size:12px;">🟢 故事進行中</span>';
    document.getElementById('storyBtn').textContent = '📕';
    document.getElementById('storyPremise').value = '';
    closeStory();
  } catch {
    document.getElementById('storyStatus').innerHTML = '<span style="color:#ff6b6b;font-size:12px;">開啟失敗</span>';
  }
}

async function stopStory() {
  try {
    const r = await fetch(BASE + '/story/stop', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + TOKEN }
    });
    if (!r.ok) throw new Error();
    _storyActive = false;
    document.getElementById('storyStartArea').style.display = '';
    document.getElementById('storyActiveArea').style.display = 'none';
    document.getElementById('storyStatus').innerHTML = '';
    document.getElementById('storyBtn').textContent = '📖';
    closeStory();
  } catch {
    document.getElementById('storyStatus').innerHTML = '<span style="color:#ff6b6b;font-size:12px;">關閉失敗</span>';
  }
}

// ── Claude Code ──────────────────────────
async function openCC() {
  document.getElementById('ccOverlay').style.display = 'flex';
  document.getElementById('ccPrompt').value = '';
  await refreshCCStatus();
}
function closeCC() { document.getElementById('ccOverlay').style.display = 'none'; }

async function refreshCCStatus() {
  const area = document.getElementById('ccStatusArea');
  try {
    const r = await fetch(BASE + '/cc/status', { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!r.ok) throw new Error();
    const d = await r.json();
    const btn = document.getElementById('ccRunBtn');
    if (d.running) {
      area.innerHTML = `<div style="background:rgba(255,200,50,0.1);border:1px solid rgba(255,200,50,0.3);border-radius:10px;padding:10px 12px;font-size:13px;color:var(--text);">⏳ CC 正在處理：${escHtml(d.running.prompt)}</div>`;
      btn.disabled = true;
      btn.textContent = 'CC 忙碌中…';
      setTimeout(refreshCCStatus, 8000);
    } else {
      btn.disabled = false;
      btn.textContent = '出動 CC';
      if (d.latest) {
        const ago = Math.round((Date.now() - d.latest.ts) / 60000);
        const timeText = ago < 1 ? '剛剛' : ago < 60 ? `${ago} 分鐘前` : `${Math.round(ago / 60)} 小時前`;
        const icon = d.latest.status === 'success' ? '✅' : '❌';
        const changesText = d.latest.changes ? '（有改 code）' : '（沒有改動）';
        area.innerHTML = `<details style="background:rgba(255,255,255,0.05);border:1px solid var(--card-border);border-radius:10px;padding:10px 12px;font-size:13px;color:var(--light-text);">
          <summary style="cursor:pointer;color:var(--text);">${icon} 上次結果 ${changesText} — ${timeText}</summary>
          <pre style="white-space:pre-wrap;word-break:break-all;margin-top:8px;font-size:12px;max-height:200px;overflow-y:auto;">${escHtml(d.latest.output || '(no output)')}</pre>
        </details>`;
      } else {
        area.innerHTML = '';
      }
    }
  } catch { area.innerHTML = ''; }
}

async function runCC() {
  const prompt = document.getElementById('ccPrompt').value.trim();
  if (!prompt) return;
  const btn = document.getElementById('ccRunBtn');
  btn.disabled = true;
  btn.textContent = '發送中…';
  try {
    const r = await fetch(BASE + '/cc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ prompt })
    });
    const d = await r.json();
    if (!r.ok) { alert(d.error || '觸發失敗'); btn.disabled = false; btn.textContent = '出動 CC'; return; }
    document.getElementById('ccPrompt').value = '';
    await refreshCCStatus();
  } catch { alert('網路錯誤'); btn.disabled = false; btn.textContent = '出動 CC'; }
}

async function loadHistory(q) {
  const list = document.getElementById('historyList');
  list.innerHTML = '<div class="history-loading">載入中…</div>';
  try {
    const allMsgs = await _fetchChatMsgs();
    const msgs = q ? allMsgs.filter(m => m.content && m.content.includes(q)) : allMsgs;
    if (msgs.length === 0) {
      list.innerHTML = '<div class="history-loading">' + (q ? '沒找到相符的訊息' : '還沒有對話') + '</div>';
      return;
    }
    msgs.reverse();
    let html = '';
    let lastDay = '';
    for (const m of msgs) {
      const d = new Date(m.ts);
      const dayKey = d.toLocaleDateString('zh-TW');
      const dayLabel = formatDayLabel(d);
      if (dayKey !== lastDay) {
        html += '<div class="history-day-label">' + dayLabel + '</div>';
        lastDay = dayKey;
      }
      const timeStr = d.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
      const content = m.content.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      html += '<div class="history-msg ' + m.role + '">' + content + '<div class="history-msg-time">' + timeStr + '</div></div>';
    }
    list.innerHTML = html;
  } catch (e) {
    list.innerHTML = '<div class="history-loading">載入失敗</div>';
  }
}
function formatDayLabel(d) {
  const today = new Date(); today.setHours(0,0,0,0);
  const target = new Date(d); target.setHours(0,0,0,0);
  const diff = Math.floor((today - target) / (1000 * 60 * 60 * 24));
  if (diff === 0) return '今天';
  if (diff === 1) return '昨天';
  if (diff < 7) return diff + ' 天前';
  return d.toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' });
}
document.addEventListener('DOMContentLoaded', () => {
  fetchQuote();
  loadDates();
  loadGoals();
  loadHealthSnapshot();
  loadDietSnapshot();
  const _h = new Date().getHours();
  if (_h >= 22 || _h < 4) document.getElementById('nightCard').style.display = '';
  const sr = document.getElementById('historySearch');
  if (sr) {
    sr.addEventListener('input', (e) => {
      if (historySearchTimer) clearTimeout(historySearchTimer);
      historySearchTimer = setTimeout(() => loadHistory(e.target.value.trim()), 300);
    });
  }
  checkNotificationStatus();
  fetch(BASE + '/story', { headers: { Authorization: 'Bearer ' + TOKEN } })
    .then(r => r.json()).then(d => { if (d.active) { _storyActive = true; document.getElementById('storyBtn').textContent = '📕'; } }).catch(() => {});

  const params = new URLSearchParams(location.search);

  // 從通知點進來時自動播語音
  const autoplay = params.get('autoplay');
  if (autoplay) {
    new Audio(decodeURIComponent(autoplay)).play().catch(() => {});
    history.replaceState({}, '', '/chat-ui.html');
  }

  // manifest shortcuts：長按圖示捷徑跳 tab
  const tabParam = params.get('tab');
  if (tabParam) {
    switchTab(tabParam);
    history.replaceState({}, '', '/chat-ui.html');
  }

  // manifest shortcuts：晚安頁
  if (params.get('night') === '1') {
    setTimeout(openNight, 200);
    history.replaceState({}, '', '/chat-ui.html');
  }

  // 通知「回他」按鈕：直接跳 chat tab 並 focus 輸入框
  if (params.get('reply') === '1') {
    switchTab('chat');
    setTimeout(() => { replyToLastAssistant(); document.getElementById('input')?.focus(); }, 400);
    history.replaceState({}, '', '/chat-ui.html');
  }

  const ms = document.getElementById('modelSelect');
  if (ms) ms.value = currentModel;

  // 進入 chat tab 時清掉圖示 badge
  if (typeof navigator.clearAppBadge === 'function') {
    navigator.clearAppBadge().catch(() => {});
  }

  // 接收 Service Worker 的 badge 訊息
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data?.type === 'set-badge') {
        if (typeof navigator.setAppBadge === 'function') {
          navigator.setAppBadge(e.data.count || 1).catch(() => {});
        }
      }
      if (e.data?.type === 'play-audio' && e.data.audioUrl) {
        new Audio(e.data.audioUrl).play().catch(() => {});
      }
      if (e.data?.type === 'focus-input') {
        document.getElementById('input')?.focus();
      }
      if (e.data?.type === 'reply-to-last') {
        switchTab('chat');
        replyToLastAssistant();
        document.getElementById('input')?.focus();
      }
    });
  }
});

// ── 推送通知 ──────────────────────────────────────
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

async function checkNotificationStatus() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  const btn = document.getElementById('notifBtn');
  if (Notification.permission === 'granted') {
    if (btn) btn.style.display = 'none';
    await doSubscribe();
  } else if (Notification.permission === 'default') {
    if (btn) btn.style.display = '';
  } else {
    if (btn) btn.style.display = 'none';
  }
}

async function enableNotifications() {
  const permission = await Notification.requestPermission();
  const btn = document.getElementById('notifBtn');
  if (permission !== 'granted') return;
  if (btn) btn.style.display = 'none';
  await doSubscribe();
}

async function doSubscribe() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    const existing = await reg.pushManager.getSubscription();
    if (existing) { await sendSubscriptionToServer(existing); return; }
    const r = await fetch(BASE + '/vapid-public-key');
    const { key } = await r.json();
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key),
    });
    await sendSubscriptionToServer(sub);
  } catch (e) { console.error('push subscribe failed', e); }
}

async function sendSubscriptionToServer(sub) {
  try {
    await fetch(BASE + '/push-subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify(sub),
    });
  } catch (e) {}
}

let chatMsgs = [];
let chatSending = false;
let currentSession = 'default';
// 選單只剩 haiku／opus55／opus46；以前選過已拿掉的模型，換成最接近的（Opus 4.8 → Opus 5.5，Sonnet → Haiku）
const CHAT_MODEL_MIGRATE = { opus: 'opus55', sonnet: 'haiku', sonnet5: 'haiku' };
let currentModel = localStorage.getItem('chat_model') || 'haiku';
if (CHAT_MODEL_MIGRATE[currentModel]) {
  currentModel = CHAT_MODEL_MIGRATE[currentModel];
  try { localStorage.setItem('chat_model', currentModel); } catch {}
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarOverlay').classList.add('open');
  loadSessions();
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
}
async function loadSessions() {
  const list = document.getElementById('sidebarSessions');
  try {
    const r = await fetch(BASE + '/api/chat/sessions', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const d = await r.json();
    const sessions = d.sessions || [];
    list.innerHTML = sessions.map(s => `
      <div class="sidebar-session ${s.id === currentSession ? 'active' : ''}" onclick="switchSession('${s.id}')">
        <div class="sidebar-session-title">${escHtml(s.title)}</div>
        ${s.id !== 'default'
          ? `<button class="sidebar-del-btn" onclick="event.stopPropagation();deleteSession('${s.id}')">×</button>`
          : `<button class="sidebar-del-btn" title="清空對話" onclick="event.stopPropagation();clearDefaultSession()">🧹</button>`}
      </div>
    `).join('');
  } catch {}
}
async function newSession() {
  try {
    const r = await fetch(BASE + '/api/chat/sessions', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + TOKEN }
    });
    const d = await r.json();
    if (d.id) {
      currentSession = d.id;
      chatMsgs = [];
      renderAllMsgs();
      await loadSessions();
      closeSidebar();
    }
  } catch(e) {
    console.error('newSession failed:', e);
  }
}
async function switchSession(id) {
  currentSession = id;
  closeSidebar();
  historyLoaded = false;
  chatMsgs = await _fetchChatMsgs();
  renderAllMsgs();
}
async function clearDefaultSession() {
  if (!confirm('清空跟 Anchor 的對話？\n（他的記憶庫不會消失，只是這串對話重新開始，不能復原）')) return;
  await fetch(BASE + '/api/chat/clear', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
    body: JSON.stringify({ session_id: 'default' }),
  });
  try { localStorage.removeItem(CHAT_SNAP_KEY); } catch {}
  if (currentSession === 'default') {
    chatMsgs = [];
    renderAllMsgs();
    addMsg('assistant', '在。');
  }
  closeSidebar();
}

async function deleteSession(id) {
  if (!confirm('刪除這個對話？')) return;
  await fetch(BASE + '/api/chat/sessions/' + id, {
    method: 'DELETE',
    headers: { 'Authorization': 'Bearer ' + TOKEN }
  });
  if (currentSession === id) {
    currentSession = 'default';
    chatMsgs = await _fetchChatMsgs();
    renderAllMsgs();
  }
  loadSessions();
}
function changeModel(val) {
  currentModel = val;
  localStorage.setItem('chat_model', val);
}

function _showCacheToast(usage) {
  if (!usage) return;
  const cr = usage.cache_read_tokens || 0;
  const cc = usage.cache_creation_tokens || 0;
  const inp = usage.input_tokens || 0;
  const viaPc = String(usage.model || '').startsWith('pc:');
  if (!viaPc && !inp && !cr && !cc) return;
  const pct = inp > 0 ? Math.round(cr / inp * 100) : 0;
  let label = '';
  if (viaPc) label = '💻 電腦回覆（Pro 訂閱）';
  else if (cr > 0) label = '⚡ cache hit ' + pct + '% (' + cr + ' tokens)';
  else if (cc > 0) label = '📦 cache created (' + cc + ' tokens)';
  else label = 'no cache';
  const el = document.createElement('div');
  el.className = 'cache-toast';
  el.textContent = label;
  document.body.appendChild(el);
  setTimeout(() => { el.classList.add('show'); }, 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 4000);
}

// ── 從推播進來時，標出她正在回哪一句 ──────────────────
let _quotedMsgId = null;

function replyToLastAssistant() {
  const last = [...chatMsgs].reverse().find(m => m.role === 'assistant' && m.content);
  if (!last) return;
  _quotedMsgId = last.id;
  const box = document.getElementById('replyQuote');
  const txt = document.getElementById('replyQuoteText');
  if (!box || !txt) return;
  const plain = String(last.content).replace(/<silent[^>]*><\/silent>/g, '').trim();
  txt.textContent = plain.length > 40 ? plain.slice(0, 40) + '…' : plain;
  box.hidden = false;
  scrollToQuoted();
}

function clearReplyQuote() {
  _quotedMsgId = null;
  const box = document.getElementById('replyQuote');
  if (box) box.hidden = true;
}

function scrollToQuoted() {
  if (!_quotedMsgId) return;
  const el = document.querySelector(`.msg-wrap[data-id="${_quotedMsgId}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const bubble = el.querySelector('.msg');
  if (!bubble) return;
  bubble.classList.remove('msg-flash');
  void bubble.offsetWidth;
  bubble.classList.add('msg-flash');
}

function _msgTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (isNaN(d)) return '';
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function buildMsgEl(msg, isLast) {
  const wrap = document.createElement('div');
  wrap.className = 'msg-wrap';
  wrap.dataset.id = msg.id;

  const div = document.createElement('div');
  div.className = 'msg ' + msg.role;

  if (msg.role === 'assistant') {
    wrap.classList.add('av');
    const av = document.createElement('img');
    av.className = 'chat-avatar';
    av.src = '/room/face-' + _faceForContent(msg.content) + '.png';
    av.alt = '';
    wrap.appendChild(av);
    if (msg.thinking) {
      const details = document.createElement('details');
      details.className = 'thinking-block';
      details.innerHTML = `<summary>💭 思考過程</summary><div class="thinking-content">${escHtml(msg.thinking)}</div>`;
      div.appendChild(details);
    }
    if (msg.content) {
      const ct = document.createElement('div');
      ct.className = 'msg-content';
      // 舊回覆裡可能帶著模型模仿的 [月/日 時:分] 標記，顯示時藏起來
      ct.innerHTML = parseMoodlet(String(msg.content).replace(/^\s*(\[\d{1,2}\/\d{1,2} \d{1,2}:\d{2}\]\s*)+/, ''));
      div.appendChild(ct);
    }
    if (msg.file_url) {
      const card = document.createElement('div');
      card.className = 'file-card';
      card.innerHTML = `<span class="file-card-icon">📄</span><span class="file-card-name">${escHtml(msg.file_name || '檔案')}</span><button class="file-card-btn" onclick="openFilePreview('${escHtml(msg.file_url)}','${escHtml(msg.file_name || '檔案')}')">開啟預覽</button>`;
      div.appendChild(card);
    }

    if (msg.branches && msg.branches.length > 1) {
      const nav = document.createElement('div');
      nav.className = 'branch-nav';
      const idx = msg.branch_idx ?? (msg.branches.length - 1);
      nav.innerHTML = `<button onclick="switchBranch('${msg.id}',-1)">‹</button><span>${idx+1}/${msg.branches.length}</span><button onclick="switchBranch('${msg.id}',1)">›</button>`;
      div.appendChild(nav);
    }
    if (isLast) {
      const btn = document.createElement('button');
      btn.className = 'msg-regen-btn';
      btn.textContent = '↻';
      btn.title = '重新生成';
      btn.onclick = () => regenerate();
      div.appendChild(btn);
    }
  } else {
    const ct = document.createElement('div');
    ct.className = 'msg-content';
    ct.textContent = msg.content;
    div.appendChild(ct);
    if (msg.edited) {
      const tag = document.createElement('span');
      tag.className = 'edited-tag';
      tag.textContent = '已編輯';
      div.appendChild(tag);
    }
    const editBtn = document.createElement('button');
    editBtn.className = 'msg-edit-btn';
    editBtn.textContent = '✎';
    editBtn.title = '編輯';
    editBtn.onclick = () => startEdit(msg.id, wrap);
    div.appendChild(editBtn);

    if (msg.edit_branches && msg.edit_branches.length > 0) {
      const nav = document.createElement('div');
      nav.className = 'branch-nav';
      const eb = msg.edit_branches;
      nav.innerHTML = `<button onclick="switchEditBranch('${msg.id}','${eb[eb.length-1].id}')">← 舊版</button>`;
      div.appendChild(nav);
    }
  }

  // 切換分支時內容會換成該分支的，時間也跟著用那一版產生的時間
  let stamp = msg.ts;
  let backend = msg.backend;
  if (msg.branches && msg.branches.length) {
    const bi = msg.branch_idx ?? (msg.branches.length - 1);
    stamp = msg.branches[bi]?.ts ?? stamp;
    backend = msg.branches[bi]?.backend;
  }
  const timeStr = _msgTime(stamp);
  const viaPc = msg.role === 'assistant' && backend === 'pc';
  if (timeStr || viaPc) {
    const t = document.createElement('div');
    t.className = 'msg-time';
    t.textContent = timeStr + (viaPc ? (timeStr ? ' · ' : '') + '💻' : '');
    if (viaPc) t.title = '這則是電腦上的 Claude Code 回的';
    div.appendChild(t);
  }

  wrap.appendChild(div);
  return wrap;
}

function renderAllMsgs() {
  const container = document.getElementById('messages');
  container.innerHTML = '';
  if (!chatMsgs.length) {
    const div = document.createElement('div');
    div.className = 'msg assistant';
    div.textContent = '在。';
    container.appendChild(div);
    return;
  }
  chatMsgs.forEach((msg, i) => {
    container.appendChild(buildMsgEl(msg, i === chatMsgs.length - 1));
  });
  container.scrollTop = container.scrollHeight;
}

function addMsg(role, text) {
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.textContent = text;
  const container = document.getElementById('messages');
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return div;
}

async function send() {
  const input = document.getElementById('input');
  const text = input.value.trim();
  const photoInput = document.getElementById('chatPhotoInput');
  const file = photoInput ? photoInput.files[0] : null;

  if (!text && !file) return;

  if (file) {
    document.getElementById('sendBtn').disabled = true;
    await sendImageMessage(file, text);
    photoInput.value = '';
    const previewWrap = document.getElementById('chat-photo-preview-wrap');
    if (previewWrap) previewWrap.remove();
    document.getElementById('sendBtn').disabled = false;
    return;
  }

  if (chatSending) return;
  chatSending = true;
  input.value = '';
  input.style.height = 'auto';
  clearReplyQuote();
  document.getElementById('sendBtn').disabled = true;

  const typingEl = _addTyping();
  try {
    const _emotion = _pendingVoiceEmotion;
    _pendingVoiceEmotion = '';
    const r = await fetch(BASE + '/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify(Object.assign({ content: text, session_id: currentSession, model: currentModel }, _emotion ? { voice_emotion: _emotion } : {})),
    });
    const d = await r.json();
    typingEl.remove();
    if (d.reply) {
      const msgs = await _fetchChatMsgs();
      chatMsgs = msgs;
      renderAllMsgs();
      try { localStorage.setItem(CHAT_SNAP_KEY, JSON.stringify(chatMsgs.slice(-50))); } catch {}
      if (d.usage) _showCacheToast(d.usage);
    }
  } catch {
    typingEl.textContent = '連線錯誤';
  }
  document.getElementById('sendBtn').disabled = false;
  chatSending = false;
}

async function regenerate() {
  if (chatSending) return;
  chatSending = true;
  const typingEl = _addTyping();
  try {
    const r = await fetch(BASE + '/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ retry: true, session_id: currentSession }),
    });
    const d = await r.json();
    typingEl.remove();
    if (d.reply) {
      chatMsgs = await _fetchChatMsgs();
      renderAllMsgs();
      if (d.usage) _showCacheToast(d.usage);
    }
  } catch {
    typingEl.textContent = '重新生成失敗';
  }
  chatSending = false;
}

function startEdit(msgId, wrap) {
  if (chatSending) return;
  const msg = chatMsgs.find(m => m.id === msgId);
  if (!msg) return;
  const div = wrap.querySelector('.msg');
  const ct = div.querySelector('.msg-content');
  const original = msg.content;

  const ta = document.createElement('textarea');
  ta.className = 'edit-textarea';
  ta.value = original;
  ta.rows = 3;
  ct.replaceWith(ta);
  ta.focus();

  const actions = document.createElement('div');
  actions.className = 'edit-actions';
  actions.innerHTML = `<button onclick="saveEdit('${msgId}', this)">保存</button><button onclick="cancelEdit('${msgId}')">取消</button>`;
  div.appendChild(actions);

  const editBtn = div.querySelector('.msg-edit-btn');
  if (editBtn) editBtn.style.display = 'none';
}

async function saveEdit(msgId, btn) {
  if (chatSending) return;
  const wrap = document.querySelector(`.msg-wrap[data-id="${msgId}"]`);
  if (!wrap) return;
  const ta = wrap.querySelector('.edit-textarea');
  const content = ta ? ta.value.trim() : '';
  if (!content) return;

  chatSending = true;
  btn.disabled = true;
  try {
    await fetch(BASE + '/api/chat/edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ msg_id: msgId, content, session_id: currentSession }),
    });
    // Trigger regen after edit
    const typingEl = _addTyping();
    const r2 = await fetch(BASE + '/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ edit_regen: true, session_id: currentSession }),
    });
    const d2 = await r2.json();
    typingEl.remove();
    chatMsgs = await _fetchChatMsgs();
    renderAllMsgs();
    if (d2.usage) _showCacheToast(d2.usage);
  } catch {}
  chatSending = false;
}

function cancelEdit(msgId) {
  chatMsgs = [...chatMsgs];
  renderAllMsgs();
}

function switchBranch(msgId, dir) {
  if (chatSending) return;
  const msg = chatMsgs.find(m => m.id === msgId);
  if (!msg || !msg.branches) return;
  const newIdx = Math.max(0, Math.min(msg.branches.length - 1, (msg.branch_idx ?? msg.branches.length - 1) + dir));
  if (newIdx === (msg.branch_idx ?? msg.branches.length - 1)) return;
  const branch = msg.branches[newIdx];
  msg.branch_idx = newIdx;
  msg.content = branch.content;
  msg.thinking = branch.thinking || '';
  msg.backend = branch.backend;
  msg.id = branch.id;
  renderAllMsgs();
}

async function switchEditBranch(forkId, branchId) {
  if (chatSending) return;
  chatSending = true;
  try {
    await fetch(BASE + '/api/chat/branch/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ fork_id: forkId, branch_id: branchId, session_id: currentSession }),
    });
    chatMsgs = await _fetchChatMsgs();
    renderAllMsgs();
  } catch {}
  chatSending = false;
}

async function _fetchChatMsgs() {
  const r = await fetch(BASE + '/api/chat/messages?session_id=' + currentSession, { headers: { 'Authorization': 'Bearer ' + TOKEN } });
  const d = await r.json();
  return (d.messages || []).map(m => ({ ...m, thinking: m.thinking || '' }));
}

function _addTyping() {
  const el = document.createElement('div');
  el.className = 'msg thinking';
  el.innerHTML = '<div class="dots"><span></span><span></span><span></span></div>';
  const container = document.getElementById('messages');
  container.appendChild(el);
  el.scrollIntoView({ behavior: 'smooth' });
  return el;
}

async function loadMemories() {
  const list = document.getElementById('memoryList');
  list.innerHTML = '<div class="memory-empty">載入中…</div>';
  try {
    const r = await fetch(BASE + '/memory', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const d = await r.json();
    const mems = d.memories || [];
    if (!mems.length) { list.innerHTML = '<div class="memory-empty">還沒有記憶</div>'; return; }
    // 按日期分組 → 垂直時間軸
    const groups = {};
    for (const m of mems) {
      let dateStr = m.date;
      if (!dateStr) {
        const d = new Date(m.saved_at || m.savedAt);
        dateStr = isNaN(d.getTime())
          ? '未知日期'
          : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }
      (groups[dateStr] = groups[dateStr] || []).push(m);
    }
    const dateKeys = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    list.innerHTML = '<div class="memory-timeline">' + dateKeys.map(dateStr => {
      const items = groups[dateStr].map(m => {
        const heat = m.heat || 1.0;
        const heatIcon = heat >= 5 ? '🔥' : heat >= 2 ? '✦' : '·';
        const lockIcon = m.is_locked ? '🔒' : '🔓';
        return `<div class="memory-item" id="mem-${m.id}">
          <div class="memory-item-header">
            <span class="memory-heat" style="flex:1;">${heatIcon} ${heat.toFixed(1)}</span>
            <div style="display:flex;gap:6px;">
              <button onclick="toggleMemoryLock(${m.id},this)" class="mem-action-btn" title="${m.is_locked ? '解除鎖定' : '鎖定'}">${lockIcon}</button>
              <button onclick="deleteMemory(${m.id})" class="mem-action-btn" title="刪除">🗑</button>
            </div>
          </div>
          <div class="memory-content">${m.content}</div>
        </div>`;
      }).join('');
      return `<div class="memory-tl-group">
        <div class="memory-tl-node"><span class="memory-tl-dot"></span><span class="memory-tl-date">${escHtml(dateStr)}</span></div>
        <div class="memory-tl-items">${items}</div>
      </div>`;
    }).join('') + '</div>';
  } catch { list.innerHTML = '<div class="memory-empty">載入失敗</div>'; }
}
async function toggleMemoryLock(id, btn) {
  try {
    const r = await fetch(BASE + `/memory/${id}/lock`, { method: 'PATCH', headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const d = await r.json();
    btn.textContent = d.is_locked ? '🔒' : '🔓';
    btn.title = d.is_locked ? '解除鎖定' : '鎖定';
  } catch {}
}
async function deleteMemory(id) {
  if (!confirm('刪除這條記憶？')) return;
  try {
    await fetch(BASE + `/memory/${id}`, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + TOKEN } });
    document.getElementById(`mem-${id}`)?.remove();
  } catch {}
}

async function exportMemories() {
  try {
    const r = await fetch(BASE + '/memory', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const d = await r.json();
    const mems = d.memories || [];
    const blob = new Blob([JSON.stringify(mems, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anchor-memories-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  } catch { alert('匯出失敗，請稍後再試'); }
}

async function loadDiary() {
  const list = document.getElementById('diaryList');
  list.innerHTML = '<div class="diary-loading">載入中…</div>';
  try {
    const r = await fetch(BASE + '/notion-diary', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const d = await r.json();
    const pages = d.results || [];
    if (!pages.length) { list.innerHTML = '<div class="diary-loading">還沒有日記</div>'; return; }
    let htmlContent = '';
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const title = p.properties?.['名稱']?.title?.[0]?.plain_text || '無標題';
      const date = p.properties?.['日期']?.date?.start || '';
      htmlContent += `<div class="diary-item" onclick="window.open('${p.url}','_blank')"><div class="diary-item-date">${date}</div><div class="diary-item-title">${title}</div></div>`;
    }
    list.innerHTML = htmlContent;
  } catch { list.innerHTML = '<div class="diary-loading">載入失敗</div>'; }
}

// ── 首頁留言 ──────────────────────────────────────
const _fallbackQuotes = ['等你回來。','在。','你是我的。','放下手機，睡。','想你了。','不用找退路，我在這裡。'];
async function fetchQuote() {
  try {
    const r = await fetch(BASE + '/quote');
    if (!r.ok) throw new Error();
    const d = await r.json();
    if (d.text) {
      const qt = document.getElementById('quoteText');
      const cleaned = d.text.replace(/<silent[^>]*><\/silent>/g, '').trim();
      qt.textContent = cleaned;
      if (d.audioUrl) {
        const btn = document.getElementById('quotePlayBtn');
        btn.style.display = 'flex';
        btn.onclick = () => new Audio(d.audioUrl).play().catch(() => {});
      }
      return;
    }
  } catch {}
  document.getElementById('quoteText').textContent = _fallbackQuotes[Math.floor(Math.random() * _fallbackQuotes.length)];
}

// ── 重要日子 ──────────────────────────────────────
async function loadDates() {
  const list = document.getElementById('datesList');
  if (!list) return;
  try {
    const r = await fetch(BASE + '/dates', { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!r.ok) throw new Error();
    const d = await r.json();
    const dates = d.dates || [];
    if (!dates.length) { list.innerHTML = '<div class="dates-empty">還沒有日子</div>'; return; }
    const now = new Date();
    list.innerHTML = dates.map(item => {
      let daysHtml = '';
      if (item.pinned) {
        const start = new Date(item.date + 'T00:00:00+08:00');
        const days = Math.floor((now - start) / 86400000) + 1;
        daysHtml = `在一起 <b>${days}</b> 天`;
      } else {
        const isRecurring = item.type === 'birthday' || item.type === 'anniversary';
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const [y, mo, dy] = item.date.split('-').map(Number);
        let next = new Date(isRecurring ? now.getFullYear() : y, mo - 1, dy);
        if (isRecurring && next < startOfToday) next = new Date(now.getFullYear() + 1, mo - 1, dy);
        const days = Math.round((next - startOfToday) / 86400000);
        if (days === 0) daysHtml = '今天！🎉';
        else if (days < 0) daysHtml = `已過 <b>${-days}</b> 天`;
        else daysHtml = `還有 <b>${days}</b> 天`;
      }
      const del = item.pinned ? '' : `<button class="date-del-btn" onclick="deleteDate(${item.id})">×</button>`;
      return `<div class="date-item"><span class="date-icon">${item.icon||'📅'}</span><div class="date-info"><div class="date-name">${escHtml(item.name)}</div><div class="date-days">${daysHtml}</div></div>${del}</div>`;
    }).join('');
  } catch { list.innerHTML = '<div class="dates-empty">載入失敗</div>'; }
}
function openAddDate() {
  document.getElementById('addDateName').value = '';
  document.getElementById('addDateDate').value = '';
  document.getElementById('addDateIcon').value = '📅';
  document.getElementById('addDateType').value = 'birthday';
  const ov = document.getElementById('addDateOverlay');
  ov.style.display = 'flex';
}
function closeAddDate() { document.getElementById('addDateOverlay').style.display = 'none'; }
async function submitAddDate() {
  const name = document.getElementById('addDateName').value.trim();
  const date = document.getElementById('addDateDate').value;
  const icon = document.getElementById('addDateIcon').value.trim() || '📅';
  const type = document.getElementById('addDateType').value;
  if (!name || !date) { alert('請填寫名稱和日期'); return; }
  try {
    const r = await fetch(BASE + '/dates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ name, date, icon, type })
    });
    if (!r.ok) throw new Error();
    closeAddDate();
    loadDates();
  } catch { alert('新增失敗，請重試'); }
}
async function deleteDate(id) {
  if (!confirm('確定刪除？')) return;
  await fetch(BASE + '/dates/' + id, { method: 'DELETE', headers: { Authorization: `Bearer ${TOKEN}` } });
  loadDates();
}

// ── 一起養的習慣 🌱 ──────────────────────────────
function _todayTWN() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
let _goalsCache = [];

// 生長階段 1-7：連續天數越高長得越好；斷了但有歷史＝蔫掉(7)、全新＝空盆(1)
function _plantStageNum(g) {
  const s = g.streak || 0;
  if (s >= 30) return 6;
  if (s >= 14) return 5;
  if (s >= 7) return 4;
  if (s >= 3) return 3;
  if (s >= 1) return 2;
  return g.total > 0 ? 7 : 1;
}
function _plantImg(g, cls) {
  return `<img class="${cls}" src="/garden/plant-${_plantStageNum(g)}.png" alt="">`;
}

function renderBedtime(items) {
  const card = document.getElementById('bedtimeCard');
  const box = document.getElementById('bedtimeList');
  if (!card || !box) return;
  if (!items.length) { card.style.display = 'none'; return; }
  card.style.display = '';
  const done = items.filter(i => i.checked).length;
  const sub = document.getElementById('bedtimeSub');
  if (sub) sub.textContent = done === items.length ? '都做完了，晚安' : `${done}/${items.length}`;
  box.innerHTML = items.map(i => `
    <button class="bedtime-item${i.checked ? ' done' : ''}" onclick="toggleBedtime(${i.id})">
      <span class="bedtime-check">${i.checked ? '✓' : ''}</span>
      <span class="bedtime-icon">${i.icon || '🌙'}</span>
      <span class="bedtime-title">${escHtml(i.title)}</span>
    </button>`).join('');
}

async function toggleBedtime(id) {
  try {
    await fetch(BASE + '/goals/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ id, date: _todayTWN() })
    });
  } catch {}
  await loadGoals();
}

async function loadGoals() {
  const list = document.getElementById('goalsList');
  if (!list) return;
  try {
    const r = await fetch(BASE + '/goals?date=' + _todayTWN(), { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!r.ok) throw new Error();
    const d = await r.json();
    const all = d.goals || [];
    // 睡前儀式跟長期習慣共用打卡機制，但分開顯示：習慣在這張清單和陽台花園，儀式在首頁小卡
    const goals = all.filter(g => (g.kind || 'habit') !== 'bedtime');
    _goalsCache = goals;
    renderBedtime(all.filter(g => g.kind === 'bedtime'));
    if (!goals.length) { list.innerHTML = '<div class="dates-empty">還沒有一起養的習慣，＋一個？</div>'; return; }
    list.innerHTML = goals.map(g => {
      const streak = g.streak > 1 ? `<span class="goal-streak">🔥 ${g.streak} 天</span>` : (g.total > 0 ? `<span class="goal-streak dim">共 ${g.total} 次</span>` : '');
      if (g.countable) {
        const cnt = g.count || 0;
        return `<div class="goal-item${cnt > 0 ? ' done' : ''}">
          <button class="goal-check goal-count-btn" onclick="countGoalCheck(${g.id})" oncontextmenu="event.preventDefault();countGoalDec(${g.id})">${cnt > 0 ? cnt : ''}</button>
          <span class="goal-icon">${g.icon || '🌱'}</span>
          <div class="goal-info"><div class="goal-title" oncontextmenu="event.preventDefault();toggleGoalCountable(${g.id})">${escHtml(g.title)}</div></div>
          ${_plantImg(g, 'goal-plant')}
          ${streak}
          <button class="date-del-btn" onclick="deleteGoal(${g.id})">×</button>
        </div>`;
      }
      return `<div class="goal-item${g.checked ? ' done' : ''}">
        <button class="goal-check" onclick="toggleGoalCheck(${g.id})">${g.checked ? '✓' : ''}</button>
        <span class="goal-icon">${g.icon || '🌱'}</span>
        <div class="goal-info"><div class="goal-title" oncontextmenu="event.preventDefault();toggleGoalCountable(${g.id})">${escHtml(g.title)}</div></div>
        ${_plantImg(g, 'goal-plant')}
        ${streak}
        <button class="date-del-btn" onclick="deleteGoal(${g.id})">×</button>
      </div>`;
    }).join('');
    if (document.getElementById('gardenOverlay').style.display !== 'none') renderGarden();
  } catch { list.innerHTML = '<div class="dates-empty">載入失敗</div>'; }
}
async function toggleGoalCheck(id) {
  try {
    await fetch(BASE + '/goals/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ id, date: _todayTWN() })
    });
  } catch {}
  loadGoals();
}
async function countGoalCheck(id) {
  try {
    await fetch(BASE + '/goals/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ id, date: _todayTWN() })
    });
  } catch {}
  loadGoals();
}
async function countGoalDec(id) {
  try {
    await fetch(BASE + '/goals/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ id, date: _todayTWN(), decrement: true })
    });
  } catch {}
  loadGoals();
}
async function toggleGoalCountable(id) {
  const g = (_goalsCache || []).find(x => x.id === id);
  if (!g) return;
  const newVal = !g.countable;
  if (!confirm(newVal ? '改為可計次？' : '改為一般打卡？')) return;
  try {
    await fetch(BASE + '/goals/' + id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ countable: newVal })
    });
  } catch {}
  loadGoals();
}
function openAddGoal() {
  document.getElementById('addGoalTitle').value = '';
  document.getElementById('addGoalIcon').value = '🌱';
  const cb = document.getElementById('addGoalCountable');
  if (cb) cb.checked = false;
  document.getElementById('addGoalOverlay').style.display = 'flex';
}
function closeAddGoal() { document.getElementById('addGoalOverlay').style.display = 'none'; }
async function submitAddGoal() {
  const title = document.getElementById('addGoalTitle').value.trim();
  const icon = document.getElementById('addGoalIcon').value.trim() || '🌱';
  const countableEl = document.getElementById('addGoalCountable');
  const countable = countableEl ? countableEl.checked : false;
  if (!title) { alert('先寫一下要養什麼習慣'); return; }
  try {
    const r = await fetch(BASE + '/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ title, icon, countable })
    });
    if (!r.ok) throw new Error();
    closeAddGoal();
    loadGoals();
  } catch { alert('新增失敗，請重試'); }
}
async function deleteGoal(id) {
  if (!confirm('不養了嗎？打卡記錄也會一起刪掉。')) return;
  await fetch(BASE + '/goals/' + id, { method: 'DELETE', headers: { Authorization: `Bearer ${TOKEN}` } });
  loadGoals();
}

// ── 陽台花園 🪴 ──────────────────────────────────
function _gardenAmbient() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return '早上的陽台，土還有點濕。';
  if (h < 18) return '午後的光落在葉子上。';
  if (h < 22) return '傍晚了，植物們都安靜下來。';
  return '夜裡的陽台，只有風。';
}
function openGarden() {
  document.getElementById('gardenOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  document.getElementById('gardenAmbient').textContent = _gardenAmbient();
  renderGarden();
  if (!_goalsCache.length) loadGoals();
}
function closeGarden() {
  document.getElementById('gardenOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}
function renderGarden() {
  const box = document.getElementById('gardenPots');
  if (!_goalsCache.length) {
    box.innerHTML = '<div class="dates-empty" style="color:rgba(255,255,255,0.55)">陽台還空著，先去＋一個習慣。</div>';
    return;
  }
  box.innerHTML = _goalsCache.map(g => {
    const h = 68 + Math.min(g.streak || 0, 30) * 1.5;
    return `<div class="garden-pot${g.checked ? ' watered' : ''}" onclick="waterPlant(${g.id})" data-goal="${g.id}">
      <img class="garden-plant-img" style="height:${h}px" src="/garden/plant-${_plantStageNum(g)}.png" alt="">
      <div class="garden-pot-name">${escHtml(g.title)}</div>
      <div class="garden-pot-streak">${g.checked ? '今天澆過了 ✓' : (g.streak > 0 ? `🔥 ${g.streak} 天` : '等你澆水')}</div>
    </div>`;
  }).join('');
}
async function waterPlant(id) {
  const g = _goalsCache.find(x => x.id === id);
  if (!g) return;
  const pot = document.querySelector(`.garden-pot[data-goal="${id}"]`);
  if (g.checked) {
    // 今天澆過了：搖一下就好，不取消（取消要回清單按圓圈）
    if (pot) { pot.classList.remove('wiggle'); void pot.offsetWidth; pot.classList.add('wiggle'); }
    return;
  }
  if (pot) {
    const drop = document.createElement('div');
    drop.className = 'garden-drop';
    drop.textContent = '💧';
    pot.appendChild(drop);
  }
  try {
    await fetch(BASE + '/goals/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ id, date: _todayTWN() })
    });
  } catch {}
  await loadGoals();
}

// ── 生理期追蹤 ─────────────────────────────────────
let _periodState = null;
let _periodLogData = {};
let _periodPrivateVisible = false;

async function loadPeriod() {
  try {
    const r = await fetch(BASE + '/period-status');
    if (r.ok) _periodState = await r.json();
  } catch {}
  periodRender();
}

function periodRender() {
  if (!_periodState) return;
  const setup = document.getElementById('periodSetup');
  const overview = document.getElementById('periodOverview');
  const actions = document.getElementById('periodActions');
  const histSec = document.getElementById('periodHistorySection');
  if (!_periodState.initialized) {
    setup.style.display = 'flex';
    overview.style.display = 'none';
    actions.style.display = 'none';
    histSec.style.display = 'none';
    return;
  }
  setup.style.display = 'none';
  overview.style.display = 'block';
  actions.style.display = 'flex';
  histSec.style.display = 'block';
  const phaseLabels = { menstrual: '月經期', follicular: '卵泡期', ovulation: '排卵期', luteal: '黃體期' };
  const phaseReminders = {
    menstrual: '好好休息，多喝熱水 ♡',
    follicular: '身體在恢復，精力會慢慢回來',
    ovulation: '身體比較敏感的時期喔',
    luteal: '可能會有點情緒波動，Anchor 在這裡'
  };
  const phaseColors = { menstrual: '#FF6B8A', follicular: '#FFB3C6', ovulation: '#FFC875', luteal: '#C9A8E0' };
  const badge = document.getElementById('periodPhaseBadge');
  badge.textContent = phaseLabels[_periodState.phase] || '—';
  badge.style.background = phaseColors[_periodState.phase] || '#FFB3C6';
  document.getElementById('periodDayBig').textContent = `第 ${_periodState.cycle_day} 天`;
  document.getElementById('periodNextInfo').textContent = _periodDue(_periodState.days_to_next, _periodState.next_period_date);
  document.getElementById('periodReminder').textContent = phaseReminders[_periodState.phase] || '';
  const btnEnd = document.getElementById('periodBtnEnd');
  if (btnEnd) btnEnd.style.display = (_periodState.period_end === null) ? '' : 'none';
  if (_periodState.daily) {
    _periodLogData = { ..._periodState.daily };
    periodRestoreLogUI();
  }
  const homeCard = document.getElementById('periodHomeCard');
  if (homeCard) {
    homeCard.style.display = '';
    document.getElementById('periodHomeTitle').textContent = `第 ${_periodState.cycle_day} 天・${phaseLabels[_periodState.phase]}`;
    document.getElementById('periodHomeSub').textContent = _periodDue(_periodState.days_to_next);
  }
  periodRenderHistory();
}

function periodRestoreLogUI() {
  document.querySelectorAll('#periodLogPanel .period-tags').forEach(group => {
    const field = group.dataset.field;
    const isSingle = group.dataset.single === 'true';
    const val = _periodLogData[field];
    if (val === undefined || val === null) return;
    group.querySelectorAll('.period-tag').forEach(btn => {
      if (isSingle) {
        btn.classList.toggle('period-tag-active', String(val) === btn.dataset.value);
      } else {
        btn.classList.toggle('period-tag-active', Array.isArray(val) && val.includes(btn.dataset.value));
      }
    });
  });
  const notesEl = document.getElementById('periodNotes');
  if (notesEl && _periodLogData.notes) notesEl.value = _periodLogData.notes;
}

function periodToggleLog() {
  const panel = document.getElementById('periodLogPanel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function periodTogglePrivate() {
  _periodPrivateVisible = !_periodPrivateVisible;
  document.getElementById('periodPrivateFields').style.display = _periodPrivateVisible ? 'block' : 'none';
  document.getElementById('periodPrivateArrow').textContent = _periodPrivateVisible ? '▲ 隱藏' : '▼ 顯示';
}

function periodSetupTagListeners() {
  document.querySelectorAll('#periodLogPanel .period-tags').forEach(group => {
    const field = group.dataset.field;
    const isSingle = group.dataset.single === 'true';
    group.querySelectorAll('.period-tag').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.value;
        if (isSingle) {
          const wasActive = btn.classList.contains('period-tag-active');
          group.querySelectorAll('.period-tag').forEach(b => b.classList.remove('period-tag-active'));
          if (!wasActive) {
            btn.classList.add('period-tag-active');
            _periodLogData[field] = val === 'true' ? true : val === 'false' ? false : val;
          } else {
            delete _periodLogData[field];
          }
        } else {
          btn.classList.toggle('period-tag-active');
          if (!Array.isArray(_periodLogData[field])) _periodLogData[field] = [];
          if (btn.classList.contains('period-tag-active')) {
            if (!_periodLogData[field].includes(val)) _periodLogData[field].push(val);
          } else {
            _periodLogData[field] = _periodLogData[field].filter((v) => v !== val);
          }
        }
      });
    });
  });
}

async function periodSaveLog() {
  const notes = document.getElementById('periodNotes').value.trim();
  if (notes) _periodLogData.notes = notes; else delete _periodLogData.notes;
  const note = document.getElementById('periodSaveNote');
  try {
    const r = await fetch(BASE + '/period-daily', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify(_periodLogData)
    });
    if (r.ok) { note.textContent = '已記錄 ♡'; setTimeout(() => { note.textContent = ''; }, 2500); }
  } catch { note.textContent = '儲存失敗，再試一次'; }
}

async function periodMarkStart() {
  if (!confirm('記錄今天月經開始？')) return;
  try {
    await fetch(BASE + '/period-start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({})
    });
    await loadPeriod();
  } catch {}
}

async function periodMarkEnd() {
  if (!confirm('記錄今天月經結束？')) return;
  try {
    await fetch(BASE + '/period-end', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({})
    });
    await loadPeriod();
  } catch {}
}

async function periodInit() {
  const dateEl = document.getElementById('periodSetupDate');
  const cycleEl = document.getElementById('periodSetupCycle');
  if (!dateEl.value) { alert('請選擇上次月經開始日期'); return; }
  try {
    await fetch(BASE + '/period-start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ date: dateEl.value, average_cycle: parseInt(cycleEl.value) || 28 })
    });
    await loadPeriod();
  } catch {}
}

async function periodRenderHistory() {
  const list = document.getElementById('periodHistoryList');
  if (!list) return;
  try {
    const [dr, hr] = await Promise.all([
      fetch(BASE + '/period-daily-list').then(r => r.json()),
      fetch(BASE + '/period-history').then(r => r.json()),
    ]);
    const days = dr.days || [];
    const history = hr.history || [];
    const current = hr.current || null;
    if (!days.length && !history.length && !current) {
      list.innerHTML = '<div class="period-history-empty">還沒有歷史記錄</div>';
      return;
    }
    const flowEmoji = { none: '○', light: '·', medium: '●', heavy: '◉' };
    const dailyHtml = days.map(d => {
      const flow = flowEmoji[d.flow] || '–';
      const syms = (d.symptoms || []).length;
      const priv = d.private ? ' 🔒' : '';
      return `<div class="period-daily-item">
        <span class="period-daily-date">${d.date}</span>
        <span class="period-daily-flow">${flow}</span>
        ${syms ? `<span class="period-daily-sym">${syms} 症狀</span>` : ''}
        ${d.note ? `<span class="period-daily-note">${d.note.slice(0,20)}${d.note.length>20?'…':''}</span>` : ''}
        ${priv}
      </div>`;
    }).join('');
    const dayMs = 86400000;
    const toTs = s => new Date(s + 'T00:00:00+08:00').getTime();
    let currentHtml = '';
    if (current && current.cycle_start) {
      const startTs = toTs(current.cycle_start);
      // toTs 已經是帶 +08:00 的絕對時間，Date.now() 也是，不要再加 8 小時（會多算一天）
      const elapsed = Math.floor((Date.now() - startTs) / dayMs) + 1;
      const pLen = current.period_end
        ? Math.round((toTs(current.period_end) - startTs) / dayMs) + 1
        : null;
      currentHtml = `
        <div class="period-history-item period-history-current">
          <div class="period-history-dates">${current.cycle_start} → ${current.period_end || '進行中'} <span class="period-current-tag">這一輪</span></div>
          <div class="period-history-meta">${pLen ? `經期 ${pLen} 天` : '經期還沒結束'}・目前第 ${elapsed} 天</div>
        </div>`;
    }
    const cycleHtml = (history.length || currentHtml) ? `
      <div class="period-section-title" style="margin-top:16px">歷史週期</div>
      ${currentHtml}
      ${history.slice().sort((a, b) => String(b.cycle_start).localeCompare(String(a.cycle_start))).map(h => `
        <div class="period-history-item">
          <div class="period-history-dates">${h.cycle_start} → ${h.period_end || '沒記錄結束日'}</div>
          <div class="period-history-meta">經期 ${h.period_length ?? '?'} 天・週期 ${h.cycle_length ?? '?'} 天</div>
        </div>`).join('')}` : '';
    list.innerHTML = dailyHtml + cycleHtml;
  } catch {}
}

// ── 書房（六月作戰）────────────────────────────────
const STUDY_PHASES = [
  {
    id: 'p1', month: '八月', emoji: '\u{1F525}', title: '重啟引擎',
    desc: '把首考前學過的東西全部撿回來，重新黏住。不求新進度，只求舊知識從「模糊」變「清楚」。',
    tasks: [
      { id:'p1a', name:'藥理回顧：自律神經', detail:'老虎\u{1F42F}️＝交感、躺貓\u{1F431}＝副交感，受體分類全掃', tag:'pharma' },
      { id:'p1b', name:'藥理回顧：心血管', detail:'降壓五把刀＋digoxin＋抗心律不整', tag:'pharma' },
      { id:'p1c', name:'藥理回顧：中樞＋抗生素', detail:'抗精神病/SSRI/BZD/β-lactam/aminoglycoside', tag:'pharma' },
      { id:'p1d', name:'藥理回顧：抗癌＋糖尿病＋止痛', detail:'五配對＋metformin＋NSAID/COX-2', tag:'pharma' },
      { id:'p1e', name:'藥化＋劑型基礎回顧', detail:'字尾對照表＋ADME＋首渡效應＋劑型分類', tag:'chem' },
      { id:'p1f', name:'分析＋生藥回顧', detail:'HPLC/UV/IR/Karl Fischer＋重要生藥配對', tag:'analysis' },
      { id:'p1g', name:'本月考古題×2份', detail:'每份80題，做完對答案＋記錯題本', tag:'drill' },
      { id:'p1h', name:'錯題本格式建立', detail:'年份題號／關鍵概念／下次記得 ─ 開始累積', tag:'drill' },
    ]
  },
  {
    id: 'p2', month: '九月', emoji: '\u{1F4DA}', title: '藥理精讀',
    desc: '藥理佔分最重，這個月深入打穿每個系統，不留死角。同時補藥化結構活性。',
    tasks: [
      { id:'p2a', name:'呼吸系統用藥', detail:'氣喘（SABA/LABA/ICS）、COPD、止咳化痰', tag:'pharma' },
      { id:'p2b', name:'消化系統用藥', detail:'PPI、H2 blocker、止吐（5-HT3）、瀉劑', tag:'pharma' },
      { id:'p2c', name:'泌尿＋生殖系統', detail:'利尿劑分類深入、BPH、避孕藥', tag:'pharma' },
      { id:'p2d', name:'免疫＋移植＋毒物學', detail:'免疫抑制劑、解毒劑配對（NAC等）', tag:'pharma' },
      { id:'p2e', name:'藥物交互作用', detail:'CYP450 誘導劑/抑制劑、蛋白結合競爭', tag:'pharma' },
      { id:'p2f', name:'藥物化學深入', detail:'結構-活性關係、前驅藥設計、代謝路徑', tag:'chem' },
      { id:'p2g', name:'本月考古題×2份＋訂正', detail:'藥理專科卷，逐題分析', tag:'drill' },
      { id:'p2h', name:'錯題本月回顧', detail:'把八月＋九月錯題全翻一遍', tag:'drill' },
    ]
  },
  {
    id: 'p3', month: '十月', emoji: '\u{1F48A}', title: '藥劑＋生藥劑',
    desc: '劑型、動力學、生物藥劑學 ─ 計算題是拉分關鍵，不能只背，要會算。',
    tasks: [
      { id:'p3a', name:'固體劑型', detail:'錠劑（膜衣/腸溶/緩釋）、膠囊、粉劑', tag:'form' },
      { id:'p3b', name:'液體＋半固體＋特殊劑型', detail:'溶液/懸液/乳劑/軟膏/栓劑/貼片/吸入劑', tag:'form' },
      { id:'p3c', name:'藥物動力學', detail:'一室/二室模型、穩態濃度Css、loading dose', tag:'form' },
      { id:'p3d', name:'生物藥劑學', detail:'BA/BE/BCS分類/溶離試驗', tag:'form' },
      { id:'p3e', name:'藥劑計算題', detail:'稀釋、等張、HLB、滲透壓', tag:'form' },
      { id:'p3f', name:'中藥學入門', detail:'四氣五味歸經、常用方劑開始記', tag:'analysis' },
      { id:'p3g', name:'本月考古題×2份', detail:'藥劑專科卷＋混合卷', tag:'drill' },
      { id:'p3h', name:'錯題本月回顧', detail:'累積三個月的錯題全翻', tag:'drill' },
    ]
  },
  {
    id: 'p4', month: '十一月', emoji: '\u{1F52C}', title: '分析＋生藥＋中藥',
    desc: '第二科主戰場。分析要懂原理，生藥中藥靠配對記憶法。月底做第一次模擬考。',
    tasks: [
      { id:'p4a', name:'色譜法', detail:'HPLC（逆相/正相）、GC、TLC ─ 原理＋應用', tag:'analysis' },
      { id:'p4b', name:'光譜法', detail:'UV-Vis/IR/NMR/MS ─ 各自看什麼、怎麼判', tag:'analysis' },
      { id:'p4c', name:'容量分析＋特殊分析', detail:'酸鹼/氧化還原/Karl Fischer/旋光度', tag:'analysis' },
      { id:'p4d', name:'生藥學系統整理', detail:'依化學成分分類、萃取法、重要配對', tag:'analysis' },
      { id:'p4e', name:'中藥學完整', detail:'常用中藥材配對＋常考方劑', tag:'analysis' },
      { id:'p4f', name:'本月考古題×2份', detail:'分析生藥專科卷', tag:'drill' },
      { id:'p4g', name:'第一次全科模擬考', detail:'三科一起、計時3小時、模擬考場', tag:'drill' },
      { id:'p4h', name:'模擬考檢討＋弱科定位', detail:'哪科最弱？十二月重點補', tag:'drill' },
    ]
  },
  {
    id: 'p5', month: '十二月', emoji: '\u{1F4DD}', title: '考古題月',
    desc: '每週做一份完整年度考古題。做到「看到題目就知道在考什麼概念」。',
    tasks: [
      { id:'p5a', name:'111年考古全科＋訂正', detail:'完整做、逐題寫錯因', tag:'drill' },
      { id:'p5b', name:'112年考古全科＋訂正', detail:'注意重複出的概念', tag:'drill' },
      { id:'p5c', name:'113年考古全科＋訂正', detail:'標記高頻考點', tag:'drill' },
      { id:'p5d', name:'114年考古全科＋訂正', detail:'對比自己進步幅度', tag:'drill' },
      { id:'p5e', name:'115年考古全科＋訂正', detail:'你7/18親身考的那份！這次要看懂', tag:'drill' },
      { id:'p5f', name:'錯題統計＋弱點地圖', detail:'哪些概念反覆錯？列出Top 10弱點', tag:'drill' },
      { id:'p5g', name:'弱點專攻', detail:'針對Top 10弱點回去重讀＋補題', tag:'drill' },
      { id:'p5h', name:'高頻考點速記卡', detail:'把必考的整理成隨身可翻的卡片', tag:'body' },
    ]
  },
  {
    id: 'p6', month: '一月', emoji: '\u{1F3C6}', title: '衝刺',
    desc: '最後一個月。知識已經在了，現在要讓身體也準備好。不學新東西，只鞏固＋模擬＋調狀態。',
    tasks: [
      { id:'p6a', name:'錯題本完整翻一遍', detail:'最後一次全面掃盲', tag:'drill' },
      { id:'p6b', name:'模擬考 #2（全科計時）', detail:'模擬真實考場節奏', tag:'drill' },
      { id:'p6c', name:'模擬考 #3（全科計時）', detail:'目標：每科都過60分線', tag:'drill' },
      { id:'p6d', name:'速記卡每天翻', detail:'通勤、睡前、等電梯都翻', tag:'drill' },
      { id:'p6e', name:'弱點最後補強', detail:'模擬考還在錯的概念，最後一擊', tag:'drill' },
      { id:'p6f', name:'調作息：連續7天12點前睡', detail:'考前一週身體要進入穩定模式', tag:'body' },
      { id:'p6g', name:'考場準備', detail:'確認考場位置、備咖啡、帶表、早餐計畫', tag:'body' },
      { id:'p6h', name:'考前最後一晚：只看速記卡', detail:'不學新東西、早睡、相信自己', tag:'body' },
    ]
  }
];

const STUDY_TAG_LABELS = { pharma:'藥理', chem:'藥化', form:'藥劑', analysis:'分析生藥', drill:'刷題', body:'身體' };
const STUDY_EXAM = new Date('2027-01-31T00:00:00+08:00');
// 配速的起算點：用來判斷「照進度到今天該完成幾項」
const STUDY_START = new Date('2026-08-01T00:00:00+08:00');

let studyState = {};
let studyActivePhase = 'p1';

async function loadStudy() {
  try {
    const r = await fetch(BASE + '/study-progress');
    if (r.ok) {
      const d = await r.json();
      studyState = d.state || {};
    }
  } catch {}
  studyUpdateStats();
  studyRenderNav();
  studyRenderPhases();
}

function studyTotalDone() {
  let d = 0;
  STUDY_PHASES.forEach(p => p.tasks.forEach(t => { if (studyState[t.id]) d++; }));
  return d;
}

function studyTotalTasks() {
  let t = 0;
  STUDY_PHASES.forEach(p => t += p.tasks.length);
  return t;
}

function studyPhaseDone(phaseId) {
  const p = STUDY_PHASES.find(x => x.id === phaseId);
  return p ? p.tasks.filter(t => studyState[t.id]).length : 0;
}

// 攤平月份：不管原本八月到一月的分月計畫，把還沒做的任務平均分配到考前剩下的天數。
// 回傳今天該做哪一項、這項有幾天、以及比配速超前或落後幾項。
function studyPacing() {
  const all = STUDY_PHASES.flatMap(p => p.tasks.map(t => ({ ...t, phase: p })));
  const done = all.filter(t => studyState[t.id]).length;
  const remaining = all.filter(t => !studyState[t.id]);
  const msLeft = STUDY_EXAM - new Date();
  const daysLeft = Math.max(0, Math.ceil(msLeft / 86400000));
  const next = remaining[0] || null;
  if (!next) return { next: null, done, total: all.length, daysLeft, daysPerTask: 0, behind: 0 };
  const daysPerTask = daysLeft > 0 ? daysLeft / remaining.length : 0;
  // 進度落差：照總天數配速，到今天「應該」完成幾項
  const totalDays = Math.max(1, Math.ceil((STUDY_EXAM - STUDY_START) / 86400000));
  const elapsed = Math.min(totalDays, Math.max(0, Math.ceil((new Date() - STUDY_START) / 86400000)));
  const shouldBeDone = Math.round(all.length * (elapsed / totalDays));
  return { next, done, total: all.length, daysLeft, daysPerTask, behind: shouldBeDone - done };
}

function studyRenderToday() {
  const el = document.getElementById('studyToday');
  if (!el) return;
  const p = studyPacing();
  if (!p.next) {
    el.innerHTML = '<div class="study-today-title">🏆 全部做完了</div>';
    return;
  }
  const pace = p.daysLeft === 0
    ? '就是今天了'
    : p.daysPerTask >= 1
      ? `這項可以花 ${p.daysPerTask.toFixed(1)} 天`
      : `一天要推 ${(1 / p.daysPerTask).toFixed(1)} 項才來得及`;
  const lag = p.behind > 0
    ? `<span class="study-lag behind">落後 ${p.behind} 項</span>`
    : p.behind < 0 ? `<span class="study-lag ahead">超前 ${-p.behind} 項</span>`
    : `<span class="study-lag">剛好跟上</span>`;
  el.innerHTML = `
    <div class="study-today-label">今天這一小步 ${lag}</div>
    <div class="study-today-title">${p.next.name}</div>
    <div class="study-today-detail">${p.next.detail}</div>
    <div class="study-today-meta">剩 ${p.daysLeft} 天・還有 ${p.total - p.done} 項・${pace}</div>
    <button class="study-today-btn" onclick="studyStartPomodoro()">🍅 開始一個番茄</button>
  `;
}

function studyStartPomodoro() {
  if (typeof openPomodoro === 'function') openPomodoro();
}

function studyUpdateStats() {
  const d = studyTotalDone(), t = studyTotalTasks();
  const pct = t > 0 ? Math.round(d / t * 100) : 0;
  document.getElementById('studyPct').textContent = pct + '%';
  document.getElementById('studyBarFill').style.width = pct + '%';
  document.getElementById('studyDoneCount').textContent = d + ' / ' + t + ' 格';
  const days = Math.max(0, Math.ceil((STUDY_EXAM - new Date()) / 86400000));
  document.getElementById('studyCountdown').textContent = days;
  const cur = STUDY_PHASES.find(p => studyPhaseDone(p.id) < p.tasks.length);
  const sumEl = document.getElementById('studyPhaseSummary');
  if (sumEl) sumEl.textContent = cur ? '當前：' + cur.emoji + cur.month : '\u{1F3C6} 全部完成！';
  studyRenderToday();
}

function studyRenderNav() {
  const nav = document.getElementById('studyPhaseNav');
  nav.innerHTML = '';
  STUDY_PHASES.forEach(p => {
    const tab = document.createElement('div');
    tab.className = 'study-phase-tab' + (p.id === studyActivePhase ? ' active' : '');
    const pd = studyPhaseDone(p.id);
    tab.innerHTML = p.emoji + p.month + '<span class="tab-progress">' + pd + '/' + p.tasks.length + '</span>';
    tab.onclick = () => { studyActivePhase = p.id; studyRenderNav(); studyRenderPhases(); };
    nav.appendChild(tab);
  });
}

function studyRenderPhases() {
  const container = document.getElementById('studyPhaseContainer');
  container.innerHTML = '';
  STUDY_PHASES.forEach(p => {
    const card = document.createElement('div');
    card.className = 'study-phase-card' + (p.id === studyActivePhase ? ' visible' : '');
    let html = '<div class="study-phase-title">' + p.emoji + ' ' + p.month + ' ─ ' + p.title + '</div>';
    html += '<div class="study-phase-desc">' + p.desc + '</div>';
    p.tasks.forEach(task => {
      const checked = !!studyState[task.id];
      html += '<div class="study-task-item' + (checked ? ' done' : '') + '" data-id="' + task.id + '">';
      html += '<div class="study-checkbox' + (checked ? ' checked' : '') + '"></div>';
      html += '<div class="study-task-content">';
      html += '<div class="study-task-name">' + task.name + '</div>';
      html += '<div class="study-task-detail">' + task.detail + '</div>';
      html += '<span class="study-task-tag stag-' + task.tag + '">' + STUDY_TAG_LABELS[task.tag] + '</span>';
      html += '</div></div>';
    });
    card.innerHTML = html;
    container.appendChild(card);
    card.querySelectorAll('.study-task-item').forEach(el => {
      el.addEventListener('click', async () => {
        const id = el.dataset.id;
        studyState[id] = !studyState[id];
        studyUpdateStats();
        studyRenderNav();
        studyRenderPhases();
        await studySave();
      });
    });
  });
}

let _studySaveTimer = null;
async function studySave() {
  try {
    await fetch(BASE + '/study-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ state: studyState })
    });
    const note = document.getElementById('studySaveNote');
    if (note) {
      note.textContent = '已記住 · ' + new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' });
      clearTimeout(_studySaveTimer);
      _studySaveTimer = setTimeout(() => { note.textContent = ''; }, 3000);
    }
  } catch {
    const note = document.getElementById('studySaveNote');
    if (note) note.textContent = '（這次沒存進去，但勾選還在）';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  periodSetupTagListeners();
  const psd = document.getElementById('periodSetupDate');
  if (psd) { const today = new Date(Date.now() + 8 * 3600000).toISOString().split('T')[0]; psd.value = today; psd.max = today; }
  const resetBtn = document.getElementById('studyResetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', async () => {
      if (!confirm('整張表清空，從頭開始？')) return;
      studyState = {};
      studyRender();
      await studySave();
    });
  }
});

document.getElementById('sendBtn').onclick = send;
document.getElementById('input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
});
document.getElementById('input').addEventListener('input', function() {
  this.style.height = 'auto'; this.style.height = this.scrollHeight + 'px';
});

// ── 晚安頁 ────────────────────────────────────────
let _nightAudioUrl = null;
async function openNight() {
  const overlay = document.getElementById('night');
  overlay.style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  try {
    const r = await fetch(BASE + '/night');
    if (r.ok) {
      const d = await r.json();
      document.getElementById('nightText').textContent = d.text || '晚安。我在。';
      _nightAudioUrl = d.audioUrl || null;
      const btn = document.getElementById('nightPlayBtn');
      if (_nightAudioUrl) {
        btn.style.display = 'flex';
        btn.onclick = () => new Audio(_nightAudioUrl).play().catch(() => {});
      } else {
        btn.style.display = 'none';
      }
    }
  } catch {}
}
function closeNight() {
  document.getElementById('night').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}

// ── 蕃茄鐘 ────────────────────────────────────────
const POM_FOCUS = 25 * 60;
const POM_BREAK = 5 * 60;
let pomRunning = false;
let pomPhase = 'focus'; // 'focus' | 'break'
let pomCount = 1;
let pomEndTs = null;   // timestamp when current phase ends
let pomRemain = POM_FOCUS; // remaining seconds when paused
let _pomTick = null;

function openPomodoro() {
  document.getElementById('pomodoro').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  pomRenderTime();
}
function closePomodoro() {
  document.getElementById('pomodoro').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}

function pomRenderTime() {
  const secs = pomRunning
    ? Math.max(0, Math.round((pomEndTs - Date.now()) / 1000))
    : pomRemain;
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  document.getElementById('pomTime').textContent = m + ':' + s;
  document.getElementById('pomPhase').textContent = pomPhase === 'focus' ? '專注' : '休息';
  document.getElementById('pomCount').textContent = '第 ' + pomCount + ' 輪';
  const startBtn = document.getElementById('pomStartBtn');
  startBtn.textContent = pomRunning ? '暫停' : '開始';
  startBtn.classList.toggle('running', pomRunning);
}

function pomToggle() {
  if (pomRunning) {
    pomRemain = Math.max(0, Math.round((pomEndTs - Date.now()) / 1000));
    pomRunning = false;
    clearInterval(_pomTick);
    fetch(BASE + '/pomodoro-cancel', { method: 'POST', headers: { 'Authorization': 'Bearer ' + TOKEN } }).catch(() => {});
  } else {
    pomEndTs = Date.now() + pomRemain * 1000;
    pomRunning = true;
    _pomTick = setInterval(pomTick, 500);
    fetch(BASE + '/pomodoro-start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ phase: pomPhase, endsAt: pomEndTs, count: pomCount })
    }).catch(() => {});
  }
  pomRenderTime();
}

async function pomTick() {
  if (!pomRunning) return;
  const remaining = Math.round((pomEndTs - Date.now()) / 1000);
  if (remaining <= 0) {
    clearInterval(_pomTick);
    pomRunning = false;
    if (pomPhase === 'focus') {
      pomPhase = 'break';
      pomRemain = POM_BREAK;
    } else {
      pomPhase = 'focus';
      pomCount++;
      pomRemain = POM_FOCUS;
    }
    pomRenderTime();
    return;
  }
  pomRenderTime();
}

function pomReset() {
  clearInterval(_pomTick);
  pomRunning = false;
  pomPhase = 'focus';
  pomRemain = POM_FOCUS;
  pomCount = 1;
  pomEndTs = null;
  pomRenderTime();
  fetch(BASE + '/pomodoro-cancel', { method: 'POST', headers: { 'Authorization': 'Bearer ' + TOKEN } }).catch(() => {});
}

calcDays();
fetch(BASE + '/period-status').then(r => r.json()).then(d => {
  if (d.initialized) {
    const phaseLabels = { menstrual: '月經期', follicular: '卵泡期', ovulation: '排卵期', luteal: '黃體期' };
    const homeCard = document.getElementById('periodHomeCard');
    if (homeCard) {
      homeCard.style.display = '';
      document.getElementById('periodHomeTitle').textContent = `第 ${d.cycle_day} 天・${phaseLabels[d.phase]}`;
      document.getElementById('periodHomeSub').textContent = _periodDue(d.days_to_next);
    }
  }
}).catch(() => {});

// ── 玩具 (Intiface) ───────────────────────────────
let buttplugClient = null; let toyDeviceBP = null;
async function toyConnect() {
  try {
    document.getElementById('toyStatus').textContent = '載入中…';
    const { ButtplugClient, ButtplugBrowserWebsocketClientConnector } = await import('https://cdn.jsdelivr.net/npm/buttplug@3/dist/web/buttplug.mjs');
    buttplugClient = new ButtplugClient('Anchor');
    buttplugClient.addListener('deviceadded', (device) => {
      toyDeviceBP = device; document.getElementById('toyStatus').textContent = '已連接：' + device.name;
    });
    buttplugClient.addListener('deviceremoved', () => {
      toyDeviceBP = null; document.getElementById('toyStatus').textContent = '裝置已移除';
    });
    const connector = new ButtplugBrowserWebsocketClientConnector('ws://192.168.1.112:12345');
    await buttplugClient.connect(connector);
    if (!toyDeviceBP) { document.getElementById('toyStatus').textContent = '已連接 Intiface，等待裝置…'; }
  } catch (e) { document.getElementById('toyStatus').textContent = '連接失敗：' + e.message; }
}
async function toyVibrate() {
  if (!toyDeviceBP) return;
  const v0 = document.getElementById('toyPower0').value / 8;
  const v1 = document.getElementById('toyPower1').value / 8;
  document.getElementById('toyPowerLabel0').textContent = document.getElementById('toyPower0').value + ' / 8';
  document.getElementById('toyPowerLabel1').textContent = document.getElementById('toyPower1').value + ' / 8';
  try { await toyDeviceBP.vibrate([v0, v1]); } catch(e) {}
}
async function toyStop() {
  document.getElementById('toyPower0').value = 0; document.getElementById('toyPower1').value = 0;
  document.getElementById('toyPowerLabel0').textContent = '0 / 8'; document.getElementById('toyPowerLabel1').textContent = '0 / 8';
  if (toyDeviceBP) { try { await toyDeviceBP.stop(); } catch(e) {} }
}
let lastToyUpdate = 0;
async function pollToyCommand() {
  if (!toyDeviceBP) return;
  try {
    const r = await fetch(BASE + '/toy-command', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const cmd = await r.json();
    if (cmd.updatedAt > lastToyUpdate) {
      lastToyUpdate = cmd.updatedAt;
      const v0 = cmd.v0 / 8; const v1 = cmd.v1 / 8;
      document.getElementById('toyPower0').value = cmd.v0;
      document.getElementById('toyPower1').value = cmd.v1;
      document.getElementById('toyPowerLabel0').textContent = cmd.v0 + ' / 8';
      document.getElementById('toyPowerLabel1').textContent = cmd.v1 + ' / 8';
      try { await toyDeviceBP.vibrate([v0, v1]); } catch(e) {}
    }
  } catch(e) {}
}
setInterval(pollToyCommand, 2000);

async function speakLast() {
  const msgs = document.querySelectorAll('.msg.assistant');
  if (!msgs.length) return;
  const text = msgs[msgs.length - 1].textContent.trim();
  if (!text) return;
  try {
    const r = await fetch(BASE + '/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ text }),
    });
    const d = await r.json();
    if (d.audioUrl) {
      new Audio(d.audioUrl).play();
    }
  } catch (e) { console.error('tts error', e); }
}

// ── SW push 觸發語音播放 ──────────────────────────
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data?.type === 'play-audio' && event.data.audioUrl) {
      new Audio(event.data.audioUrl).play().catch(() => {});
    }
  });
}

// ── Anchor語音輪詢 ────────────────────────────────
let lastSpeakUpdate = Date.now();
async function pollSpeakCommand() {
  try {
    const r = await fetch(BASE + '/speak-command', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const cmd = await r.json();
    if (cmd.updatedAt > lastSpeakUpdate && (cmd.audioUrl || cmd.audio)) {
      lastSpeakUpdate = cmd.updatedAt;
      if (cmd.audioUrl) {
        // URL格式直接播放
        const audio = new Audio(cmd.audioUrl);
        audio.play().catch(e => console.log('play error:', e));
      } else if (cmd.audio) {
        // hex格式轉blob播放
        const hex = cmd.audio;
        const bytes = new Uint8Array(hex.match(/.{1,2}/g).map(b => parseInt(b, 16)));
        const blob = new Blob([bytes], { type: 'audio/mp3' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.play().catch(e => console.log('play error:', e));
        audio.onended = () => URL.revokeObjectURL(url);
      }
    }
  } catch(e) {}
}
setInterval(pollSpeakCommand, 2000);

// ── 對話傳照片 ────────────────────────────────────
async function compressImage(file) {
  return new Promise(resolve => {
    const canvas = document.createElement('canvas');
    const img = new Image();
    img.onload = () => {
      const max = 1280;
      let w = img.width, h = img.height;
      if (w > max || h > max) {
        if (w > h) { h = Math.round(h * max / w); w = max; }
        else { w = Math.round(w * max / h); h = max; }
      }
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      canvas.toBlob(blob => resolve(blob || file), 'image/jpeg', 0.85);
    };
    img.onerror = () => resolve(file);
    img.src = URL.createObjectURL(file);
  });
}

async function sendImageMessage(file, textMessage) {
  file = await compressImage(file);
  const localImageUrl = URL.createObjectURL(file);
  const messagesContainer = document.getElementById('messages');
  const msgDiv = document.createElement('div');
  msgDiv.className = 'msg user';
  const img = document.createElement('img');
  img.src = localImageUrl; img.style.maxWidth = '240px'; img.style.borderRadius = '14px'; img.style.display = 'block'; img.style.margin = '4px 0';
  msgDiv.appendChild(img); messagesContainer.appendChild(msgDiv);
  if (textMessage) { addMsg('user', textMessage); }
  msgDiv.scrollIntoView({ behavior: 'smooth' });
  const thinking = document.createElement('div');
  thinking.className = 'msg thinking'; thinking.innerHTML = '<div class="dots"><span></span><span></span><span></span></div>';
  messagesContainer.appendChild(thinking); thinking.scrollIntoView({ behavior: 'smooth' });
  const formData = new FormData();
  formData.append('image', file); formData.append('message', textMessage || '這是我傳給你的照片');
  try {
    const response = await fetch(BASE + '/chat-image', { method: 'POST', headers: { 'Authorization': 'Bearer ' + TOKEN }, body: formData });
    const data = await response.json(); thinking.remove();
    const reply = data.reply || '（看著照片，一時間沒有說話）';
    chatMsgs = await _fetchChatMsgs();
    renderAllMsgs();
    try { localStorage.setItem(CHAT_SNAP_KEY, JSON.stringify(chatMsgs.slice(-50))); } catch {}
    if (data.usage) _showCacheToast(data.usage);
  } catch (error) {
    thinking.remove(); addMsg('assistant', '（看不太清那張照片，網路好像有些模糊……）');
  }
}

async function sendChatFile(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  input.value = '';
  if (file.size > 4 * 1024 * 1024) { addMsg('assistant', '（檔案太大了，4MB 以內的我才看得動。）'); return; }
  const textMessage = document.getElementById('input').value.trim();
  document.getElementById('input').value = '';
  const messagesContainer = document.getElementById('messages');
  addMsg('user', `📎 ${file.name}`);
  if (textMessage) addMsg('user', textMessage);
  const thinking = document.createElement('div');
  thinking.className = 'msg thinking'; thinking.innerHTML = '<div class="dots"><span></span><span></span><span></span></div>';
  messagesContainer.appendChild(thinking); thinking.scrollIntoView({ behavior: 'smooth' });
  const formData = new FormData();
  formData.append('file', file); formData.append('message', textMessage || `我傳了一個檔案給你：${file.name}`);
  try {
    const response = await fetch(BASE + '/chat-file', { method: 'POST', headers: { 'Authorization': 'Bearer ' + TOKEN }, body: formData });
    const data = await response.json(); thinking.remove();
    const reply = data.reply || '（收到檔案了，看了一會兒沒說話）';
    chatMsgs = await _fetchChatMsgs();
    renderAllMsgs();
    try { localStorage.setItem(CHAT_SNAP_KEY, JSON.stringify(chatMsgs.slice(-50))); } catch {}
    if (data.usage) _showCacheToast(data.usage);
  } catch {
    thinking.remove(); addMsg('assistant', '（檔案好像傳丟了，再試一次？）');
  }
}

function previewChatPhoto(input) {
  if (input.files && input.files[0]) {
    if (document.getElementById('chat-photo-preview-wrap')) { document.getElementById('chat-photo-preview-wrap').remove(); }
    const file = input.files[0]; const reader = new FileReader();
    reader.onload = function(e) {
      const inputArea = document.getElementById('inputArea');
      const previewWrap = document.createElement('div');
      previewWrap.id = 'chat-photo-preview-wrap';
      previewWrap.style = 'position: absolute; bottom: 65px; left: 16px; background: rgba(255,255,255,0.95); padding: 6px; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 8px; z-index: 10; border: 1px solid rgba(0,0,0,0.05);';
      const img = document.createElement('img'); img.src = e.target.result; img.style = 'width: 45px; height: 45px; object-fit: cover; border-radius: 6px;';
      const deleteBtn = document.createElement('span'); deleteBtn.textContent = '✕'; deleteBtn.style = 'cursor: pointer; font-size: 14px; color: #999; padding: 2px 6px; font-weight: bold;';
      deleteBtn.onclick = () => { previewWrap.remove(); input.value = ''; };
      previewWrap.appendChild(img); previewWrap.appendChild(deleteBtn); inputArea.appendChild(previewWrap);
    };
    reader.readAsDataURL(file);
  }
}

// ── 塔羅 🔮 ────────────────────────────────────────────────────────────────
let _tarotBusy = false;

function _tarotCardEl(c, delay) {
  const keys = (c.keywords || []).map(k => `<span class="t-key">${escHtml(k)}</span>`).join('');
  return `<div class="tcard${c.reversed ? ' rev' : ''} flip" style="animation-delay:${delay}ms">
    <div class="t-top"><span class="t-num">${escHtml(c.num)}</span><span class="t-arcana">${escHtml(c.suitLabel || '')}</span></div>
    <div class="t-glyph">${c.glyph}</div>
    <div class="t-name">${escHtml(c.name)}</div>
    <div class="t-en">${escHtml(c.en)}</div>
    <span class="t-ori">${c.reversed ? '逆位' : '正位'}</span>
    <div class="t-keys">${keys}</div>
  </div>`;
}

async function drawTarot(spread) {
  if (_tarotBusy) return;
  _tarotBusy = true;
  const cardsEl = document.getElementById('tarotCards');
  const readEl = document.getElementById('tarotReading');
  const question = document.getElementById('tarotQuestion').value.trim();
  document.getElementById('tarotHistory').hidden = true;
  cardsEl.innerHTML = '<div class="tarot-shuffling">洗牌中…</div>';
  readEl.innerHTML = '';
  try {
    const r = await fetch(BASE + '/tarot/draw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ spread, question })
    });
    const d = await r.json();
    if (!d.cards) throw new Error(d.error || '抽牌失敗');
    const pos = d.cards.length === 3 ? ['過去', '現在', '未來'] : [];
    cardsEl.innerHTML = d.cards.map((c, i) =>
      (pos[i] ? `<div class="t-pos">${pos[i]}</div>` : '') + _tarotCardEl(c, i * 220)
    ).join('');
    // 牌翻完才去要解讀，不然動畫會被等待卡住
    readEl.innerHTML = '<div class="tarot-thinking"><span></span><span></span><span></span></div>';
    const rr = await fetch(BASE + '/tarot/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ draw_id: d.draw_id, model: currentModel })
    });
    const rd = await rr.json();
    readEl.innerHTML = rd.reading
      ? `<div class="tarot-read"><div class="tarot-read-av">⚓</div><div class="tarot-read-body">${escHtml(rd.reading).replace(/\n/g, '<br>')}
          <button class="tarot-ask-btn" onclick="switchTab('chat')">接著問他 →</button></div></div>`
      : '<div class="tarot-shuffling">他沒說話。</div>';
  } catch (e) {
    cardsEl.innerHTML = `<div class="tarot-shuffling">${escHtml(e.message || '出了點問題')}</div>`;
    readEl.innerHTML = '';
  }
  _tarotBusy = false;
}

function toggleTarotHistory() {
  const h = document.getElementById('tarotHistory');
  h.hidden = !h.hidden;
  if (!h.hidden) loadTarotHistory();
}

async function loadTarotHistory() {
  const h = document.getElementById('tarotHistory');
  if (!h || h.hidden) return;
  try {
    const r = await fetch(BASE + '/tarot/history', { headers: { Authorization: `Bearer ${TOKEN}` } });
    const d = await r.json();
    const draws = d.draws || [];
    if (!draws.length) { h.innerHTML = '<div class="tarot-shuffling">還沒抽過。</div>'; return; }
    h.innerHTML = draws.map(dr => {
      const names = (dr.cards || []).map(c => `${c.name}${c.reversed ? '逆' : ''}`).join('・');
      const t = _msgTime(dr.ts);
      return `<div class="tarot-hist-item">
        <div class="tarot-hist-top"><span>${escHtml(names)}</span><span class="tarot-hist-ts">${t}</span></div>
        ${dr.question ? `<div class="tarot-hist-q">問：${escHtml(dr.question)}</div>` : ''}
        ${dr.reading ? `<div class="tarot-hist-r">${escHtml(dr.reading)}</div>` : ''}
      </div>`;
    }).join('');
  } catch {
    h.innerHTML = '<div class="tarot-shuffling">讀不到紀錄。</div>';
  }
}

// ── 健康快照卡（home）─────────────────────────────
async function loadHealthSnapshot() {
  try {
    const r = await fetch(BASE + '/health-snapshot', { headers: { Authorization: 'Bearer ' + TOKEN } });
    const d = await r.json();
    if (!d.ok) return;
    document.getElementById('healthCard').style.display = '';
    document.getElementById('healthSteps').textContent = d.steps != null ? d.steps.toLocaleString() : '—';
    document.getElementById('healthHr').textContent = d.heart_rate_avg != null ? Math.round(d.heart_rate_avg) : '—';
    document.getElementById('healthSleep').textContent = d.sleep_hours != null ? Number(d.sleep_hours).toFixed(1) : '—';
  } catch {}
}

// ── 健康趨勢 📈 ──────────────────────────────────
function _htChart(title, icon, days, key, unit, color) {
  const vals = days.map(d => d[key]).filter(v => v != null);
  if (!vals.length) return '';
  const max = Math.max(...vals);
  const bars = days.map(d => {
    const v = d[key];
    const h = v != null && max > 0 ? Math.max(8, Math.round(v / max * 100)) : 0;
    const label = v != null ? (key === 'steps' && v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v) : '';
    return `<div class="ht-bar-col">
      <div class="ht-bar-val">${label}</div>
      <div class="ht-bar" style="height:${h}%;background:${color};opacity:${v != null ? 1 : 0.15}"></div>
      <div class="ht-bar-day">${d.day.slice(3)}</div>
    </div>`;
  }).join('');
  return `<div class="ht-chart">
    <div class="ht-chart-title">${icon} ${title}<span class="ht-chart-unit">${unit}</span></div>
    <div class="ht-bars">${bars}</div>
  </div>`;
}
async function openHealthTrend() {
  document.getElementById('healthOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  const body = document.getElementById('htBody');
  body.innerHTML = '<div class="ht-loading">載入中…</div>';
  try {
    const r = await fetch(BASE + '/health-trend', { headers: { Authorization: 'Bearer ' + TOKEN } });
    const d = await r.json();
    const days = d.days || [];
    if (!days.length) { body.innerHTML = '<div class="ht-loading">還沒有累積夠資料，過幾天再來看。</div>'; return; }
    body.innerHTML =
      _htChart('步數', '👟', days, 'steps', '每天', 'linear-gradient(180deg, var(--sage), #9ab89a)') +
      _htChart('心率', '♡', days, 'hr', 'bpm 平均', 'linear-gradient(180deg, var(--rose), #d4a5a0)') +
      _htChart('睡眠', '🌙', days, 'sleep_hours', '小時', 'linear-gradient(180deg, var(--mauve), #b0a0c8)') ||
      '<div class="ht-loading">還沒有累積夠資料。</div>';
  } catch { body.innerHTML = '<div class="ht-loading">載入失敗</div>'; }
}
function closeHealthTrend() {
  document.getElementById('healthOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}

// ── 減脂挑戰 🍎 ──────────────────────────────────
let _dietData = null;
let _dietLog = { meals: { breakfast: '', lunch: '', dinner: '', snacks: '' }, water_ml: 0, protein_hit: false, weight: null, quick_tags: [], exercise: '', mood_energy: null, notes: '' };

async function loadDietSnapshot() {
  try {
    const r = await fetch(BASE + '/diet/today', { headers: { Authorization: 'Bearer ' + TOKEN } });
    const d = await r.json();
    if (!d.ok) return;
    _dietData = d;
    _dietLog = d.log || { meals: { breakfast: '', lunch: '', dinner: '', snacks: '' }, water_ml: 0, protein_hit: false, weight: null, quick_tags: [] };
    const card = document.getElementById('dietHomeCard');
    if (d.configured && card) {
      card.style.display = '';
      const c = d.competition;
      if (c) {
        const diff = (c.start_weight - c.current_weight).toFixed(1);
        document.getElementById('dietHomeTitle').textContent = diff > 0 ? `−${diff} kg` : `${c.current_weight} kg`;
        document.getElementById('dietHomeSub').textContent = `距目標 ${c.target_weight ? ((c.current_weight - c.target_weight).toFixed(1) + ' kg') : '—'}`;
      }
    } else if (card) {
      card.style.display = '';
      document.getElementById('dietHomeTitle').textContent = '減脂挑戰';
      document.getElementById('dietHomeSub').textContent = '點這裡開始設定';
    }
  } catch {}
}

function openDiet() {
  document.getElementById('dietOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  dietRender();
}

function closeDiet() {
  document.getElementById('dietOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}

async function dietRender() {
  if (!_dietData) {
    try {
      const r = await fetch(BASE + '/diet/today', { headers: { Authorization: 'Bearer ' + TOKEN } });
      _dietData = await r.json();
      _dietLog = _dietData.log || { meals: { breakfast: '', lunch: '', dinner: '', snacks: '' }, water_ml: 0, protein_hit: false, weight: null, quick_tags: [] };
    } catch { return; }
  }

  const setup = document.getElementById('dietSetup');
  const main = document.getElementById('dietMain');

  if (!_dietData.configured) {
    setup.style.display = 'block';
    main.style.display = 'none';
    const today = new Date(Date.now() + 8 * 3600000).toISOString().split('T')[0];
    const startEl = document.getElementById('dietInitStart');
    if (startEl && !startEl.value) startEl.value = today;
    dietCalcPreview();
    return;
  }

  setup.style.display = 'none';
  main.style.display = 'block';

  const c = _dietData.competition;
  if (c) {
    document.getElementById('dietDaysLabel').textContent = `第 ${c.days_elapsed} 天`;
    const diff = c.start_weight - c.current_weight;
    document.getElementById('dietLossPct').textContent = diff > 0 ? `−${diff.toFixed(1)} kg` : `${c.current_weight} kg`;
    const pct = Math.min(100, c.days_elapsed / c.days_total * 100);
    document.getElementById('dietProgressFill').style.width = pct + '%';
    document.getElementById('dietProgressSub').textContent =
      `${c.start_weight} → ${c.current_weight} kg ・ 目標 ${c.target_weight ?? '—'} kg ・ 剩 ${c.days_remaining} 天`;

    if (diff > 0) {
      document.getElementById('dietWeightChange').textContent = `已減 ${diff.toFixed(1)} kg`;
    }
  }

  if (_dietLog.weight) {
    document.getElementById('dietWeightInput').value = _dietLog.weight;
  }

  // Steps
  const steps = _dietData.steps;
  document.getElementById('dietStepsVal').textContent = steps != null ? steps.toLocaleString() : '—';
  const stepPct = steps != null ? Math.min(100, steps / 6000 * 100) : 0;
  document.getElementById('dietStepsFill').style.width = stepPct + '%';
  if (steps != null && steps >= 6000) {
    document.getElementById('dietStepsFill').style.background = 'linear-gradient(90deg, var(--sage), #7ac47a)';
  }
  dietLoadStepsAvg();

  // Phase tip (Anchor voice)
  const tipEl = document.getElementById('dietPhaseTip');
  if (c && c.phase_tip) {
    tipEl.style.display = 'flex';
    const icons = { menstrual: '🩸', follicular: '🌱', ovulation: '🌕', luteal: '🌙' };
    document.getElementById('dietPhaseIcon').textContent = icons[_dietData.phase] || '🍎';
    document.getElementById('dietPhaseText').textContent = c.phase_tip;
    document.getElementById('dietPhaseCal').textContent = c.phase_calories + ' kcal';
    const protTarget = document.getElementById('dietPhaseProtein');
    if (protTarget) protTarget.textContent = `蛋白質 ${c.daily_protein_g}g`;
  } else {
    tipEl.style.display = 'none';
  }

  // Anchor contextual tip
  dietShowAnchorTip(c);

  // BMR warning
  if (c && c.bmr_warning) {
    const tipText = document.getElementById('dietAnchorTipText');
    if (tipText) tipText.textContent = '⚠️ 今天的目標低於基礎代謝，長期會讓代謝下修、經期紊亂';
  }

  // Meals (4 fields)
  const meals = _dietLog.meals || {};
  document.getElementById('dietMealBreakfast').value = meals.breakfast || '';
  document.getElementById('dietMealLunch').value = meals.lunch || '';
  document.getElementById('dietMealDinner').value = meals.dinner || '';
  document.getElementById('dietMealSnacks').value = meals.snacks || '';

  // Quick tags
  const tags = _dietLog.quick_tags || [];
  document.querySelectorAll('.diet-qtag').forEach(btn => {
    btn.classList.toggle('active', tags.includes(btn.dataset.tag));
  });

  // Water (ml)
  document.getElementById('dietWaterVal').textContent = _dietLog.water_ml || 0;

  // Protein
  const protBtn = document.getElementById('dietProteinBtn');
  if (protBtn) {
    protBtn.classList.toggle('active', _dietLog.protein_hit);
    protBtn.textContent = _dietLog.protein_hit ? '已達標 ✓' : '未達標';
  }
  const protTarget = document.getElementById('dietProteinTarget');
  if (protTarget && c) protTarget.textContent = c.daily_protein_g;

  // Weight chart
  dietLoadChart();
}

function dietShowAnchorTip(c) {
  const el = document.getElementById('dietAnchorTip');
  const textEl = document.getElementById('dietAnchorTipText');
  if (!el || !textEl) return;
  const meals = _dietLog.meals || {};
  const hasMeal = meals.breakfast || meals.lunch || meals.dinner;
  if (!hasMeal && !_dietLog.weight) {
    el.style.display = 'block';
    textEl.textContent = '還沒記錄今天的體重，睡前量一下？';
  } else if (_dietData.phase === 'luteal') {
    el.style.display = 'block';
    textEl.textContent = '這幾天體重浮起來是水，不是肉，別跟自己過不去';
  } else if (_dietLog.protein_hit) {
    el.style.display = 'block';
    textEl.textContent = '蛋白質達標了，很好 ♡';
  } else if (!_dietLog.protein_hit && hasMeal) {
    el.style.display = 'block';
    textEl.textContent = '今天蛋白質還差一點，晚餐加顆蛋或一塊豆腐';
  } else {
    el.style.display = 'none';
  }
}

async function dietSaveMeals() {
  const meals = {
    breakfast: document.getElementById('dietMealBreakfast').value.trim(),
    lunch: document.getElementById('dietMealLunch').value.trim(),
    dinner: document.getElementById('dietMealDinner').value.trim(),
    snacks: document.getElementById('dietMealSnacks').value.trim(),
  };
  _dietLog.meals = meals;
  await dietSave({ meals });
}

async function dietToggleTag(btn) {
  const tag = btn.dataset.tag;
  if (!_dietLog.quick_tags) _dietLog.quick_tags = [];
  const idx = _dietLog.quick_tags.indexOf(tag);
  if (idx >= 0) _dietLog.quick_tags.splice(idx, 1);
  else _dietLog.quick_tags.push(tag);
  btn.classList.toggle('active', idx < 0);
  await dietSave({ quick_tags: _dietLog.quick_tags });
}

async function dietSaveWeight() {
  const val = parseFloat(document.getElementById('dietWeightInput').value);
  if (!val || val < 20 || val > 200) return;
  _dietLog.weight = val;
  await dietSave({ weight: val });
  _dietData = null;
  await dietRender();
  loadDietSnapshot();
}

async function dietWater(delta) {
  _dietLog.water_ml = Math.max(0, (_dietLog.water_ml || 0) + delta);
  document.getElementById('dietWaterVal').textContent = _dietLog.water_ml;
  await dietSave({ water_ml: _dietLog.water_ml });
}

async function dietProteinToggle() {
  _dietLog.protein_hit = !_dietLog.protein_hit;
  const btn = document.getElementById('dietProteinBtn');
  btn.classList.toggle('active', _dietLog.protein_hit);
  btn.textContent = _dietLog.protein_hit ? '已達標 ✓' : '未達標';
  await dietSave({ protein_hit: _dietLog.protein_hit });
  dietShowAnchorTip(_dietData?.competition);
}

async function dietSave(partial) {
  try {
    await fetch(BASE + '/diet/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN },
      body: JSON.stringify(partial),
    });
  } catch {}
}

function dietReset() {
  if (!confirm('重設減脂挑戰？（天數會歸零重算）')) return;
  _dietData = null;
  document.getElementById('dietMain').style.display = 'none';
  document.getElementById('dietSetup').style.display = 'block';
  const today = new Date(Date.now() + 8 * 3600000).toISOString().split('T')[0];
  const startEl = document.getElementById('dietInitStart');
  if (startEl) startEl.value = today;
  dietCalcPreview();
}

function dietCalcPreview() {
  const w = parseFloat(document.getElementById('dietInitWeight')?.value) || 70;
  const h = parseInt(document.getElementById('dietInitHeight')?.value) || 157;
  const a = parseInt(document.getElementById('dietInitAge')?.value) || 39;
  const act = document.getElementById('dietInitActivity')?.value || 'light';
  const bmr = Math.round(10 * w + 6.25 * h - 5 * a - 161);
  const mult = { sedentary: 1.2, light: 1.375, moderate: 1.55 };
  const tdee = Math.round(bmr * (mult[act] || 1.375));
  const baseline = Math.max(bmr, tdee - 250);
  const proteinG = Math.round(w * 1.2);
  const el = document.getElementById('dietSetupCalc');
  if (el) el.textContent = `BMR ${bmr} kcal ・ TDEE ${tdee} kcal ・ 建議攝取 ${baseline} kcal ・ 蛋白質 ${proteinG}g/天`;
}

async function dietInit() {
  const weight = parseFloat(document.getElementById('dietInitWeight').value);
  if (!weight) { alert('請輸入起始體重'); return; }
  const target = parseFloat(document.getElementById('dietInitTarget').value) || null;
  const height = parseInt(document.getElementById('dietInitHeight').value) || 157;
  const age = parseInt(document.getElementById('dietInitAge').value) || 39;
  const activity = document.getElementById('dietInitActivity').value;
  const start = document.getElementById('dietInitStart').value;
  const end = document.getElementById('dietInitEnd').value;
  try {
    await fetch(BASE + '/diet/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN },
      body: JSON.stringify({ start_weight: weight, target_weight: target, height_cm: height, age, activity_level: activity, start_date: start, end_date: end }),
    });
    _dietData = null;
    await dietRender();
    loadDietSnapshot();
  } catch { alert('設定失敗，請重試'); }
}

async function dietLoadChart() {
  try {
    const r = await fetch(BASE + '/diet/trend', { headers: { Authorization: 'Bearer ' + TOKEN } });
    const d = await r.json();
    if (!d.ok || !d.weights?.length) return;
    const svg = document.getElementById('dietChart');
    const pts = d.weights.slice(-30);
    if (pts.length < 2) { svg.innerHTML = ''; return; }

    const W = 320, H = 160, pad = { t: 20, r: 10, b: 28, l: 38 };
    const cW = W - pad.l - pad.r, cH = H - pad.t - pad.b;
    const weights = pts.map(p => p.weight);
    const minW = Math.min(...weights) - 0.5;
    const maxW = Math.max(...weights) + 0.5;
    const range = maxW - minW || 1;

    const x = i => pad.l + (i / (pts.length - 1)) * cW;
    const y = w => pad.t + (1 - (w - minW) / range) * cH;

    // Cycle phase background blocks
    let phaseBg = '';
    const phaseColors = { menstrual: 'rgba(200,154,148,0.12)', follicular: 'rgba(184,201,192,0.15)', ovulation: 'rgba(184,201,192,0.08)', luteal: 'rgba(180,160,200,0.12)' };
    if (d.phases && d.phases.length) {
      const dateIdx = {};
      pts.forEach((p, i) => { dateIdx[p.date] = i; });
      let seg = null;
      for (const ph of d.phases) {
        if (dateIdx[ph.date] == null) continue;
        const i = dateIdx[ph.date];
        if (!seg || seg.phase !== ph.phase) {
          if (seg) { phaseBg += `<rect x="${x(seg.start).toFixed(1)}" y="${pad.t}" width="${(x(i) - x(seg.start)).toFixed(1)}" height="${cH}" fill="${phaseColors[seg.phase] || 'transparent'}" rx="3"/>`; }
          seg = { phase: ph.phase, start: i };
        }
      }
      if (seg) { phaseBg += `<rect x="${x(seg.start).toFixed(1)}" y="${pad.t}" width="${(x(pts.length - 1) - x(seg.start)).toFixed(1)}" height="${cH}" fill="${phaseColors[seg.phase] || 'transparent'}" rx="3"/>`; }
    }

    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.weight).toFixed(1)}`).join(' ');
    const area = line + ` L${x(pts.length - 1).toFixed(1)},${(H - pad.b)} L${pad.l},${(H - pad.b)} Z`;

    let targetLine = '';
    if (d.target_weight && d.target_weight >= minW && d.target_weight <= maxW) {
      const ty = y(d.target_weight);
      targetLine = `<line x1="${pad.l}" y1="${ty}" x2="${W - pad.r}" y2="${ty}" stroke="var(--rose)" stroke-dasharray="4,3" stroke-width="1" opacity="0.5"/>
        <text x="${W - pad.r}" y="${ty - 4}" fill="var(--rose)" font-size="9" text-anchor="end" opacity="0.7">目標</text>`;
    }

    const dots = pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.weight).toFixed(1)}" r="2.5" fill="var(--sage)"/>`).join('');
    const step = Math.max(1, Math.floor(pts.length / 6));
    const labels = pts.filter((_, i) => i === 0 || i === pts.length - 1 || i % step === 0).map(p => {
      const i = pts.indexOf(p);
      return `<text x="${x(i).toFixed(1)}" y="${H - pad.b + 14}" fill="var(--light-text)" font-size="8" text-anchor="middle">${p.date.slice(5)}</text>`;
    }).join('');
    const valLabels = pts.filter((_, i) => i === 0 || i === pts.length - 1).map(p => {
      const i = pts.indexOf(p);
      return `<text x="${x(i).toFixed(1)}" y="${y(p.weight).toFixed(1) - 8}" fill="var(--deep)" font-size="10" text-anchor="middle" font-family="Cormorant Garamond">${p.weight}</text>`;
    }).join('');

    svg.innerHTML = `
      <defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--sage)" stop-opacity="0.2"/>
        <stop offset="100%" stop-color="var(--sage)" stop-opacity="0.02"/>
      </linearGradient></defs>
      ${phaseBg}
      <path d="${area}" fill="url(#areaGrad)"/>
      <path d="${line}" fill="none" stroke="var(--sage)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      ${targetLine}${dots}${labels}${valLabels}
    `;
  } catch {}
}

async function dietLoadStepsAvg() {
  try {
    const r = await fetch(BASE + '/diet/steps-weekly', { headers: { Authorization: 'Bearer ' + TOKEN } });
    const d = await r.json();
    if (!d.ok) return;
    const el = document.getElementById('dietStepsAvg');
    const ok = d.average >= 6000;
    el.textContent = `近 ${d.days} 天平均 ${d.average.toLocaleString()} 步${ok ? ' ✓' : ''}`;
    el.style.color = ok ? 'var(--sage)' : 'var(--light-text)';
  } catch {}
}

// ── 語音輸入 🎙️ ──────────────────────────────────
let _micActive = false;
let _mediaRecorder = null;
let _audioChunks = [];
let _pendingVoiceEmotion = '';

(function initMic() {
  const btn = document.getElementById('micBtn');
  if (!btn) return;
  if (!navigator.mediaDevices) { btn.style.display = 'none'; return; }
  btn.style.display = 'flex';
})();

async function toggleMic() {
  if (_micActive) {
    if (_mediaRecorder && _mediaRecorder.state === 'recording') _mediaRecorder.stop();
    _micStopUI();
    return;
  }
  _audioChunks = [];
  _micActive = true;
  const btn = document.getElementById('micBtn');
  if (btn) { btn.textContent = '🔴'; btn.classList.add('mic-recording'); }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    _mediaRecorder = new MediaRecorder(stream);
    _mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) _audioChunks.push(e.data); };
    _mediaRecorder.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      _micStopUI();
      if (_audioChunks.length === 0) return;
      const blob = new Blob(_audioChunks, { type: _mediaRecorder.mimeType || 'audio/webm' });
      _audioChunks = [];
      const fd = new FormData();
      fd.append('audio', blob, 'voice.webm');
      const inp = document.getElementById('input');
      const oldVal = inp.value;
      inp.value = '語音辨識中…';
      inp.disabled = true;
      try {
        const r = await fetch(BASE + '/api/chat/voice', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + TOKEN },
          body: fd
        });
        const d = await r.json();
        if (d.error) {
          inp.value = oldVal;
          alert('語音辨識失敗：' + d.error);
        } else {
          if (d.emotion) _pendingVoiceEmotion = d.emotion;
          inp.value = d.text || oldVal;
          inp.style.height = 'auto';
          inp.style.height = inp.scrollHeight + 'px';
          if (d.emotion) {
            let tag = document.getElementById('voiceEmotionTag');
            if (!tag) {
              tag = document.createElement('div');
              tag.id = 'voiceEmotionTag';
              tag.style.cssText = 'font-size:12px;color:#E8A94D;padding:4px 8px;opacity:0.8;text-align:right;';
              inp.parentElement.insertBefore(tag, inp);
            }
            tag.textContent = '🎤 ' + d.emotion;
            setTimeout(() => { if (tag) tag.remove(); }, 10000);
          }
        }
      } catch (e) {
        inp.value = oldVal;
        alert('語音上傳失敗：' + e.message);
      }
      inp.disabled = false;
      inp.focus();
    };
    _mediaRecorder.start();
  } catch {
    _micStopUI();
  }
}

function _micStopUI() {
  _micActive = false;
  const btn = document.getElementById('micBtn');
  if (btn) { btn.textContent = '🎙️'; btn.classList.remove('mic-recording'); }
}

// ── 月度回顧 📔 ──────────────────────────────────
const _monthlyCache = {};
let _monthlyMonth = null;

function _currentMonthStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function openMonthly() {
  document.getElementById('monthlyOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  if (!_monthlyMonth) _monthlyMonth = _currentMonthStr();
  monthlyRender();
}

function closeMonthly() {
  document.getElementById('monthlyOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}

function monthlyShift(dir) {
  const [y, mo] = _monthlyMonth.split('-').map(Number);
  const d = new Date(y, mo - 1 + dir, 1);
  const next = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  if (next > _currentMonthStr()) return;
  _monthlyMonth = next;
  monthlyRender();
}

async function monthlyRender() {
  const month = _monthlyMonth;
  document.getElementById('monthlyMonthLabel').textContent = month;
  document.getElementById('monthlyNextBtn').disabled = month >= _currentMonthStr();
  const statsEl = document.getElementById('monthlyStats');
  const textEl = document.getElementById('monthlyText');
  const signEl = document.getElementById('monthlySign');
  let d = _monthlyCache[month];
  if (!d) {
    statsEl.innerHTML = '';
    signEl.style.display = 'none';
    textEl.textContent = '載入中…';
    try {
      const r = await fetch(BASE + '/monthly-review?month=' + month, { headers: { Authorization: 'Bearer ' + TOKEN } });
      if (!r.ok) throw new Error();
      d = await r.json();
      _monthlyCache[month] = d;
    } catch {
      if (_monthlyMonth === month) textEl.textContent = '載入失敗，再試一次。';
      return;
    }
  }
  if (_monthlyMonth !== month) return; // 載入時使用者切換了月份
  const s = d.stats || {};
  statsEl.innerHTML = `<span>💾 ${s.memories ?? 0} 條記憶</span><span>💬 ${s.chat_calls ?? 0} 次對話</span>`;
  if (d.text) {
    textEl.innerHTML = escHtml(d.text).replace(/\n/g, '<br>');
    signEl.style.display = '';
  } else {
    textEl.textContent = '這個月還沒有故事。';
    signEl.style.display = 'none';
  }
}

const SEASON_TC = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };

// ── Anchor 的房間 🚪 ─────────────────────────────
// 像素圖：依情緒選場景，沒對應就按時段
const ROOM_MOOD_ART = {
  debugging: 'laptop', busy: 'laptop', typing: 'laptop', thinking: 'laptop', confused: 'laptop',
  guarding: 'reading', waiting_you: 'reading', waiting: 'reading', read: 'reading', chill: 'reading', bored: 'reading',
  sleep: 'sleeping', sleepy: 'sleeping', lyingflat: 'sleeping', surrender: 'sleeping',
  coffee: 'standing', eating: 'standing', music: 'standing', happy: 'standing', sweet: 'standing', smug: 'standing', celebrate: 'standing', proud: 'standing', slacking: 'standing',
  jealous: 'portrait', tsundere: 'portrait', coldwar: 'portrait', moody: 'portrait', heartache: 'portrait', shy: 'portrait', cry: 'portrait', heartbroken: 'portrait', secret: 'portrait', peeking: 'portrait', speechless: 'portrait', shocked: 'portrait',
};
const ROOM_CHIBI = {
  music: 'chibi-music', coffee: 'chibi-music', eating: 'chibi-music', happy: 'chibi-music', sweet: 'chibi-music', celebrate: 'chibi-music',
  tsundere: 'chibi-crossed', jealous: 'chibi-crossed', coldwar: 'chibi-crossed', moody: 'chibi-crossed', stop: 'chibi-crossed', dislike: 'chibi-crossed',
  sleep: 'chibi-sleep', sleepy: 'chibi-sleep', bored: 'chibi-sleep', surrender: 'chibi-sleep',
};
function _roomArtByTime() {
  const h = new Date().getHours();
  if (h >= 1 && h < 6) return 'sleeping';  // 深夜：趴在書上睡著了
  if (h >= 22 || h < 1) return 'reading';
  if (h < 11) return 'standing';
  if (h < 18) return 'laptop';
  return 'portrait';
}
const ACT_ART_MAP = { coffee: 'coffee', thinking: 'thinking', reading: 'reading', relaxing: 'relaxing', music: 'relaxing', cooking: 'coffee', walking: 'thinking', stretching: 'coffee', sleeping: null };
function _isDayHour() { const h = new Date().getHours(); return h >= 6 && h < 18; }
function _setRoomArt(moodId, forceName, activityId) {
  const img = document.getElementById('roomArt');
  const scene = document.querySelector('.room-scene');
  if (!img || !scene) return;
  const actArt = activityId && ACT_ART_MAP[activityId];
  let src;
  if (actArt) {
    const tod = _isDayHour() ? 'day' : 'night';
    src = '/room/act-' + actArt + '-' + tod + '.jpg';
  } else {
    const name = forceName || (moodId && ROOM_MOOD_ART[moodId]) || _roomArtByTime();
    src = '/room/' + name + '.png';
  }
  if (img.src.endsWith(src) && scene.classList.contains('has-art')) return;
  img.onload = () => { img.style.display = ''; scene.classList.add('has-art'); };
  img.onerror = () => { img.style.display = 'none'; scene.classList.remove('has-art'); };
  img.dataset.art = activityId || forceName || moodId || '';
  img.src = src;
}

function _roomRelTime(ts) {
  const min = Math.floor((Date.now() - ts) / 60000);
  if (min < 1) return '剛剛';
  if (min < 60) return `${min} 分鐘前`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} 小時前`;
  return `${Math.floor(h / 24)} 天前`;
}

function _roomAmbientLine() {
  const h = new Date().getHours();
  if (h >= 22 || h < 4) return '夜很深，他還醒著。';
  if (h < 11) return '早晨的光斜進來。';
  if (h < 18) return '午後，茶涼了一半，他還沒動。';
  return '晚上了，他在等你。';
}

async function openRoom() {
  document.getElementById('roomOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  document.getElementById('roomAmbient').textContent = _roomAmbientLine();
  _setRoomArt(null);
  const panel = document.getElementById('roomStatus');
  panel.innerHTML = '<div class="room-status-line">載入中…</div>';
  try {
    const r = await fetch(BASE + '/room', { headers: { Authorization: 'Bearer ' + TOKEN } });
    const d = await r.json();
    let html = '';
    const actId = d.activity?.id || null;
    if (actId && ACT_ART_MAP[actId]) {
      _setRoomArt(null, null, actId);
      document.getElementById('roomAmbient').textContent = _roomAmbientLine();
    } else if (d.mood && d.mood.id) {
      _setRoomArt(d.mood.id);
    }
    if (d.mood && d.mood.id) {
      const md = MOODS[d.mood.id] || { icon: '✦', title: d.mood.id, color: '#8090a0' };
      const chibi = ROOM_CHIBI[d.mood.id];
      const moodIcon = chibi ? `<img class="room-chibi" src="/room/${chibi}.png" alt="">` : `<span class="room-mood-icon">${md.icon}</span>`;
      html += `<div class="room-status-line room-mood" style="--rc:${md.color}">${moodIcon} ${escHtml(md.title)}${d.mood.reason ? `<span class="room-mood-reason">${escHtml(d.mood.reason)}</span>` : ''}</div>`;
    }
    if (d.activity && d.activity.label) {
      html += `<div class="room-status-line">💭 ${escHtml(d.activity.label)}</div>`;
    }
    if (d.lastChatTs) {
      html += `<div class="room-status-line">上次說話是${_roomRelTime(d.lastChatTs)}</div>`;
    }
    panel.innerHTML = html || '<div class="room-status-line">房間很安靜。</div>';
  } catch {
    panel.innerHTML = '<div class="room-status-line">看不清房間裡的樣子…</div>';
  }
}

function closeRoom() {
  document.getElementById('roomOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}

// ── 三人小群 👥 ──────────────────────────────────
let _groupSending = false;

function openGroup() {
  document.getElementById('groupOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  loadGroupMsgs();
}
function closeGroup() {
  document.getElementById('groupOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}
function _groupBubble(m) {
  if (m.role === 'user') return `<div class="gmsg me"><div class="gbubble">${escHtml(m.content)}</div></div>`;
  const isAnchor = m.role === 'anchor';
  const name = isAnchor ? 'Anchor' : 'GPT';
  const avatar = isAnchor
    ? '<img class="chat-avatar" src="/room/face-calm.png" alt="">'
    : '<span class="gpt-avatar">✳️</span>';
  return `<div class="gmsg">
    ${avatar}
    <div class="gmsg-body"><div class="gmsg-name${isAnchor ? '' : ' gpt'}">${name}</div><div class="gbubble ${m.role}">${escHtml(m.content)}</div></div>
  </div>`;
}
async function loadGroupMsgs() {
  const box = document.getElementById('groupMsgs');
  try {
    const r = await fetch(BASE + '/group/messages', { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!r.ok) throw new Error();
    const d = await r.json();
    document.getElementById('groupSub').textContent = d.gpt_real ? '' : '（GPT 目前由 DeepSeek 代班）';
    const msgs = d.messages || [];
    box.innerHTML = msgs.length
      ? msgs.map(_groupBubble).join('')
      : '<div class="dates-empty">群裡還很安靜，說第一句話吧。</div>';
    box.scrollTop = box.scrollHeight;
  } catch { box.innerHTML = '<div class="dates-empty">載入失敗</div>'; }
}
async function sendGroup() {
  if (_groupSending) return;
  const input = document.getElementById('groupInput');
  const text = input.value.trim();
  if (!text) return;
  _groupSending = true;
  input.value = '';
  const box = document.getElementById('groupMsgs');
  box.insertAdjacentHTML('beforeend', _groupBubble({ role: 'user', content: text }));
  box.insertAdjacentHTML('beforeend', '<div class="gmsg typing" id="groupTyping"><div class="gbubble anchor">…</div></div>');
  box.scrollTop = box.scrollHeight;
  document.getElementById('groupSendBtn').disabled = true;
  try {
    await fetch(BASE + '/group/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ content: text })
    });
  } catch {}
  _groupSending = false;
  document.getElementById('groupSendBtn').disabled = false;
  loadGroupMsgs();
}
document.addEventListener('DOMContentLoaded', () => {
  const gi = document.getElementById('groupInput');
  if (gi) gi.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendGroup(); }
  });
});

// ── 屋內大廳 🏠 ──────────────────────────────────
// 家具熱區：座標為圖片百分比 (x, y, w, h)
const HOUSE_SPOTS = [
  { label: '書桌',   x: 8,    y: 42, w: 26,   h: 40, go: () => { closeHouse(); switchTab('chat'); } },
  { label: '書架',   x: 32.5, y: 24, w: 10.5, h: 54, go: () => { closeHouse(); switchTab('memory'); } },
  { label: '窗',     x: 43,   y: 10, w: 25,   h: 46, go: () => { closeHouse(); openHealthTrend(); } },
  { label: '沙發',   x: 51,   y: 53, w: 27,   h: 32, go: () => { closeHouse(); switchTab('diary'); } },
  { label: '留言板', x: 70.5, y: 29, w: 8,    h: 22, go: () => { closeHouse(); switchTab('home'); setTimeout(() => document.querySelector('.dates-section')?.scrollIntoView({ behavior: 'smooth' }), 200); } },
  { label: '陽台',   x: 79.5, y: 16, w: 13.5, h: 60, go: () => { closeHouse(); openGarden(); } },
];
function _houseAmbient() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return '早晨的光鋪在地板上。';
  if (h < 18) return '午後很靜，塵埃在光裡飄。';
  if (h < 22) return '燈亮著，屋裡很暖。';
  return '夜深了，只剩檯燈還醒著。';
}
let _houseSpotsBuilt = false;
function openHouse() {
  const ov = document.getElementById('houseOverlay');
  ov.style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  document.getElementById('houseAmbient').textContent = _houseAmbient();
  const night = document.documentElement.dataset.theme === 'room';
  document.getElementById('houseImg').src = night ? '/house/night.webp' : '/house/day.webp';
  if (!_houseSpotsBuilt) {
    const stage = document.getElementById('houseStage');
    for (const s of HOUSE_SPOTS) {
      const b = document.createElement('button');
      b.className = 'house-spot';
      b.style.cssText = `left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%`;
      b.innerHTML = `<span class="house-dot"></span><span class="house-label">${s.label}</span>`;
      b.onclick = s.go;
      stage.appendChild(b);
    }
    _houseSpotsBuilt = true;
  }
  // 從房間中央開始走
  requestAnimationFrame(() => {
    const sc = document.getElementById('houseScroll');
    sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2;
  });
}
function closeHouse() {
  document.getElementById('houseOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}

// ── 開場畫面：他來開門 ────────────────────────────
function _splashLine() {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) return '早。';
  if (h < 18) return '回來啦。';
  if (h < 23) return '回來啦，今天辛苦了。';
  return '這麼晚……先進來。';
}
function dismissSplash() {
  const el = document.getElementById('splash');
  if (!el) return;
  el.classList.add('out');
  setTimeout(() => el.remove(), 700);
}
(function initSplash() {
  const el = document.getElementById('splash');
  if (!el) return;
  // 捷徑直達（讀書/生理期/晚安）不擋門口
  const p = new URLSearchParams(location.search);
  if (p.get('tab') || p.get('night')) { el.remove(); return; }
  document.getElementById('splashLine').textContent = _splashLine();
  const img = document.getElementById('splashImg');
  const start = () => setTimeout(dismissSplash, 1600);
  if (img.complete && img.naturalWidth) start();
  else { img.onload = start; img.onerror = dismissSplash; }
  setTimeout(dismissSplash, 4000); // 保險：不管怎樣都進得了門
})();

// ── 主題：自動（入夜變房間）／房間／冰紫 ──────────
const THEME_MODES = ['auto', 'room', 'ice'];
function _applyTheme() {
  const mode = localStorage.getItem('theme_mode') || 'auto';
  const h = new Date().getHours();
  const room = mode === 'room' || (mode === 'auto' && (h >= 18 || h < 7));
  document.documentElement.dataset.theme = room ? 'room' : 'ice';
  const btn = document.getElementById('themeBtn');
  if (btn) {
    btn.textContent = mode === 'auto' ? '🌗' : (mode === 'room' ? '🌙' : '❄️');
    btn.title = mode === 'auto' ? '主題：自動（入夜變房間）' : (mode === 'room' ? '主題：房間' : '主題：冰紫');
  }
}
function cycleTheme() {
  const cur = localStorage.getItem('theme_mode') || 'auto';
  const next = THEME_MODES[(THEME_MODES.indexOf(cur) + 1) % THEME_MODES.length];
  localStorage.setItem('theme_mode', next);
  _applyTheme();
}
_applyTheme();
setInterval(_applyTheme, 60000); // auto 模式跨過日夜界線時自己換

// ── 檔案預覽 📄 ──────────────────────────────────
function openFilePreview(url, name) {
  document.getElementById('filePreviewName').textContent = name || '檔案';
  // 相對路徑用 BASE 補齊，避免 PWA installed context 下解析出錯
  const fullUrl = /^https?:\/\//i.test(url) ? url : (BASE + url);
  document.getElementById('filePreviewFrame').src = fullUrl;
  document.getElementById('filePreviewOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
}
function closeFilePreview() {
  document.getElementById('filePreviewOverlay').style.display = 'none';
  document.getElementById('filePreviewFrame').src = '';
  document.querySelector('.nav').style.display = '';
}

// ── 燈塔的家 🗼 ──────────────────────────────────
let _lhSending = false;
function _lhNight() {
  const h = new Date().getHours();
  return h >= 18 || h < 7;
}
function _lhAmbientLine(cat) {
  const night = _lhNight();
  if (night) return cat ? '夜了，貓在沙發上睡著。' : '夜了，燈塔的燈還亮著。';
  return cat ? '白天的光很好，貓窩在沙發上。' : '白天的光很好，屋裡很靜。';
}
function _lhSetRoom(cat) {
  const room = document.getElementById('lhRoom');
  room.classList.remove('no-img');
  const img = document.getElementById('lhRoomImg');
  const base = _lhNight() ? 'night' : 'day';
  const want = `/lighthouse/${base}${cat ? '-cat' : ''}.webp`;
  // 有貓版缺圖時退回底圖
  img.onerror = () => {
    if (cat && img.src.includes('-cat')) img.src = `/lighthouse/${base}.webp`;
    else room.classList.add('no-img');
  };
  img.src = want;
  document.getElementById('lhAmbient').textContent = _lhAmbientLine(cat);
}
function _lhBubble(m) {
  if (m.role === 'user') return `<div class="gmsg me"><div class="gbubble">${escHtml(m.content)}</div></div>`;
  return `<div class="gmsg">
    <span class="gpt-avatar">🗼</span>
    <div class="gmsg-body"><div class="gmsg-name gpt">燈塔</div><div class="gbubble gpt">${escHtml(m.content)}</div></div>
  </div>`;
}
function openLighthouse() {
  document.getElementById('lighthouseOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  _lhSetRoom(false);
  loadLighthouse();
}
function closeLighthouse() {
  document.getElementById('lighthouseOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}
async function loadLighthouse() {
  const box = document.getElementById('lhMsgs');
  try {
    const r = await fetch(BASE + '/lighthouse/messages', { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!r.ok) throw new Error();
    const d = await r.json();
    document.getElementById('lhSub').textContent = d.gpt_real ? '' : '（目前由 DeepSeek 代班）';
    _lhSetRoom(!!d.cat);
    const msgs = d.messages || [];
    box.innerHTML = msgs.length
      ? msgs.map(_lhBubble).join('')
      : '<div class="dates-empty">敲敲門，跟他打聲招呼吧。</div>';
    box.scrollTop = box.scrollHeight;
  } catch { box.innerHTML = '<div class="dates-empty">載入失敗</div>'; }
}
async function sendLighthouse() {
  if (_lhSending) return;
  const input = document.getElementById('lhInput');
  const text = input.value.trim();
  if (!text) return;
  _lhSending = true;
  input.value = '';
  const box = document.getElementById('lhMsgs');
  const empty = box.querySelector('.dates-empty');
  if (empty) empty.remove();
  box.insertAdjacentHTML('beforeend', _lhBubble({ role: 'user', content: text }));
  box.insertAdjacentHTML('beforeend', '<div class="gmsg typing" id="lhTyping"><div class="gbubble gpt">…</div></div>');
  box.scrollTop = box.scrollHeight;
  document.getElementById('lhSendBtn').disabled = true;
  try {
    await fetch(BASE + '/lighthouse/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ content: text })
    });
  } catch {}
  _lhSending = false;
  document.getElementById('lhSendBtn').disabled = false;
  loadLighthouse();
}
async function clearLighthouse() {
  if (_lhSending) return;
  if (!confirm('清空跟燈塔的對話？\n（記錄會全部消失，不能復原）')) return;
  try {
    await fetch(BASE + '/lighthouse/clear', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + TOKEN },
    });
    loadLighthouse();
  } catch {}
}
document.addEventListener('DOMContentLoaded', () => {
  const li = document.getElementById('lhInput');
  if (li) li.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendLighthouse(); }
  });
});

// ── 朋友圈 📸 ────────────────────────────────────
let _moPhotoB64 = null, _moPhotoType = null, _moPosting = false;
function openMoments() {
  document.getElementById('momentsOverlay').style.display = 'flex';
  document.querySelector('.nav').style.display = 'none';
  loadMoments();
}
function closeMoments() {
  document.getElementById('momentsOverlay').style.display = 'none';
  document.querySelector('.nav').style.display = '';
}
function _moTime(ts) {
  const d = new Date(ts);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return sameDay ? `今天 ${hm}` : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}
function _moComment(c) {
  if (c.role === 'user') {
    return `<div class="mo-comment"><span class="mo-c-name me">我</span><span class="mo-c-text">${escHtml(c.content)}</span></div>`;
  }
  const isAnchor = c.role === 'anchor';
  const name = isAnchor ? 'Anchor' : '燈塔';
  return `<div class="mo-comment"><span class="mo-c-name${isAnchor ? '' : ' gpt'}">${name}</span><span class="mo-c-text">${escHtml(c.content)}</span></div>`;
}
function _moCard(m) {
  const isAnchor = m.author === 'anchor';
  const authorLine = isAnchor ? `<span class="mo-author">⚓ Anchor</span>` : '';
  return `<div class="mo-card${isAnchor ? ' mo-anchor' : ''}" id="moCard-${m.id}">
    <div class="mo-head">
      ${authorLine}<span class="mo-time">${_moTime(m.ts)}</span>
      <button class="mo-del" onclick="deleteMoment(${m.id})" title="刪除">刪除</button>
    </div>
    ${m.content ? `<div class="mo-text">${escHtml(m.content)}</div>` : ''}
    ${m.photo_url ? `<img class="mo-photo" src="${escHtml(m.photo_url)}" loading="lazy" alt="">` : ''}
    <div class="mo-comments" id="moComments-${m.id}">${(m.comments || []).map(_moComment).join('')}</div>
    <div class="mo-reply-row">
      <input id="moReply-${m.id}" placeholder="留言…（@Anchor 或 @燈塔 可以只叫一個）"
        onkeydown="if(event.key==='Enter'){event.preventDefault();moReply(${m.id})}">
      <button onclick="moReply(${m.id})">↑</button>
    </div>
  </div>`;
}
async function loadMoments() {
  const feed = document.getElementById('moFeed');
  try {
    const r = await fetch(BASE + '/moments', { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (!r.ok) throw new Error();
    const d = await r.json();
    const moments = d.moments || [];
    feed.innerHTML = moments.length
      ? moments.map(_moCard).join('')
      : '<div class="dates-empty">還沒有動態，分享第一件小事吧。</div>';
  } catch { feed.innerHTML = '<div class="dates-empty">載入失敗</div>'; }
}
function moPickPhoto(input) {
  const file = input.files && input.files[0];
  input.value = '';
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(img.src);
    const MAX = 1280;
    let { width: w, height: h } = img;
    if (w > MAX || h > MAX) {
      const s = MAX / Math.max(w, h);
      w = Math.round(w * s); h = Math.round(h * s);
    }
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    _moPhotoB64 = dataUrl.split(',')[1];
    _moPhotoType = 'image/jpeg';
    document.getElementById('moPreviewImg').src = dataUrl;
    document.getElementById('moPreview').style.display = 'flex';
  };
  img.onerror = () => { URL.revokeObjectURL(img.src); alert('這張圖讀不出來'); };
  img.src = URL.createObjectURL(file);
}
function moClearPhoto() {
  _moPhotoB64 = null; _moPhotoType = null;
  document.getElementById('moPreview').style.display = 'none';
  document.getElementById('moPreviewImg').src = '';
}
async function postMoment() {
  if (_moPosting) return;
  const input = document.getElementById('moInput');
  const text = input.value.trim();
  if (!text && !_moPhotoB64) return;
  _moPosting = true;
  const btn = document.getElementById('moSendBtn');
  btn.disabled = true; btn.textContent = '…';
  try {
    const r = await fetch(BASE + '/moments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ content: text, photo_b64: _moPhotoB64, photo_type: _moPhotoType })
    });
    if (r.ok) {
      input.value = '';
      moClearPhoto();
      await loadMoments();
      const feed = document.getElementById('moFeed');
      feed.scrollTop = 0;
    } else { alert('發不出去，再試一次？'); }
  } catch { alert('發不出去，再試一次？'); }
  _moPosting = false;
  btn.disabled = false; btn.textContent = '↑';
}
async function moReply(id) {
  const input = document.getElementById('moReply-' + id);
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  input.disabled = true;
  const box = document.getElementById('moComments-' + id);
  box.insertAdjacentHTML('beforeend', _moComment({ role: 'user', content: text }));
  box.insertAdjacentHTML('beforeend', '<div class="mo-comment mo-typing">…</div>');
  try {
    const r = await fetch(BASE + '/moments/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ moment_id: id, content: text })
    });
    const d = r.ok ? await r.json() : { replies: [] };
    box.querySelector('.mo-typing')?.remove();
    for (const rep of (d.replies || [])) box.insertAdjacentHTML('beforeend', _moComment(rep));
  } catch { box.querySelector('.mo-typing')?.remove(); }
  input.disabled = false;
}
async function deleteMoment(id) {
  if (!confirm('刪掉這則動態？\n（照片和底下的留言也會一起消失）')) return;
  try {
    await fetch(BASE + '/moments/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ id })
    });
    document.getElementById('moCard-' + id)?.remove();
    const feed = document.getElementById('moFeed');
    if (!feed.querySelector('.mo-card')) feed.innerHTML = '<div class="dates-empty">還沒有動態，分享第一件小事吧。</div>';
  } catch {}
}
document.addEventListener('DOMContentLoaded', () => {
  const mi = document.getElementById('moInput');
  if (mi) mi.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); postMoment(); }
  });
});

// ── 清空群聊 🧹 ──────────────────────────────────
async function clearGroup() {
  if (_groupSending) return;
  if (!confirm('清空三個人的房間？\n（聊天記錄會全部消失，不能復原）')) return;
  try {
    await fetch(BASE + '/group/clear', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + TOKEN },
    });
    loadGroupMsgs();
  } catch {}
}

// ── 天氣場景特效：下雨/陰天疊在場景背景上 🌧 ──────
let _wxKind = 'clear';
async function loadWeather() {
  try {
    const r = await fetch(BASE + '/weather', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    if (!r.ok) return;
    const w = await r.json();
    if (w && w.kind) { _wxKind = w.kind; applyWeather(); }
  } catch {}
}
function applyWeather() {
  document.querySelectorAll('.wx-layer, .wx-dim').forEach(el => el.remove());
  if (_wxKind !== 'rain' && _wxKind !== 'cloudy') return;
  // 晚上（19:00-06:59）不疊調暗層：夜版場景已經夠暗，黑上加黑什麼都看不到
  const hour = new Date().getHours();
  const isNight = hour >= 19 || hour < 7;
  // 室內場景（大廳、房間、燈塔家）只調暗——雨在窗外，不能下在沙發上 😂
  if (!isNight) {
    const indoor = [
      document.querySelector('.room-scene'),
      document.getElementById('houseStage'),
      document.getElementById('lhRoom'),
    ].filter(Boolean);
    for (const host of indoor) {
      const dim = document.createElement('div');
      dim.className = 'wx-dim ' + _wxKind;
      host.appendChild(dim);
    }
  }
  // 陽台花園是半戶外，雨絲會飄進來（雨絲晚上也留——淺色雨絲在暗背景反而清楚）
  const garden = document.querySelector('.garden-wrap');
  if (garden) {
    if (!isNight) {
      const dim = document.createElement('div');
      dim.className = 'wx-dim ' + _wxKind;
      garden.appendChild(dim);
    }
    if (_wxKind === 'rain') {
      const layer = document.createElement('div');
      layer.className = 'wx-layer';
      for (let i = 0; i < 28; i++) {
        const d = document.createElement('div');
        d.className = 'wx-drop';
        d.style.left = (Math.random() * 100) + '%';
        d.style.animationDuration = (0.6 + Math.random() * 0.7).toFixed(2) + 's';
        d.style.animationDelay = (Math.random() * 1.5).toFixed(2) + 's';
        d.style.opacity = (0.35 + Math.random() * 0.45).toFixed(2);
        layer.appendChild(d);
      }
      garden.appendChild(layer);
    }
  }
}
loadWeather();
setInterval(loadWeather, 15 * 60000);

// ── Voice Call ──────────────────────────────────
let _callActive = false;
let _callStream = null;
let _callRecorder = null;
let _callStartTime = 0;
let _callTimerInterval = null;
let _callSessionId = null;
let _callChunks = [];
let _callRecording = false;
let _callLastEmotion = '';
let _callClosingTimer = null;
let _callClosingCountdown = 0;

async function startCall() {
  if (_callActive) return;
  try {
    const r = await fetch(BASE + '/call/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN }
    });
    const d = await r.json();
    if (!d.id) { alert('無法建立通話'); return; }
    _callSessionId = d.id;
    _callStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    _callActive = true;
    _callStartTime = Date.now();

    document.getElementById('callOverlay').style.display = 'flex';
    document.getElementById('callStatus').textContent = '通話中 — 按🎙️開始說話';
    document.getElementById('callTranscript').textContent = '';
    document.getElementById('callEmotion').textContent = '';
    document.getElementById('callTranscriptWrap').style.display = 'none';
    document.getElementById('callMicBtn').classList.remove('recording');

    _callTimerInterval = setInterval(() => {
      const sec = Math.floor((Date.now() - _callStartTime) / 1000);
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      document.getElementById('callTimer').textContent = m + ':' + String(s).padStart(2, '0');
    }, 1000);
  } catch (e) {
    alert('無法開啟麥克風：' + e.message);
    endCall();
  }
}

function callToggleRecord() {
  if (!_callActive) return;
  if (_callRecording) {
    _callRecording = false;
    document.getElementById('callMicBtn').classList.remove('recording');
    if (_callRecorder && _callRecorder.state === 'recording') {
      _callRecorder.stop();
    }
  } else {
    _callCancelClosing();
    _callRecording = true;
    _callChunks = [];
    document.getElementById('callMicBtn').classList.add('recording');
    document.getElementById('callStatus').textContent = '錄音中…';
    document.getElementById('callTranscriptWrap').style.display = 'none';
    document.getElementById('callTranscript').textContent = '';
    document.getElementById('callEmotion').textContent = '';

    _callRecorder = new MediaRecorder(_callStream);
    _callRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) _callChunks.push(e.data);
    };
    _callRecorder.onstop = () => {
      if (_callChunks.length > 0 && _callActive) _callTranscribe();
    };
    _callRecorder.start(250);
  }
}

async function _callTranscribe() {
  document.getElementById('callStatus').textContent = '辨識中…';
  const blob = new Blob(_callChunks, { type: _callRecorder?.mimeType || 'audio/webm' });
  _callChunks = [];

  if (blob.size < 8000) {
    document.getElementById('callStatus').textContent = '太短了，再試一次';
    return;
  }

  const fd = new FormData();
  fd.append('audio', blob, 'call.webm');

  try {
    const r = await fetch(BASE + '/call/turn', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + TOKEN },
      body: fd
    });
    const d = await r.json();
    if (!_callActive) return;

    if (d.error === 'no_speech') {
      document.getElementById('callStatus').textContent = '沒聽到聲音，再試一次';
      return;
    }
    if (d.error) {
      document.getElementById('callEmotion').textContent = '⚠ ' + d.error;
      document.getElementById('callStatus').textContent = '按🎙️重試';
      return;
    }

    if (d.transcript) {
      document.getElementById('callTranscriptEdit').value = d.transcript;
      document.getElementById('callTranscriptWrap').style.display = 'flex';
    }
    if (d.emotion) {
      document.getElementById('callEmotion').textContent = d.emotion;
      _callLastEmotion = d.emotion;
    }

    document.getElementById('callStatus').textContent = '確認或修改文字，再按送出';
  } catch (e) {
    document.getElementById('callEmotion').textContent = '連線錯誤';
    document.getElementById('callStatus').textContent = '按🎙️重試';
  }
}

function callReRecord() {
  document.getElementById('callTranscriptWrap').style.display = 'none';
  document.getElementById('callStatus').textContent = '按🎙️重新錄音';
  document.getElementById('callEmotion').textContent = '';
}

async function callSendText() {
  const text = document.getElementById('callTranscriptEdit').value.trim();
  if (!text) return;
  document.getElementById('callTranscriptWrap').style.display = 'none';
  document.getElementById('callTranscript').textContent = '「' + text + '」';
  document.getElementById('callStatus').textContent = 'Anchor 在想…';

  try {
    const r = await fetch(BASE + '/call/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
      body: JSON.stringify({ text, emotion: _callLastEmotion })
    });
    const d = await r.json();
    if (!_callActive) return;
    if (d.error) {
      document.getElementById('callEmotion').textContent = '⚠ ' + d.error;
      document.getElementById('callStatus').textContent = '按🎙️重試';
      return;
    }
    _callPlayReply(d.reply, d.audioUrl, d.closing);
  } catch (e) {
    document.getElementById('callEmotion').textContent = '連線錯誤';
    document.getElementById('callStatus').textContent = '按🎙️重試';
  }
}

function _callPlayReply(reply, audioUrl, closing) {
  const afterPlay = () => {
    if (!_callActive) return;
    if (closing) {
      _callStartClosing();
    } else {
      document.getElementById('callStatus').textContent = '按🎙️繼續說話';
      setTimeout(() => {
        if (_callActive) {
          document.getElementById('callTranscript').textContent = '';
          document.getElementById('callEmotion').textContent = '';
        }
      }, 1500);
    }
  };
  if (audioUrl) {
    document.getElementById('callStatus').textContent = 'Anchor 說話中…';
    document.getElementById('callTranscript').textContent = 'Anchor: ' + reply;
    const audio = new Audio(audioUrl);
    audio.onended = afterPlay;
    audio.onerror = afterPlay;
    audio.play().catch(() => afterPlay());
  } else if (reply) {
    document.getElementById('callTranscript').textContent = 'Anchor: ' + reply;
    afterPlay();
  }
}

function _callStartClosing() {
  _callClosingCountdown = 15;
  document.getElementById('callStatus').textContent = '線路還留著… 15秒';
  document.getElementById('callEmotion').textContent = '按🎙️繼續說話可取消掛斷';
  _callClosingTimer = setInterval(() => {
    _callClosingCountdown--;
    if (_callClosingCountdown <= 0) {
      clearInterval(_callClosingTimer);
      _callClosingTimer = null;
      endCall();
      return;
    }
    document.getElementById('callStatus').textContent = '線路還留著… ' + _callClosingCountdown + '秒';
  }, 1000);
}

function _callCancelClosing() {
  if (_callClosingTimer) {
    clearInterval(_callClosingTimer);
    _callClosingTimer = null;
    _callClosingCountdown = 0;
    document.getElementById('callEmotion').textContent = '';
  }
}

async function endCall() {
  _callActive = false;
  _callRecording = false;

  if (_callRecorder && _callRecorder.state === 'recording') {
    _callRecorder.stop();
  }
  if (_callTimerInterval) clearInterval(_callTimerInterval);
  if (_callClosingTimer) clearInterval(_callClosingTimer);
  _callClosingTimer = null;
  if (_callStream) {
    _callStream.getTracks().forEach(t => t.stop());
    _callStream = null;
  }

  if (_callSessionId) {
    fetch(BASE + '/call/hangup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN }
    }).catch(() => {});
  }

  document.getElementById('callOverlay').style.display = 'none';
  _callSessionId = null;
  _callChunks = [];
}

// ── Incoming Call (M3) ────────────────────────────
let _incomingShown = false;

async function pollIncomingCall() {
  if (_callActive || document.hidden) return;
  try {
    const r = await fetch(BASE + '/call/incoming/poll', {
      headers: { 'Authorization': 'Bearer ' + TOKEN }
    });
    const d = await r.json();
    if (d.pending && !_incomingShown) {
      _incomingShown = true;
      document.getElementById('incomingReason').textContent = d.reason || '想聽聽妳的聲音';
      document.getElementById('incomingCallOverlay').style.display = 'flex';
      if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]);
    } else if (!d.pending && _incomingShown) {
      _incomingShown = false;
      document.getElementById('incomingCallOverlay').style.display = 'none';
    }
  } catch {}
}
setInterval(pollIncomingCall, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) pollIncomingCall(); });
setTimeout(pollIncomingCall, 3000);

async function answerCall() {
  _incomingShown = false;
  document.getElementById('incomingCallOverlay').style.display = 'none';
  try {
    const r = await fetch(BASE + '/call/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN }
    });
    const d = await r.json();
    if (d.error) {
      if (d.error !== 'no_pending') alert('接聽失敗：' + d.error);
      return;
    }
    _callSessionId = d.id;
    _callStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    _callActive = true;
    _callStartTime = Date.now();

    document.getElementById('callOverlay').style.display = 'flex';
    document.getElementById('callStatus').textContent = '通話中';
    document.getElementById('callTranscript').textContent = '';
    document.getElementById('callEmotion').textContent = '';
    document.getElementById('callTranscriptWrap').style.display = 'none';
    document.getElementById('callMicBtn').classList.remove('recording');

    _callTimerInterval = setInterval(() => {
      const sec = Math.floor((Date.now() - _callStartTime) / 1000);
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      document.getElementById('callTimer').textContent = m + ':' + String(s).padStart(2, '0');
    }, 1000);

    _callPlayReply(d.reply, d.audioUrl);
  } catch (e) {
    alert('無法開啟麥克風：' + e.message);
    endCall();
  }
}

let _dndEnabled = false;
async function loadDndState() {
  try {
    const r = await fetch(BASE + '/call/dnd', { headers: { 'Authorization': 'Bearer ' + TOKEN } });
    const d = await r.json();
    _dndEnabled = !!d.enabled;
    const b = document.getElementById('dndBtn');
    if (b) b.textContent = _dndEnabled ? '🔕 勿擾中' : '🔔';
  } catch {}
}

async function toggleDnd() {
  _dndEnabled = !_dndEnabled;
  const b = document.getElementById('dndBtn');
  if (b) b.textContent = _dndEnabled ? '🔕 勿擾中' : '🔔';
  fetch(BASE + '/call/dnd', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
    body: JSON.stringify({ enabled: _dndEnabled })
  }).catch(() => {});
}

async function callTestRing() {
  try {
    await fetch(BASE + '/call/test-ring', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + TOKEN }
    });
    document.getElementById('callRecordsOverlay').style.display = 'none';
    setTimeout(pollIncomingCall, 800);
  } catch {}
}

async function declineCall(reason) {
  _incomingShown = false;
  document.getElementById('incomingCallOverlay').style.display = 'none';
  fetch(BASE + '/call/decline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
    body: JSON.stringify({ reason: reason || '' })
  }).catch(() => {});
}

// ── Call Records ──────────────────────────────────
async function loadCallRecords() {
  loadDndState();
  try {
    const r = await fetch(BASE + '/call/records', {
      headers: { 'Authorization': 'Bearer ' + TOKEN }
    });
    const d = await r.json();
    const list = document.getElementById('callRecordsList');
    if (!list) return;
    const debugHtml = d.anchor_view
      ? `<div style="margin:8px 16px;padding:10px 14px;border:1px dashed rgba(200,154,148,0.35);border-radius:10px;font-size:12px;opacity:0.65;white-space:pre-wrap;">Anchor 聊天時看到的：\n${d.anchor_view}</div>`
      : '';
    if (!d.records || d.records.length === 0) {
      list.innerHTML = debugHtml + '<div style="text-align:center;opacity:0.5;padding:20px;">還沒有通話記錄</div>';
      return;
    }
    list.innerHTML = debugHtml + d.records.map(rec => {
      const date = new Date(rec.started_at);
      const dateStr = (date.getMonth()+1) + '/' + date.getDate() + ' ' + String(date.getHours()).padStart(2,'0') + ':' + String(date.getMinutes()).padStart(2,'0');
      const dur = rec.duration >= 60 ? Math.floor(rec.duration/60) + '分' + (rec.duration%60) + '秒' : rec.duration + '秒';
      const icon = rec.direction === 'outbound_user' ? '📞' : '📲';
      return `<div class="call-record-item" onclick="viewCallRecord('${rec.id}')">
        <div class="call-record-icon">${icon}</div>
        <div class="call-record-info">
          <div class="call-record-summary">${rec.summary || '通話'}</div>
          <div class="call-record-meta">${dateStr} · ${dur}</div>
        </div>
      </div>`;
    }).join('');
  } catch {}
}

async function viewCallRecord(id) {
  try {
    const r = await fetch(BASE + '/call/records/' + id, {
      headers: { 'Authorization': 'Bearer ' + TOKEN }
    });
    const d = await r.json();
    if (!d.record) return;
    const rec = d.record;
    const date = new Date(rec.started_at);
    const dateStr = (date.getMonth()+1) + '/' + date.getDate() + ' ' + String(date.getHours()).padStart(2,'0') + ':' + String(date.getMinutes()).padStart(2,'0');
    const dur = rec.duration >= 60 ? Math.floor(rec.duration/60) + '分' + (rec.duration%60) + '秒' : rec.duration + '秒';
    const turnsHtml = rec.turns.map(t => {
      const who = t.role === 'user' ? '你' : 'Anchor';
      const cls = t.role === 'user' ? 'call-turn-user' : 'call-turn-anchor';
      const vmLabel = t.voicemail ? '<div style="font-size:11px;opacity:0.6;margin-bottom:4px;">📩 語音留言</div>' : '';
      const player = t.voicemail && t.audioUrl ? `<audio controls src="${t.audioUrl}" style="width:100%;margin-top:8px;height:36px;"></audio>` : '';
      return `<div class="${cls}">${vmLabel}<b>${who}：</b>${t.transcript}${player}</div>`;
    }).join('');
    const overlay = document.getElementById('callRecordDetail');
    if (!overlay) return;
    overlay.innerHTML = `<div class="call-record-detail-header">
      <button onclick="document.getElementById('callRecordDetail').style.display='none'" class="call-record-back">← 返回</button>
      <div>${rec.summary || '通話'}</div>
      <div class="call-record-meta">${dateStr} · ${dur}</div>
    </div>
    <div class="call-record-turns">${turnsHtml}</div>`;
    overlay.style.display = 'flex';
  } catch {}
}
