/* ============================================================
   scene.js —— 遗失月冕场景（旗舰版 M2 重制）
   静态部分烘焙到离屏画布：龟甲纹地面、甲骨刻辞、青铜柱、
   月晕、光斑、边框符文；中央祭坛与氛围粒子逐帧绘制。
   不再使用 1px 像素颗粒，全部高清矢量绘制。
   ============================================================ */
(function (G) {
  'use strict';

  /* 确定性伪随机，保证每次生成的庭院布局一致 */
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  G.rng = rng;

  /* ---------- 高清矢量辅助 ---------- */
  function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }

  /* 甲骨刻辞笔画集（简化版字形，用于地面刻辞与祭坛符文） */
  const MARKS = [
    /* 日 */ [['line', 0.3, 0.2, 0.7, 0.2], ['line', 0.3, 0.2, 0.3, 0.8], ['line', 0.7, 0.2, 0.7, 0.8], ['line', 0.3, 0.8, 0.7, 0.8], ['line', 0.3, 0.5, 0.7, 0.5]],
    /* 月 */ [['line', 0.62, 0.15, 0.38, 0.35], ['line', 0.38, 0.35, 0.38, 0.65], ['line', 0.38, 0.65, 0.62, 0.85], ['line', 0.5, 0.3, 0.62, 0.42]],
    /* 山 */ [['line', 0.2, 0.8, 0.35, 0.35], ['line', 0.35, 0.35, 0.5, 0.8], ['line', 0.5, 0.8, 0.65, 0.25], ['line', 0.65, 0.25, 0.8, 0.8], ['line', 0.15, 0.8, 0.85, 0.8]],
    /* 水 */ [['line', 0.5, 0.15, 0.42, 0.4], ['line', 0.42, 0.4, 0.55, 0.6], ['line', 0.55, 0.6, 0.45, 0.85], ['line', 0.25, 0.3, 0.3, 0.55], ['line', 0.75, 0.3, 0.7, 0.55]],
    /* 火 */ [['line', 0.5, 0.15, 0.42, 0.45], ['line', 0.5, 0.15, 0.58, 0.45], ['line', 0.42, 0.45, 0.3, 0.8], ['line', 0.58, 0.45, 0.7, 0.8], ['line', 0.5, 0.45, 0.5, 0.8]],
    /* 人 */ [['line', 0.5, 0.15, 0.3, 0.85], ['line', 0.5, 0.15, 0.7, 0.85]],
    /* 木 */ [['line', 0.5, 0.15, 0.5, 0.85], ['line', 0.2, 0.4, 0.8, 0.4], ['line', 0.5, 0.55, 0.28, 0.85], ['line', 0.5, 0.55, 0.72, 0.85]],
    /* 雨 */ [['line', 0.2, 0.25, 0.8, 0.25], ['line', 0.35, 0.25, 0.35, 0.5], ['line', 0.65, 0.25, 0.65, 0.5], ['line', 0.3, 0.6, 0.32, 0.75], ['line', 0.5, 0.6, 0.52, 0.75], ['line', 0.68, 0.6, 0.7, 0.75]],
    /* 牛 */ [['line', 0.5, 0.2, 0.5, 0.85], ['line', 0.2, 0.45, 0.8, 0.45], ['line', 0.3, 0.2, 0.2, 0.45], ['line', 0.7, 0.2, 0.8, 0.45]],
    /* 鱼 */ [['line', 0.5, 0.15, 0.5, 0.6], ['line', 0.3, 0.3, 0.7, 0.3], ['line', 0.35, 0.45, 0.65, 0.45], ['line', 0.3, 0.75, 0.5, 0.6], ['line', 0.7, 0.75, 0.5, 0.6], ['line', 0.5, 0.6, 0.5, 0.85]],
    /* 目 */ [['line', 0.32, 0.2, 0.68, 0.2], ['line', 0.32, 0.2, 0.32, 0.8], ['line', 0.68, 0.2, 0.68, 0.8], ['line', 0.32, 0.8, 0.68, 0.8], ['line', 0.32, 0.5, 0.68, 0.5]],
    /* 王 */ [['line', 0.25, 0.2, 0.75, 0.2], ['line', 0.3, 0.5, 0.7, 0.5], ['line', 0.25, 0.8, 0.75, 0.8], ['line', 0.5, 0.2, 0.5, 0.8]],
    /* 大 */ [['line', 0.2, 0.4, 0.8, 0.4], ['line', 0.5, 0.15, 0.5, 0.5], ['line', 0.5, 0.5, 0.28, 0.85], ['line', 0.5, 0.5, 0.72, 0.85]],
    /* 天 */ [['line', 0.2, 0.25, 0.8, 0.25], ['line', 0.5, 0.25, 0.5, 0.5], ['line', 0.5, 0.5, 0.3, 0.85], ['line', 0.5, 0.5, 0.7, 0.85]],
    /* 云 */ [['line', 0.25, 0.3, 0.75, 0.3], ['line', 0.35, 0.45, 0.65, 0.45], ['line', 0.5, 0.3, 0.5, 0.6], ['line', 0.3, 0.7, 0.7, 0.7]]
  ];

  /* 在 (x,y) 处画一个刻辞标记，size 为外接框边长 */
  function mark(g, x, y, size, idx, rot) {
    const m = MARKS[idx % MARKS.length];
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);
    g.lineWidth = Math.max(1.2, size * 0.055);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const s of m) {
      if (s[0] !== 'line') continue;
      g.beginPath();
      g.moveTo((s[1] - 0.5) * size, (s[2] - 0.5) * size);
      g.lineTo((s[3] - 0.5) * size, (s[4] - 0.5) * size);
      g.stroke();
    }
    g.restore();
  }
  G.mark = mark;

  /* ============================================================
     烘焙静态背景
     ============================================================ */
  function build(W, H, dim) {
    const c = G.mkc(W, H), g = c.getContext('2d');
    const R = rng(20261212);

    drawGround(g, W, H, R);        // 龟甲纹地面 + 裂纹 + 磨损
    drawInscriptions(g, W, H, R);  // 甲骨刻辞
    drawMoon(g, W, H);             // 月晕与月盘
    drawBorder(g, W, H, 18, R);    // 青铜边框 + 符文节点
    drawPillars(g, W, H, R);       // 四角青铜柱
    drawLight(g, W, H, R);         // 光斑与边缘投影
    scatter(g, W, H, R);           // 飘落碎屑（静态点缀）
    /* 压暗层烘焙进背景：避免每帧全屏 fillRect（光栅化热点） */
    if (dim) {
      g.fillStyle = 'rgba(11,8,16,' + dim + ')';
      g.fillRect(0, 0, W, H);
    }
    return c;
  }

  /* ---------- 龟甲纹地面：大块甲片 + 裂纹 + 磨损 ---------- */
  function drawGround(g, W, H, R) {
    const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    P(0, 0, W, H, '#141021');
    /* 甲片网格：64px 大块，颜色微差 */
    const T = 64;
    for (let y = 0; y < H; y += T) {
      for (let x = 0; x < W; x += T) {
        const t = R();
        const base = t < 0.34 ? '#191428' : (t < 0.72 ? '#161124' : '#1c162c');
        P(x, y, T, T, base);
        /* 甲缝：上/左高光，下/右阴影 */
        P(x, y, T, 1, '#2a2140');
        P(x, y, 1, T, '#2a2140');
        P(x, y + T - 1, T, 1, '#0d0a18');
        P(x + T - 1, y, 1, T, '#0d0a18');
        /* 甲片内凹弧（龟甲纹特征） */
        if (R() < 0.5) {
          g.strokeStyle = 'rgba(42,33,64,0.5)';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(x + T / 2, y + T / 2, T * 0.42, 0.3, Math.PI - 0.3);
          g.stroke();
        }
        /* 裂纹 */
        if (R() < 0.4) {
          let cx = x + 6 + Math.floor(R() * (T - 14)), cy = y + 6 + Math.floor(R() * (T - 14));
          const len = 5 + Math.floor(R() * 12);
          g.strokeStyle = 'rgba(10,7,20,0.8)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(cx, cy);
          for (let i = 0; i < len; i++) {
            cx += R() < 0.5 ? 1 : (R() < 0.5 ? 0 : -1);
            cy += R() < 0.5 ? 1 : (R() < 0.5 ? 0 : -1);
            g.lineTo(cx, cy);
          }
          g.stroke();
        }
        /* 磨损浅斑 */
        if (R() < 0.3) {
          P(x + Math.floor(R() * (T - 10)), y + Math.floor(R() * (T - 10)), 3 + Math.floor(R() * 7), 1, '#241c38');
        }
      }
    }
    /* 整体压暗四周，突出中央 */
    const grd = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 260);
    grd.addColorStop(0, 'rgba(52,34,70,0.26)');
    grd.addColorStop(1, 'rgba(8,5,16,0.62)');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
  }

  /* ---------- 甲骨刻辞：散落地面的刻辞标记 ---------- */
  function drawInscriptions(g, W, H, R) {
    const n = 34;
    for (let i = 0; i < n; i++) {
      const x = 40 + R() * (W - 80), y = 40 + R() * (H - 80);
      const size = 14 + R() * 22;
      const rot = (R() - 0.5) * 0.9;
      const idx = Math.floor(R() * MARKS.length);
      /* 暗刻痕 */
      g.strokeStyle = 'rgba(90,70,130,0.34)';
      mark(g, x, y, size, idx, rot);
      /* 少数带微光 */
      if (R() < 0.22) {
        g.save();
        g.globalAlpha = 0.5;
        g.strokeStyle = 'rgba(200,160,90,0.5)';
        mark(g, x, y, size, idx, rot);
        g.restore();
      }
    }
  }

  /* ---------- 月晕与月盘：中央上方的氛围 ---------- */
  function drawMoon(g, W, H) {
    const cx = W / 2, cy = H * 0.16, r = 46;
    /* 外晕 */
    const halo = g.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3.2);
    halo.addColorStop(0, 'rgba(255,236,190,0.16)');
    halo.addColorStop(0.5, 'rgba(255,220,160,0.06)');
    halo.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = halo;
    g.fillRect(cx - r * 3.2, cy - r * 3.2, r * 6.4, r * 6.4);
    /* 月盘 */
    const disc = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    disc.addColorStop(0, 'rgba(255,246,216,0.9)');
    disc.addColorStop(0.7, 'rgba(255,226,170,0.75)');
    disc.addColorStop(1, 'rgba(230,190,130,0.55)');
    g.fillStyle = disc;
    circle(g, cx, cy, r);
    g.fill();
    /* 月面阴影（桂影） */
    g.fillStyle = 'rgba(120,90,60,0.18)';
    circle(g, cx + r * 0.25, cy + r * 0.1, r * 0.32);
    g.fill();
    circle(g, cx - r * 0.3, cy + r * 0.35, r * 0.2);
    g.fill();
    /* 月环 */
    g.strokeStyle = 'rgba(255,236,190,0.4)';
    g.lineWidth = 1.5;
    circle(g, cx, cy, r + 6);
    g.stroke();
  }

  /* ---------- 青铜边框 + 符文节点 ---------- */
  function drawBorder(g, W, H, BD, R) {
    const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    /* 底土 */
    P(0, 0, W, BD, '#1a1428'); P(0, H - BD, W, BD, '#1a1428');
    P(0, 0, BD, H, '#1a1428'); P(W - BD, 0, BD, H, '#1a1428');
    /* 青铜线 */
    g.strokeStyle = 'rgba(200,160,90,0.5)';
    g.lineWidth = 2;
    g.strokeRect(BD - 2, BD - 2, W - BD * 2 + 4, H - BD * 2 + 4);
    g.strokeStyle = 'rgba(120,90,50,0.4)';
    g.lineWidth = 1;
    g.strokeRect(BD - 6, BD - 6, W - BD * 2 + 12, H - BD * 2 + 12);
    /* 四边符文节点 */
    const node = (x, y) => {
      g.fillStyle = 'rgba(200,160,90,0.7)';
      circle(g, x, y, 3);
      g.fill();
      g.fillStyle = 'rgba(255,236,190,0.5)';
      circle(g, x, y, 1.4);
      g.fill();
    };
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      node(BD + (W - BD * 2) * t, BD - 2);
      node(BD + (W - BD * 2) * t, H - BD + 2);
      node(BD - 2, BD + (H - BD * 2) * t);
      node(W - BD + 2, BD + (H - BD * 2) * t);
    }
    /* 角落装饰 */
    [[BD, BD], [W - BD, BD], [BD, H - BD], [W - BD, H - BD]].forEach(([x, y]) => {
      g.strokeStyle = 'rgba(200,160,90,0.6)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x - 10, y);
      g.lineTo(x, y - 10);
      g.lineTo(x + 10, y);
      g.lineTo(x, y + 10);
      g.closePath();
      g.stroke();
    });
  }

  /* ---------- 四角青铜柱 ---------- */
  function drawPillars(g, W, H, R) {
    const pos = [[24, 24], [W - 44, 24], [24, H - 44], [W - 44, H - 44]];
    for (const [x, y] of pos) {
      /* 柱身 */
      const grd = g.createLinearGradient(x, y, x + 20, y);
      grd.addColorStop(0, '#3a2f52');
      grd.addColorStop(0.5, '#4a3d68');
      grd.addColorStop(1, '#2a2140');
      g.fillStyle = grd;
      g.fillRect(x, y, 20, 26);
      /* 柱头柱脚 */
      g.fillStyle = '#5a4a78';
      g.fillRect(x - 2, y - 3, 24, 4);
      g.fillStyle = '#332a4a';
      g.fillRect(x - 2, y + 24, 24, 4);
      /* 柱身刻纹 */
      g.strokeStyle = 'rgba(200,160,90,0.45)';
      g.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(x + 3, y + 6 + i * 7);
        g.lineTo(x + 17, y + 6 + i * 7);
        g.stroke();
      }
      /* 柱顶符文微光 */
      g.fillStyle = 'rgba(255,236,190,0.6)';
      circle(g, x + 10, y - 1, 2);
      g.fill();
    }
  }

  /* ---------- 光斑与边缘投影 ---------- */
  function drawLight(g, W, H, R) {
    for (let i = 0; i < 9; i++) {
      const x = 60 + R() * (W - 120), y = 60 + R() * (H - 120);
      const r = 30 + R() * 46;
      const grd = g.createRadialGradient(x, y, 2, x, y, r);
      grd.addColorStop(0, 'rgba(255,224,160,0.12)');
      grd.addColorStop(1, 'rgba(255,224,160,0)');
      g.fillStyle = grd;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    /* 边框内侧投影 */
    const sh = g.createLinearGradient(0, 0, 0, 46);
    sh.addColorStop(0, 'rgba(0,0,0,0.5)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.fillRect(0, 18, W, 46);
    const sh2 = g.createLinearGradient(0, H, 0, H - 46);
    sh2.addColorStop(0, 'rgba(0,0,0,0.5)');
    sh2.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh2; g.fillRect(0, H - 64, W, 46);
    const sh3 = g.createLinearGradient(0, 0, 46, 0);
    sh3.addColorStop(0, 'rgba(0,0,0,0.45)');
    sh3.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh3; g.fillRect(18, 0, 46, H);
    const sh4 = g.createLinearGradient(W, 0, W - 46, 0);
    sh4.addColorStop(0, 'rgba(0,0,0,0.45)');
    sh4.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh4; g.fillRect(W - 64, 0, 46, H);
  }

  /* ---------- 静态碎屑点缀 ---------- */
  function scatter(g, W, H, R) {
    const cols = ['rgba(200,160,90,0.35)', 'rgba(160,120,200,0.3)', 'rgba(255,236,190,0.3)'];
    for (let i = 0; i < 60; i++) {
      const x = 24 + R() * (W - 48), y = 24 + R() * (H - 48);
      g.fillStyle = cols[Math.floor(R() * cols.length)];
      g.fillRect(x, y, 1.6, 1.6);
    }
  }

  /* ============================================================
     逐帧：中央祭坛（高清版）+ 氛围粒子
     ============================================================ */
  /* 祭坛静态部分（光晕+外环+内环）烘焙进背景，避免每帧重绘径向渐变 */
  function altarStatic(g, cx, cy, R0) {
    const R = R0 || 66;
    g.save();
    /* 底部光晕 */
    const glow = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.5);
    glow.addColorStop(0, 'rgba(255,224,160,0.14)');
    glow.addColorStop(1, 'rgba(255,224,160,0)');
    g.fillStyle = glow;
    circle(g, cx, cy, R * 1.5);
    g.fill();
    /* 外圈双环 */
    g.strokeStyle = 'rgba(255,209,102,0.85)';
    g.lineWidth = 1.6;
    circle(g, cx, cy, R);
    g.stroke();
    g.strokeStyle = 'rgba(255,209,102,0.4)';
    g.lineWidth = 1;
    circle(g, cx, cy, R - 6);
    g.stroke();
    /* 内圈 */
    g.strokeStyle = 'rgba(255,209,102,0.9)';
    g.lineWidth = 1.4;
    circle(g, cx, cy, 30);
    g.stroke();
    g.strokeStyle = 'rgba(255,209,102,0.35)';
    g.lineWidth = 1;
    circle(g, cx, cy, 26);
    g.stroke();
    g.restore();
  }

  /* 祭坛动态部分（旋转符文+八芒星+核心），每帧绘制但去掉 shadowBlur */
  function altar(g, cx, cy, t, R0) {
    const R = R0 || 66;
    g.save();
    /* 十二枚刻辞符文（旋转） */
    for (let i = 0; i < 12; i++) {
      const a = t * 0.16 + i * Math.PI / 6;
      const x = cx + Math.cos(a) * (R - 12), y = cy + Math.sin(a) * (R - 12);
      const hot = (i + Math.floor(t * 2)) % 12 < 3;
      g.save();
      g.globalAlpha = hot ? 0.95 : 0.55;
      g.strokeStyle = hot ? '#fff6c8' : '#c88b2a';
      mark(g, x, y, 13, i, a + Math.PI / 2);
      g.restore();
    }
    /* 八芒星（双层旋转） */
    const pulse = 0.55 + Math.sin(t * 1.6) * 0.12;
    g.save();
    g.globalAlpha = 0.16 + pulse * 0.14;
    g.strokeStyle = '#ffd166';
    g.lineWidth = 1.4;
    for (const off of [0, Math.PI / 4]) {
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = t * 0.22 + off + i * Math.PI / 2;
        const x = cx + Math.cos(a) * (R - 16), y = cy + Math.sin(a) * (R - 16);
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      g.stroke();
    }
    g.restore();
    /* 核心六边形 */
    g.save();
    g.globalAlpha = 0.28 + pulse * 0.16;
    g.strokeStyle = '#ffe9a8';
    g.lineWidth = 1.4;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -t * 0.3 + i * Math.PI / 3;
      const x = cx + Math.cos(a) * 20, y = cy + Math.sin(a) * 20;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.stroke();
    g.restore();
    /* 核心亮点（无 shadowBlur，用双层圆模拟光晕） */
    g.save();
    g.globalAlpha = 0.35 + Math.sin(t * 3) * 0.15;
    g.fillStyle = '#ffd166';
    circle(g, cx, cy, 8);
    g.fill();
    g.globalAlpha = 0.6 + Math.sin(t * 3) * 0.25;
    circle(g, cx, cy, 4);
    g.fill();
    g.restore();
    g.restore();
  }

  /* ---------- 氛围粒子：飘落碎屑（近景视差层） ---------- */
  const motes = [];
  (function initMotes() {
    const R = rng(777);
    for (let i = 0; i < 28; i++) { /* 46→28：减少每帧光栅化开销 */
      motes.push({
        x: R(), y: R(),
        vx: (R() - 0.5) * 14, vy: 8 + R() * 20,
        size: 1 + R() * 2.2,
        phase: R() * Math.PI * 2,
        alpha: 0.2 + R() * 0.4
      });
    }
  })();

  function drawMotes(g, W, H, t) {
    g.save();
    /* 去掉 lighter 合成（每帧触发全屏混合，光栅化热点），改用普通 alpha */
    for (const m of motes) {
      const x = ((m.x * W + m.vx * t) % W + W) % W;
      const y = ((m.y * H + m.vy * t) % H + H) % H;
      const a = m.alpha * (0.6 + 0.4 * Math.sin(t * 1.4 + m.phase));
      g.globalAlpha = a;
      g.fillStyle = 'rgba(255,230,180,0.8)';
      circle(g, x, y, m.size);
      g.fill();
    }
    g.restore();
  }

  G.scene = { build, altar, altarStatic, drawMotes, rng, mark, MARKS };

})(window.PX = window.PX || {});