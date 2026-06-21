/* ================================================================
   JS/index.js  ·  메인 페이지 전용
   ================================================================
   담당:
   · 이미지 주입 (히어로 / TOP10 썸네일 / 슬라이드 / 카드 배경)
   · 별 캔버스 초기화
   · TOP10 재생 버튼 토글 + 미니플레이어 연동
   · Swiper 앨범 캐러셀
   · 6~10위 더보기 토글
   · 부드러운 스크롤 (navScrollTo)
   ================================================================ */

/* 미니플레이어 전역 상태 */
var miniAudio = null;  // 미니플레이어 오디오
var miniSongIdx = -1;    // 현재 재생 곡 인덱스  (-1 = 없음)
var miniPlaying = false; // 재생 중 여부
var miniProg    = 0;     // 진행도 0~100
var miniTimer   = null;  // setInterval 핸들
var miniClosed  = false; // 사용자가 ✕ 눌렀는지


window.addEventListener('DOMContentLoaded', function () {

  /* ── 이미지 주입 ── */
  var hero = document.getElementById('hero');
  if (hero) hero.style.backgroundImage = 'url(' + IMG.HERO + ')';

  TRACKS.forEach(function (t, i) {          // TOP10 썸네일
    var el = document.getElementById('th' + i);
    if (el) el.src = t.cover;
  });

  [IMG.A1, IMG.A2, IMG.A3, IMG.A4, IMG.A5].forEach(function (c, i) {  // 슬라이드
    var el = document.getElementById('sl' + i);
    if (el) el.src = c;
  });

  ['T1','T2','T3','T4','T5','T6','T7','T8','T9'].forEach(function (k, i) {  // 카드 배경
    var el = document.getElementById('pcard' + i);
    if (el && TODAY[k]) el.style.backgroundImage = 'url(' + TODAY[k] + ')';
  });

  /* ── 오디오 초기화 ── */
  miniAudio = document.getElementById('miniAudioEl');

  /* ── 별 배경 ── */
  initStars('starCanvas');

  /* ── 헤더 스크롤 투명→반투명 ── */
  var hdr = document.getElementById('mainHeader');
  window.addEventListener('scroll', function () {
    if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 60);
  });

  /* ── 히어로 fade-up ── */
  document.querySelectorAll('.fade-up').forEach(function (el) { el.classList.add('visible'); });

  /* ── 장르 버튼 토글 ── */
  document.querySelectorAll('.genre-row .genre-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.genre-row .genre-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
    });
  });

  /* ── TOP10 클릭 처리 ──────────────────────────────────────────
     · 곡 행 클릭        → playlist.html?track=N 이동
     · ▶ 재생 버튼 클릭  → 재생/일시정지 토글 + 미니플레이어 활성
  ────────────────────────────────────────────────────────────── */
  document.querySelectorAll('.song').forEach(function (row) {
    row.addEventListener('click', function (e) {
      if (e.target.closest('.song-play-btn')) return;  // 재생 버튼은 아래서 처리
      window.location.href = 'playlist.html?track=' + parseInt(this.dataset.idx);
    });
  });

  document.querySelectorAll('.song-play-btn').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var row       = this.closest('.song');
      var idx       = parseInt(row.dataset.idx);
      var isPlaying = row.classList.contains('playing');

      // 전체 초기화
      document.querySelectorAll('.song').forEach(function (s) {
        s.classList.remove('playing');
        s.querySelector('.song-play-btn').innerHTML = svgPlay();
      });

      if (!isPlaying) {
        row.classList.add('playing');
        btn.innerHTML   = svgPause();
        miniClosed      = false;
        miniProg        = 0;
        updateMini(idx, true);
        startMiniProg();
      } else {
        miniPlaying = false;
        syncMiniIcon(false);
        stopMiniProg();
      }
    });
  });

  /* ── 6~10위 초기 숨김 ── */
  document.querySelectorAll('.song').forEach(function (s) {
    if (parseInt(s.dataset.idx) >= 5) s.style.display = 'none';
  });

  /* ── TOP10 섹션 이탈 시 미니플레이어 표시 ── */
  var top10 = document.getElementById('section-top10');
  if (top10) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var mini = document.getElementById('miniPlayer');
        if (!mini) return;
        var show = !entry.isIntersecting && miniSongIdx >= 0 && !miniClosed;
        mini.classList.toggle('show', show);
      });
    }, { threshold: 0.1 }).observe(top10);
  }

  /* ── 미니 진행바 클릭 ── */
  var mpt = document.getElementById('miniProgTrack');
  if (mpt) {
    mpt.addEventListener('click', function (e) {
      if (miniSongIdx < 0) return;
      var rect = e.currentTarget.getBoundingClientRect();
      miniProg = (e.clientX - rect.left) / rect.width * 100;
      document.getElementById('miniProgFill').style.width = miniProg + '%';
      document.getElementById('miniCurT').textContent = s2t(Math.round(miniProg / 100 * TRACKS[miniSongIdx].total));
    });
  }

  /* ── Swiper 앨범 캐러셀 ── */
  var swiper = new Swiper('.albumSwiper', {
    loop: false, slidesPerView: 'auto', centeredSlides: true,
    spaceBetween: 36, effect: 'coverflow',
    coverflowEffect: { rotate:0, stretch:0, depth:100, modifier:1, slideShadows:false },
    pagination: { el:'.swiper-pagination', clickable:true },
    grabCursor: true, speed: 480,
    breakpoints: {
      0:    { slidesPerView:1.3, spaceBetween:20 },
      640:  { slidesPerView:2.2, spaceBetween:28 },
      1024: { slidesPerView:3.5, spaceBetween:36 },
      1440: { slidesPerView:4.5, spaceBetween:36 },
    },
  });
  var bP = document.getElementById('btnPrev'), bN = document.getElementById('btnNext');
  if (bP) bP.addEventListener('click', function () { swiper.slidePrev(); });
  if (bN) bN.addEventListener('click', function () { swiper.slideNext(); });

  // 중앙 슬라이드 클릭 → album.html 이동
  document.querySelectorAll('.swiper-slide').forEach(function (slide, idx) {
    slide.addEventListener('click', function () {
      if (swiper.activeIndex === idx) window.location.href = 'album.html?album=' + (slide.dataset.album || 0);
      else swiper.slideTo(idx);
    });
  });
});


