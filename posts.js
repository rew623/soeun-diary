// 육아 글 모음(예전 이름 육아 자료실) — 네이버 블로그·카페에서 월령별·주제별·우리 동네 육아 글을 모아 보여 줘요 (S.view='posts')
// 어느 화면에서나 오른쪽 위에 "📚 육아 글" 버튼이 떠 있고, 0.6초 길게 누른 채 끌면 옮길 수 있어요 (위치는 이 폰에 기억)
// 데이터: Actions(town.yml)가 하루 한 번 만드는 data/posts.json(글 모음 열 때만) + posts-meta.json(바뀐 날, 빨간 점). 글은 원래 사이트(네이버)에서 열려요
(function () {
const P = { data: null, at: 0, loading: false, meta: null, mAt: 0, mLoading: false, tab: 'month', topic: '', month: null, read: {}, seed: Math.random() * 1e9 | 0, more: false };
const READK = 'soeun-posts-read';
try { P.read = JSON.parse(localStorage.getItem(READK) || '{}') || {}; } catch (e) {}
const NAMES = { chuncheon: '춘천시', wonju: '원주시', gangneung: '강릉시', donghae: '동해시', taebaek: '태백시', sokcho: '속초시', samcheok: '삼척시', hongcheon: '홍천군', hoengseong: '횡성군', yeongwol: '영월군', pyeongchang: '평창군', jeongseon: '정선군', cheorwon: '철원군', hwacheon: '화천군', yanggu: '양구군', inje: '인제군', goseong: '고성군', yangyang: '양양군' };
const reg = () => { try { const r = localStorage.getItem('soeun-hosp-region'); return NAMES[r] ? r : 'wonju'; } catch (e) { return 'wonju'; } };
const myMonth = () => Math.min(24, monthsDays(S.profile.birth, today())[0]);

async function load(force) {
  if (P.loading || (!force && P.at && Date.now() - P.at < 60 * 60e3)) return;
  P.loading = true;
  P.data = await fetch('data/posts.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  P.at = Date.now(); P.loading = false;
  if (S.mode === 'ok') render();
}

// 빨간 점·우편함용: 글이 바뀐 날만 담긴 아주 작은 파일 (글 전체 posts.json은 글 모음을 열 때만 받아요)
async function loadMeta() {
  if (P.mLoading || (P.mAt && Date.now() - P.mAt < 60 * 60e3)) return;
  P.mLoading = true;
  P.meta = await fetch('data/posts-meta.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  P.mAt = Date.now(); P.mLoading = false; sync();
}
const updatedOf = () => (P.data && P.data.updated) || (P.meta && P.meta.updated) || '';
const seenOf = () => { try { return localStorage.getItem(SEENK) || ''; } catch (e) { return ''; } };

// ---------- 떠 있는 동그라미 ----------
const POSK = 'soeun-posts-pos', SEENK = 'soeun-posts-seen', BW = 48, BH = 48;   // 동그란 📚 단추 (글씨 붙은 92px 단추는 화면 글을 많이 가려서 줄였어요)
const bub = document.createElement('button');
bub.type = 'button'; bub.className = 'pbub'; bub.hidden = true; bub.setAttribute('aria-label', '육아 글 모음 열기 (길게 누른 채 끌면 옮기기)');
bub.innerHTML = '<span aria-hidden="true">📚</span><b>육아 글</b><i hidden></i>';
document.body.appendChild(bub);
let pos = null; try { pos = JSON.parse(localStorage.getItem(POSK) || 'null'); } catch (e) {}
const clampY = y => Math.max(56, Math.min(innerHeight - BH - 160, y));   // 아래 메뉴·+버튼은 피해요
let cur = { x: 0, y: 0 }, off = { x: BW / 2, y: BH / 2 }, last = null;
function place(x, y) { cur = { x, y }; bub.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`; }
function home() {
  const W = innerWidth, side = pos && pos.side === 'l' ? 'l' : 'r';
  const x = side === 'l' ? 10 : Math.min(W, 560 + (W - 560) / 2) - BW - 10;   // 화면이 넓어도 앱 폭 안에
  place(Math.max(10, x), clampY(pos ? pos.y * innerHeight : 56));   // 처음 자리: 제목 줄 오른쪽 (아래 소탭을 안 가리게)
}
addEventListener('resize', () => { if (!bub.hidden) home(); });
// 짧게 누르면 열기, 0.6초 길게 누른 채 끌어야만 옮겨져요 (손가락이 조금 흔들려도 열리게)
let pressT = 0, start = null, armed = false, dragged = false, far = false;
bub.addEventListener('pointerdown', e => {
  start = { x: e.clientX, y: e.clientY }; last = start;
  armed = dragged = far = false;
  try { bub.setPointerCapture(e.pointerId); } catch (x) {}
  clearTimeout(pressT);
  pressT = setTimeout(() => { if (far) return; armed = true; off = { x: last.x - cur.x, y: last.y - cur.y }; start = last; /* 손가락 잡은 자리 그대로 끌어요 (가운데로 순간 이동 X) */ bub.classList.add('drag'); try { navigator.vibrate && navigator.vibrate(15); } catch (x) {} }, 600);
});
bub.addEventListener('pointermove', e => {
  if (!start) return;
  last = { x: e.clientX, y: e.clientY };
  const d = Math.hypot(e.clientX - start.x, e.clientY - start.y);
  if (armed) { if (d > 6) dragged = true; if (dragged) place(e.clientX - off.x, e.clientY - off.y); return; }
  if (d > 24) { far = true; clearTimeout(pressT); }   // 길게 누르기 전 크게 움직이면 아무것도 안 해요
});
function openPosts() { S.view = 'posts'; P.month = null; render(); window.scrollTo(0, 0); load(); }
bub.addEventListener('pointerup', e => {
  clearTimeout(pressT);
  if (!start) return;
  if (dragged) {
    // 가까운 옆쪽으로 붙이고 기억해요
    pos = { side: e.clientX < innerWidth / 2 ? 'l' : 'r', y: clampY(e.clientY - off.y) / innerHeight };
    try { localStorage.setItem(POSK, JSON.stringify(pos)); } catch (x) {}
    home();
  } else if (!far) openPosts();   // 짧게 눌렀거나, 길게 눌렀어도 안 끌었으면 열어요
  bub.classList.remove('drag'); start = null; armed = dragged = false;
});
bub.addEventListener('pointercancel', () => { clearTimeout(pressT); if (dragged) home(); bub.classList.remove('drag'); start = null; armed = dragged = false; });
bub.addEventListener('click', e => { if (e.detail === 0) openPosts(); });   // 키보드(엔터)로 누를 때만
// 화면을 그릴 때마다: 보일지, 새 글 점(오늘 새로 모은 글을 아직 안 봤으면)
function sync() {
  // 아래 탭 화면에서만 떠 있어요 (놀이터·책 같은 안쪽 화면에선 단추·탭을 가려서 숨겨요)
  let off = false; try { off = JSON.parse(localStorage.getItem('soeun-posts-hide') || 'false'); } catch (e) {}   // 설정에서 숨김
  const show = S.mode === 'ok' && S.profile && S.profile.birth && !S.view && !off;
  if (!show) { bub.hidden = true; return; }
  if (bub.hidden) { bub.hidden = false; home(); }
  if (!P.mAt) loadMeta();
  const up = updatedOf();
  bub.querySelector('i').hidden = !(up && up !== seenOf());
}

// 앱을 열 때마다(seed)·'다른 글 보기'마다 순서를 섞어 8개씩: 안 읽은 글 먼저
const N = 8, hsh = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) | 0; return h >>> 0; };
function pick(L) {
  if (!L || L.length <= N) return L;
  const o = L.map(x => ({ x, r: (P.read[x.u] ? 2e9 : 0) + hsh(P.seed + x.u) % 1e9 })).sort((a, b) => a.r - b.r).map(o => o.x);
  return P.more ? o : o.slice(0, N);
}
const tools = L => L && L.length > N ? `<div class="pmore"><button class="ghost" data-post="shuffle">🔄 다른 글 보기</button><button class="ghost" data-post="all">${P.more ? '8개만 보기' : `모두 보기 (${L.length})`}</button></div>` : '';
function list(L0) {
  const L = pick(L0);
  if (!L || !L.length) return `<p class="vempty">${P.loading ? '불러오는 중…' : '글을 아직 못 받았어요. 처음 설정하면 하루 안에 생겨요.'}</p>`;
  return `<div class="plist">${L.map(x => `<a class="post ${P.read[x.u] ? 'read' : ''}" href="${esc(x.u)}" target="_blank" rel="noopener" data-post="read" data-u="${esc(x.u)}">
    <span class="pk ${x.k}">${x.k === 'b' ? '블로그' : '카페'}</span>
    <span class="ptx"><b>${esc(x.t)}</b>${x.d ? `<small>${esc(x.d)}</small>` : ''}<em>${esc(x.s || '')}${x.dt ? ' · ' + x.dt.slice(5).replace('-', '.') : ''}</em></span></a>`).join('')}</div>`;
}

function render_() {
  if (!P.at) load();
  { const up = updatedOf(); if (up) try { localStorage.setItem(SEENK, up); } catch (e) {} }
  const D = P.data || {}, m = P.month == null ? myMonth() : P.month, code = reg();
  const topics = D.topicNames || ['수면', '이유식', '발달', '아플 때', '육아템', '외출', '예방접종', '엄마·아빠'];
  const tp = P.topic || topics[0];
  const seg = `<div class="seg" style="margin-top:14px">${[['month', '월령별'], ['topic', '주제별'], ['town', '우리 동네']].map(([k, l]) => `<button class="${P.tab === k ? 'on' : ''}" data-post="tab" data-v="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (P.tab === 'month') {
    body = `<div class="pmon"><button data-post="mon" data-v="-1" aria-label="이전 월령" ${m <= 0 ? 'disabled' : ''}>◀</button><b>${m === 0 ? '신생아' : m + '개월 아기'}</b>${m === myMonth() ? '<em>지금</em>' : ''}<button data-post="mon" data-v="1" aria-label="다음 월령" ${m >= 24 ? 'disabled' : ''}>▶</button></div>${list(D.months && D.months[m])}${tools(D.months && D.months[m])}`;
  } else if (P.tab === 'topic') {
    body = `<div class="chips" style="margin:2px 0 12px">${topics.map(t => `<button class="chip ${t === tp ? 'on' : ''}" data-post="topic" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>${list(D.topics && D.topics[tp])}${tools(D.topics && D.topics[tp])}`;
  } else {
    body = `<p class="hint" style="margin:0 0 10px">${NAMES[code]} 근처 아기랑 가 볼 만한 곳 글이에요. 지역은 병원 수사·동네 탐문에서 바꿔요.</p>${list(D.regions && D.regions[code])}${tools(D.regions && D.regions[code])}`;
  }
  return `<header class="vhead"><span class="no">사건 파일 No.${fileNo()}</span><h1>육아 글 모음</h1><p>네이버 블로그·카페 글을 하루 한 번 모아요. 누르면 원래 글이 열려요.</p></header>
    ${seg}<section style="margin-top:12px">${body}</section>
    <p class="foot">광고·체험단으로 보이는 글은 빼고 보여 줘요. 글 내용은 쓴 사람의 경험이니, 건강 문제는 꼭 소아과와 상의해 주세요.</p>
    <button class="secondary" data-post="close" style="width:100%;margin-top:12px">돌아가기</button>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-post]'); if (!b) return;
  const v = b.dataset.v;
  switch (b.dataset.post) {
    case 'close': goBack(); break;
    case 'tab': P.tab = v; P.more = false; render(); break;
    case 'mon': P.month = Math.max(0, Math.min(24, (P.month == null ? myMonth() : P.month) + +v)); render(); break;
    case 'topic': P.topic = v; render(); break;
    case 'shuffle': P.seed = Math.random() * 1e9 | 0; P.more = false; render(); toast('다른 글로 바꿨어요'); break;
    case 'all': P.more = !P.more; render(); break;
    case 'read': P.read[b.dataset.u] = Date.now(); try { const k = Object.keys(P.read); if (k.length > 300) k.sort((a, c) => P.read[a] - P.read[c]).slice(0, k.length - 300).forEach(x => delete P.read[x]); localStorage.setItem(READK, JSON.stringify(P.read)); } catch (x) {} b.classList.add('read'); break;
  }
});

const css = document.createElement('style');
css.textContent = `
.pbub[hidden]{display:none}
.pbub{position:fixed;left:0;top:0;z-index:8;width:48px;height:48px;border-radius:50%;border:2px solid #fff;background:var(--butter);box-shadow:0 4px 0 #E0C590,0 8px 18px rgba(31,42,68,.25);display:flex;align-items:center;justify-content:center;gap:0;padding:0;touch-action:none;-webkit-tap-highlight-color:transparent;transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .2s;user-select:none}
.pbub span{font-size:23px;line-height:1}
.pbub b{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.pbub i{position:absolute;top:2px;right:2px;width:12px;height:12px;border-radius:50%;background:var(--red);border:2px solid #fff}
.pbub i[hidden]{display:none}
.pbub.drag{transition:none;box-shadow:0 10px 24px rgba(31,42,68,.35);scale:1.12}
.pbub:active:not(.drag){scale:.94}
@media (prefers-reduced-motion:reduce){.pbub{transition:none}}
.pmore{display:flex;gap:8px;justify-content:center;margin:10px 0 2px}.pmore .ghost{font-size:13px;min-height:38px}
.pmon{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:8px}
.pmon b{font-family:var(--display);font-weight:400;font-size:20px;color:var(--navy)}
.pmon em{font-style:normal;font-size:11px;background:var(--red);color:#fff;border-radius:99px;padding:1px 8px}
.pmon button{border:1.5px solid var(--line);background:#fff;border-radius:99px;width:40px;height:40px;color:var(--navy)}
.pmon button:disabled{opacity:.35}
.chip.on{background:var(--navy);color:#fff;border-color:var(--navy)}
.plist{display:flex;flex-direction:column}
.post{display:flex;gap:10px;align-items:flex-start;padding:11px 0;border-bottom:1px dashed var(--line);color:inherit;text-decoration:none}
.post:last-child{border-bottom:0}
.pk{flex-shrink:0;font-size:11px;border-radius:99px;padding:2px 8px;margin-top:2px;color:#fff;background:#2E7D5B}
.pk.c{background:#C25A7A}
.ptx{flex:1;display:flex;flex-direction:column;min-width:0}
.ptx b{font-size:15px;line-height:1.4;color:var(--navy);word-break:keep-all}
.ptx small{font-size:12.5px;color:var(--ink);opacity:.8;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ptx em{font-style:normal;font-size:11px;color:var(--muted);margin-top:2px}
.post.read b{color:var(--muted);font-weight:400}`;
document.head.appendChild(css);

window.POSTS = { resetPos: () => { pos = null; try { localStorage.removeItem(POSK); } catch (e) {} if (!bub.hidden) home(); }, render: render_, load, sync, fresh: () => { if (!P.mAt) loadMeta(); const up = updatedOf(); return !!(up && up !== seenOf()); } };
})();
