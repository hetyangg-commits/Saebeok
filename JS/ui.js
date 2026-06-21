/* ================================================================
   JS/ui.js  ·  3페이지 공통 UI 인터랙션
   ================================================================
   담당:
   · 별똥별 파티클 커서  (#cursor-dot + .star-particle)
   · 탑버튼 (#topBtn) 스크롤 감지
   · 햄버거 메뉴 토글 + closeNav()
   ================================================================
   로드: index.html / album.html / playlist.html 모두 JS/shared.js
         다음에 로드합니다.
   ================================================================ */

(function () {

  /* ── 커서 점 참조 ── */
  var dot   = document.getElementById('cursor-dot');
  var lastX = 0, lastY = 0;

  /* 파티클 색상 팔레트 */
  var COLORS = ['#ffffff', '#ffe84d', '#ffd700', '#fff5b4', '#e8f4ff', '#c4e0ff'];
  /* 별 문자 목록 */
  var STARS  = ['\u2726', '\u2727', '\xb7', '\u22c6', '*', '\u02d6'];

  /* ── 파티클 1개 생성 및 DOM 추가 ── */
  function spawn(x, y) {
    var p     = document.createElement('div');
    p.className = 'star-particle';
    var color = COLORS[Math.floor(Math.random() * COLORS.length)];
    var dur   = (0.4 + Math.random() * 0.8).toFixed(2);
    var vx    = (Math.random() - 0.5) * 40;
    var vy    = 10 + Math.random() * 35;  /* 아래로 떨어지는 중력감 */

    p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;'
      + '--vx:' + vx + 'px;--vy:' + vy + 'px;--dur:' + dur + 's;';

    if (Math.random() > 0.5) {
      /* 별 문자 파티클 */
      var sz = 8 + Math.random() * 14;
      p.style.cssText += 'width:auto;height:auto;background:none;border-radius:0;'
        + 'font-size:' + sz + 'px;color:' + color
        + ';text-shadow:0 0 6px ' + color + ',0 0 12px ' + color + ';';
      p.textContent = STARS[Math.floor(Math.random() * STARS.length)];
    } else {
      /* 원형 빛나는 파티클 */
      var sz = 1.5 + Math.random() * 3.5;
      p.style.cssText += 'width:' + sz + 'px;height:' + sz + 'px;background:' + color
        + ';box-shadow:0 0 ' + (sz * 2) + 'px ' + color
        + ',0 0 ' + (sz * 4) + 'px ' + color + ';';
    }

    document.body.appendChild(p);
    /* 애니메이션 종료 후 DOM에서 제거 */
    setTimeout(function () { p.remove(); }, dur * 1000 + 50);
  }

  /* ── 마우스 이동: 점 이동 + 이동 거리 비례로 파티클 생성 ── */
  document.addEventListener('mousemove', function (e) {
    if (dot) { dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px'; }
    var dx   = e.clientX - lastX;
    var dy   = e.clientY - lastY;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 3) {
      var count = Math.min(Math.floor(dist / 6) + 1, 5);
      for (var i = 0; i < count; i++) {
        var t = i / count;
        spawn(
          lastX + dx * t + (Math.random() - 0.5) * 4,
          lastY + dy * t + (Math.random() - 0.5) * 4
        );
      }
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });

  /* ── 인터랙티브 요소 위: 점 크게 ── */
  var HS = 'a,button,.song,.swiper-slide,.playlist-card,.genre-btn,'
    + '.ap-track,.ap-album-card,.rp-sim-item,.lyr-pair,.trk,'
    + '.song-play-btn,.mini-btn,[role="button"]';

  document.addEventListener('mouseover', function (e) {
    if (e.target.closest(HS)) document.body.classList.add('cursor-hover');
  });
  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget || !e.relatedTarget.closest(HS)) {
      document.body.classList.remove('cursor-hover');
    }
  });

  /* ── 클릭: 12개 파티클 폭발 ── */
  document.addEventListener('mousedown', function (e) {
    document.body.classList.add('cursor-click');
    for (var i = 0; i < 12; i++) spawn(e.clientX, e.clientY);
  });
  document.addEventListener('mouseup', function () {
    document.body.classList.remove('cursor-click');
  });

  /* ── 창 이탈/진입 시 커서 페이드 ── */
  document.addEventListener('mouseleave', function () { if (dot) dot.style.opacity = '0'; });
  document.addEventListener('mouseenter', function () { if (dot) dot.style.opacity = '1'; });

  /* ── 탑버튼: 400px 이상 스크롤 시 표시 ── */
  var tb = document.getElementById('topBtn');
  if (tb) {
    window.addEventListener('scroll', function () {
      tb.classList.toggle('visible', window.scrollY > 400);
    });
  }

  /* ── 햄버거 메뉴 토글 ── */
  var hb = document.getElementById('hamburgerBtn');
  if (hb) {
    hb.addEventListener('click', function () {
      var nav = document.getElementById('mobileNav');
      if (nav && nav.classList.contains('open')) {
        closeNav();
      } else if (nav) {
        nav.classList.add('open');
        document.getElementById('mobileOverlay').classList.add('show');
        hb.classList.add('active');
      }
    });
  }

})();

/* ── 사이드 메뉴 닫기 (onclick에서도 호출 가능하도록 전역 함수) ── */
function closeNav() {
  var nav     = document.getElementById('mobileNav');
  var overlay = document.getElementById('mobileOverlay');
  var hb      = document.getElementById('hamburgerBtn');
  if (nav)     nav.classList.remove('open');
  if (overlay) overlay.classList.remove('show');
  if (hb)      hb.classList.remove('active');
}