/* ── SVG 아이콘 ── */
function svgPlay()  { return '<svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24"><path d="M5 3l14 9-14 9V3z"/></svg>'; }
function svgPause() { return '<svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'; }


/* ── 더보기 토글 (6~10위) ── */
var moreOpen = false;
function toggleMore() {
  moreOpen = !moreOpen;
  document.querySelectorAll('.song').forEach(function (s) {
    if (parseInt(s.dataset.idx) >= 5) s.style.display = moreOpen ? 'grid' : 'none';
  });
  var btn = document.getElementById('moreBtn');
  if (btn) btn.textContent = moreOpen ? '▴ 접기' : '▾ 더보기 (6~10위)';
}


/* ── 부드러운 스크롤  (섹션 중앙 → 화면 중앙) ── */
function navScrollTo(id) {
  var el = document.getElementById(id);
  if (!el) return;
  var rect = el.getBoundingClientRect();
  window.scrollTo({ top: window.pageYOffset + rect.top + rect.height / 2 - innerHeight / 2, behavior: 'smooth' });
}


/* ════════════════════════════════════════
   미니플레이어
════════════════════════════════════════ */
function updateMini(idx, playing) {
  miniSongIdx = idx; miniPlaying = playing;
  var t = TRACKS[idx]; if (!t) return;
  if (miniAudio && t.src) { miniAudio.src = t.src; miniAudio.load(); }
  var g = function (id) { return document.getElementById(id); };
  if (g('miniThumb'))  g('miniThumb').src          = t.cover;
  if (g('miniTitle'))  g('miniTitle').textContent   = t.name;
  if (g('miniArtist')) g('miniArtist').textContent  = t.artist;
  if (g('miniTotT'))   g('miniTotT').textContent    = s2t(t.total);
  syncMiniIcon(playing);
}

function syncMiniIcon(playing) {
  var ic = document.getElementById('miniPlayIcon'); if (!ic) return;
  ic.innerHTML = playing
    ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
    : '<path d="M5 3l14 9-14 9V3z"/>';
}

function miniTogPlay() {
  if (miniSongIdx < 0) return;
  var songs = document.querySelectorAll('.song'), row = null;
  songs.forEach(function (s) { if (parseInt(s.dataset.idx) === miniSongIdx) row = s; });
  if (!row) return;
  var isPlaying = row.classList.contains('playing');
  songs.forEach(function (s) { s.classList.remove('playing'); s.querySelector('.song-play-btn').innerHTML = svgPlay(); });
  if (isPlaying) { miniPlaying = false; stopMiniProg(); }
  else { row.classList.add('playing'); row.querySelector('.song-play-btn').innerHTML = svgPause(); miniPlaying = true; startMiniProg(); }
  syncMiniIcon(miniPlaying);
}

function miniPrv() { if (miniSongIdx >= 0) _miniJump((miniSongIdx - 1 + TRACKS.length) % TRACKS.length); }
function miniNxt() { if (miniSongIdx >= 0) _miniJump((miniSongIdx + 1) % TRACKS.length); }

function _miniJump(idx) {
  document.querySelectorAll('.song').forEach(function (s) {
    s.classList.remove('playing'); s.querySelector('.song-play-btn').innerHTML = svgPlay();
    if (parseInt(s.dataset.idx) === idx) { s.classList.add('playing'); s.querySelector('.song-play-btn').innerHTML = svgPause(); }
  });
  miniProg = 0; updateMini(idx, true); startMiniProg();
}

function miniClose() { miniClosed = true; var mp = document.getElementById('miniPlayer'); if (mp) mp.classList.remove('show'); }

function startMiniProg() {
  if (miniTimer) clearInterval(miniTimer);
  if (miniAudio) miniAudio.play().catch(function(){});
  var tot = TRACKS[miniSongIdx] ? TRACKS[miniSongIdx].total : 240;
  miniTimer = setInterval(function () {
    if (!miniPlaying || miniSongIdx < 0) return;
    if (miniAudio && miniAudio.duration) {
      miniProg = miniAudio.currentTime / miniAudio.duration * 100;
    } else {
      miniProg += 100 / (tot * 10);
    }
    if (miniProg >= 100) { miniProg = 0; miniNxt(); return; }
    var f = document.getElementById('miniProgFill'); if (f) f.style.width = miniProg + '%';
    var c = document.getElementById('miniCurT');     if (c) c.textContent  = s2t(Math.round(miniProg / 100 * tot));
  }, 100);
}
function stopMiniProg() { if (miniTimer) clearInterval(miniTimer); if (miniAudio) miniAudio.pause(); }
