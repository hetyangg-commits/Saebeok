/* ================================================================
   JS/playlist.js  ·  플레이어+가사 페이지 전용
   ================================================================
   담당:
   · URL ?track=N 으로 초기 트랙 결정
   · 사이드바 커버 이미지 주입
   · ldTrk(idx): 커버·제목·가사·아티스트 패널 일괄 갱신
   · renderLyrics(): JP/KR 쌍 DOM 생성 + 클릭 하이라이트
   · 재생·일시정지·이전·다음 제어
   · 진행바 클릭 탐색 / 볼륨 조절
   · 비주얼라이저 34개 막대 애니메이션
   ================================================================ */

var curIdx  = 0;
var isPlay  = false;
var prog    = 0;
var pTimer  = null;
var audio   = null;
window.addEventListener('DOMContentLoaded', function() {
  audio = document.getElementById('audioEl');
  if (audio) audio.volume = 0.7;
});


window.addEventListener('DOMContentLoaded', function () {

  /* ── 사이드바 커버 주입 ── */
  TRACKS.forEach(function (t, i) {
    var el = document.getElementById('sth' + i); if (el) el.src = t.cover;
  });

  /* ── 초기 트랙 ── */
  var params     = new URLSearchParams(window.location.search);
  var startTrack = parseInt(params.get('track') || '0');

  // ← 앨범으로 링크 (트랙→앨범 매핑)
  var albumMap = [0,0,0,1,2,2,3,4,4,4];
  var backEl   = document.getElementById('backToAlbum');
  if (backEl) backEl.href = 'album.html?album=' + (albumMap[startTrack] || 0);

  ldTrk(startTrack);

  /* ── 헤더 스크롤 ── */
  window.addEventListener('scroll', function () {
    var hdr = document.getElementById('plHeader');
    if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 10);
  });

  /* ── 비주얼라이저 34개 막대 ── */
  var vizEl = document.getElementById('viz'), bars = [];
  if (vizEl) {
    for (var i = 0; i < 34; i++) {
      var b = document.createElement('div');
      b.className    = 'vb' + (i > 9 && i < 25 ? ' a' : '');
      b.style.height = '3px';
      vizEl.appendChild(b);
      bars.push({ el:b, target:3, current:3 });
    }
    (function animViz() {
      bars.forEach(function (b, i) {
        if (isPlay) {
          /* 재생 중: 각 막대가 독립적으로 크게 랜덤 점프 */
          if (Math.random() < 0.25) {
            var d = Math.abs(i - 17) / 17;
            var maxH = 70 * (1 - d * 0.5) + 10;   /* 중앙 최대 80px, 가장자리 45px */
            b.target = 6 + Math.random() * maxH;
          }
        } else {
          b.target = 3;
        }
        /* easing 느리게 해서 막대가 쭉 올라갔다 천천히 내려오는 느낌 */
        b.current += (b.target - b.current) * 0.12;
        b.el.style.height = Math.round(b.current) + 'px';
      });
      requestAnimationFrame(animViz);
    })();
  }

  /* ── 진행바 클릭 ── */
  var pt = document.getElementById('progTrack');
  if (pt) pt.addEventListener('click', function (e) {
    var rect = e.currentTarget.getBoundingClientRect();
    prog = (e.clientX - rect.left) / rect.width * 100;
    document.getElementById('progFill').style.width = prog + '%';
    var seek = Math.round(prog / 100 * TRACKS[curIdx].total);
    document.getElementById('curT').textContent = s2t(seek);
    if (audio.duration) audio.currentTime = seek;
  });

  /* ── audio 이벤트 ── */
  audio.addEventListener('timeupdate', function () {
    if (!audio.duration) return;
    prog = audio.currentTime / audio.duration * 100;
    document.getElementById('progFill').style.width = prog + '%';
    document.getElementById('curT').textContent = s2t(Math.floor(audio.currentTime));
    document.getElementById('totT').textContent = s2t(Math.floor(audio.duration));
  });
  audio.addEventListener('ended', function () { nxtTrk(); });
});


/* ════════════════════════════════════════
   트랙 로드  — 플레이어 전체 갱신
════════════════════════════════════════ */
function ldTrk(idx) {
  curIdx = idx;
  var t  = TRACKS[idx]; if (!t) return;
  var g  = function (id) { return document.getElementById(id); };

  // 커버·제목·메타·시간
  if (g('coverImg'))   g('coverImg').src          = t.cover;
  if (g('songName'))   g('songName').textContent   = t.name;
  if (g('songMeta'))   g('songMeta').textContent   = t.meta;
  if (g('totT'))       g('totT').textContent       = s2t(t.total);
  if (g('curT'))       g('curT').textContent       = '0:00';
  prog = 0;
  if (g('progFill'))   g('progFill').style.width   = '0%';

  // 우측 아티스트 패널
  if (g('artistName'))     g('artistName').textContent    = t.artist;
  if (g('artistDesc'))     g('artistDesc').textContent    = t.artistDesc;
  if (g('statPlays'))      g('statPlays').textContent     = t.plays;
  if (g('statFollowers'))  g('statFollowers').textContent = t.followers;
  if (g('statAlbums'))     g('statAlbums').textContent    = t.albums;

  // 아티스트 카드 비주얼 (배경 배너 + 아바타 = 앨범 커버 이미지)
  if (g('artistBg'))     g('artistBg').style.backgroundImage  = 'url(' + t.cover + ')';
  if (g('artistAvatar')) g('artistAvatar').style.backgroundImage = 'url(' + t.cover + ')';

  // 오디오 소스 교체
  if (t.src) { audio.src = t.src; audio.load(); }

  // 가사 + 사이드바 활성
  renderLyrics(idx);
  document.querySelectorAll('.trk').forEach(function (el, j) { el.classList.toggle('on', j === idx); });
  document.title = t.name + ' — 새벽서랍';
}


/* ════════════════════════════════════════
   가사 렌더
   LYRICS_PAIRS[idx] 배열 → .lyr-pair DOM
   JP(위) + KR(아래) 쌍으로 생성
════════════════════════════════════════ */
function renderLyrics(idx) {
  var cont = document.getElementById('lyrCont'); if (!cont) return;
  cont.innerHTML = '';
  var pairs = (typeof LYRICS_PAIRS !== 'undefined' && LYRICS_PAIRS[idx]) ? LYRICS_PAIRS[idx] : [];

  pairs.forEach(function (pair, i) {
    var div = document.createElement('div');
    div.className = 'lyr-pair' + (i === 0 ? ' lp-active' : '');

    if (pair.jp) { var jp = document.createElement('div'); jp.className = 'lyr-jp'; jp.textContent = pair.jp; div.appendChild(jp); }
    if (pair.kr) { var kr = document.createElement('div'); kr.className = 'lyr-kr'; kr.textContent = pair.kr; div.appendChild(kr); }

    div.addEventListener('click', function () { clkPair(i); });
    cont.appendChild(div);
  });
}

/* 가사 줄 클릭 → 해당 줄 활성화 + 스크롤 */
function clkPair(i) {
  document.querySelectorAll('.lyr-pair').forEach(function (el, j) {
    el.classList.remove('lp-active','lp-past');
    if (j < i) el.classList.add('lp-past');
    if (j === i) { el.classList.add('lp-active'); el.scrollIntoView({ behavior:'smooth', block:'center' }); }
  });
}

/* 재생 진행도(0~100) 기반 자동 가사 하이라이트 */
function highlightLyr(p) {
  var pairs = document.querySelectorAll('.lyr-pair'); if (!pairs.length) return;
  var active = Math.min(Math.floor(p / 100 * pairs.length), pairs.length - 1);
  pairs.forEach(function (el, j) {
    el.classList.remove('lp-active','lp-past');
    if (j < active) el.classList.add('lp-past');
    if (j === active) el.classList.add('lp-active');
  });
}


/* ════════════════════════════════════════
   재생 제어
════════════════════════════════════════ */
function togPlay() {
  isPlay = !isPlay;
  var pi = document.getElementById('playIcon');
  if (pi) pi.innerHTML = isPlay
    ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
    : '<path d="M5 3l14 9-14 9V3z"/>';
  if (isPlay) { audio.play().catch(function(){}); startProg(); }
  else        { audio.pause(); stopProg(); }
}

function startProg() {
  if (pTimer) clearInterval(pTimer);
  var tot = TRACKS[curIdx].total;
  pTimer = setInterval(function () {
    if (!isPlay) return;
    prog = audio.duration
      ? audio.currentTime / audio.duration * 100
      : prog + 100 / (tot * 10);
    if (prog >= 100) { prog = 0; nxtTrk(); return; }
    var pf = document.getElementById('progFill'); if (pf) pf.style.width = prog + '%';
    var ct = document.getElementById('curT');     if (ct) ct.textContent = s2t(Math.round(prog/100*tot));
    highlightLyr(prog);
  }, 100);
}
function stopProg() { if (pTimer) clearInterval(pTimer); }

function nxtTrk() { ldTrk((curIdx + 1) % TRACKS.length); if (isPlay) { audio.play().catch(function(){}); startProg(); } }
function prvTrk() { ldTrk((curIdx - 1 + TRACKS.length) % TRACKS.length); if (isPlay) { audio.play().catch(function(){}); startProg(); } }

/* 사이드바 트랙 클릭 */
function selTrk(el, idx) { ldTrk(idx); if (!isPlay) togPlay(); else { audio.play().catch(function(){}); startProg(); } }

/* 볼륨 바 클릭 */
function chVol(e, el) {
  var rect = el.getBoundingClientRect();
  var pct  = Math.max(0, Math.min(100, Math.round((e.clientX - rect.left) / rect.width * 100)));
  var vf   = document.getElementById('vFill'); if (vf) vf.style.width = pct + '%';
  audio.volume = pct / 100;
}
