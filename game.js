(() => {
  "use strict";

  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });

  const W = 360;
  const H = 640;
  const TAU = Math.PI * 2;
  const HOME = { x: 59, y: 128 };
  const ROOT = { x: 46, y: 154 };
  const HEAD = 14.5;
  const NECK = 9;
  const STEP = 2.2;
  const TOP = 79;
  const BOTTOM = 618;

  const C = {
    sky: "#a6e5f5",
    ink: "#24465b",
    dark: "#173b50",
    yellow: "#ffdf3f",
    yellowLight: "#fff18a",
    yellowDark: "#ad681f",
    orange: "#ff9138",
    white: "#fffef4",
    red: "#ed5260",
    blue: "#298ec1",
    brickOutline: "#913d30",
    mortar: "#ffdab1"
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const mix = (a, b, f) => a + (b - a) * f;
  const rect = (x, y, w, h) => ({ x, y, w, h });
  const crate = (x, y, size = 40) => ({
    x, y, w: size, h: size, crate: true
  });
  const gear = (x, y, r, dx = 0, dy = 0, speed = 0, phase = 0) =>
    ({ x, y, r, dx, dy, speed, phase });

  /*
   * All coordinates are in the 360 × 640 design space.
   * Each level has a reference route below. The routes are checked against
   * solid geometry, the entire travel range of every saw, and neck limits.
   */
  const levels = [
    {
      name: "First splash",
      goal: { x: 76, y: 506 },
      blocks: [
        rect(0, 178, 140, 151),
        rect(0, 400, 140, 40),
        rect(0, 440, 29, 115),
        rect(0, 555, 140, 48),
        crate(232, 168, 42),
        crate(226, 332, 42)
      ],
      gears: [
        gear(177, 350, 25),
        gear(181, 511, 23)
      ]
    },
    {
      name: "The long way",
      goal: { x: 295, y: 558 },
      blocks: [
        rect(0, 178, 248, 43),
        rect(104, 301, 256, 42),
        rect(0, 427, 242, 43),
        crate(208, 138),
        crate(104, 261),
        crate(202, 387)
      ],
      gears: [
        gear(192, 280, 18),
        gear(117, 406, 18)
      ]
    },
    {
      name: "Floating freight",
      goal: { x: 51, y: 563 },
      blocks: [
        rect(0, 178, 205, 43),
        rect(268, 214, 92, 41),
        rect(84, 323, 199, 44),
        rect(0, 429, 160, 42),
        crate(165, 138),
        crate(84, 283),
        crate(243, 283),
        crate(210, 475)
      ],
      gears: [
        gear(178, 299, 19),
        gear(236, 445, 20),
        gear(128, 519, 18)
      ]
    },
    {
      name: "Tidal timing",
      goal: { x: 294, y: 558 },
      blocks: [
        rect(0, 178, 235, 42),
        rect(113, 303, 247, 42),
        rect(0, 433, 234, 43),
        crate(195, 138),
        crate(113, 263),
        crate(194, 393)
      ],
      gears: [
        gear(201, 282, 18, 23, 0, 1.65),
        gear(135, 411, 18, 30, 0, 1.45, 1.2),
        gear(137, 531, 20)
      ]
    },
    {
      name: "Just enough",
      goal: { x: 55, y: 567 },
      limit: 1340,
      blocks: [
        rect(0, 178, 197, 42),
        crate(197, 178, 42),
        rect(102, 285, 258, 40),
        rect(0, 394, 207, 41),
        crate(207, 394, 41),
        rect(113, 503, 247, 40)
      ],
      gears: [
        gear(300, 181, 18),
        gear(44, 303, 17),
        gear(307, 409, 18),
        gear(177, 568, 17)
      ]
    },
    {
      name: "Canal crossing",
      goal: { x: 298, y: 566 },
      limit: 1180,
      blocks: [
        rect(0, 178, 213, 42),
        rect(279, 201, 81, 43),
        rect(91, 306, 269, 40),
        rect(0, 430, 226, 43),
        crate(173, 138),
        crate(91, 266),
        crate(186, 390),
        crate(100, 498),
        crate(140, 498)
      ],
      gears: [
        gear(178, 284, 17, 20, 0, 1.6),
        gear(128, 409, 17, 23, 0, 1.8, 2),
        gear(318, 441, 20, 0, 35, 1.35),
        gear(214, 553, 18)
      ]
    },
    {
      name: "The lock gates",
      goal: { x: 56, y: 570 },
      limit: 1420,
      blocks: [
        rect(0, 178, 211, 39),
        crate(211, 178, 39),
        rect(105, 281, 255, 39),
        rect(0, 389, 207, 40),
        crate(207, 389, 40),
        rect(107, 497, 253, 40)
      ],
      gears: [
        gear(326, 189, 17, 8, 0, 1.8),
        gear(31, 297, 16),
        gear(325, 405, 17, 9, 0, 1.45, 1),
        gear(176, 565, 18, 25, 0, 1.7, 2),
        gear(146, 148, 15)
      ]
    },
    {
      name: "Golden harbor",
      goal: { x: 299, y: 571 },
      limit: 1610,
      blocks: [
        rect(0, 178, 201, 39),
        crate(201, 178, 39),
        rect(102, 280, 258, 39),
        rect(0, 385, 203, 39),
        crate(203, 385, 39),
        rect(105, 491, 255, 39),
        crate(158, 547)
      ],
      gears: [
        gear(318, 195, 18, 9, 0, 1.5),
        gear(165, 147, 15),
        gear(29, 302, 16, 6, 0, 1.7, 0.9),
        gear(317, 402, 17, 8, 0, 1.5),
        gear(29, 509, 16, 6, 0, 1.6, 1.4),
        gear(233, 555, 15, 12, 0, 1.85)
      ]
    }
  ];

  const route = (...points) => points.map(([x, y]) => ({ x, y }));

  const solutions = [
    route(
      [59, 128],
      [172, 124],
      [293, 124],
      [312, 147],
      [312, 247],
      [312, 321],
      [312, 413],
      [295, 462],
      [238, 467],
      [181, 467],
      [136, 467],
      [112, 475],
      [93, 495],
      [76, 506]
    ),
    route(
      [59, 128],
      [168, 112],
      [273, 112],
      [290, 143],
      [290, 224],
      [275, 241],
      [153, 241],
      [83, 241],
      [68, 258],
      [68, 351],
      [83, 366],
      [181, 366],
      [263, 366],
      [280, 382],
      [280, 491],
      [295, 558]
    ),
    route(
      [59, 128],
      [145, 113],
      [221, 113],
      [236, 139],
      [236, 231],
      [222, 251],
      [142, 251],
      [68, 251],
      [48, 272],
      [48, 378],
      [65, 397],
      [172, 397],
      [289, 397],
      [311, 414],
      [311, 541],
      [291, 563],
      [51, 563]
    ),
    route(
      [59, 128],
      [160, 111],
      [264, 111],
      [281, 136],
      [281, 225],
      [265, 241],
      [161, 241],
      [84, 241],
      [67, 259],
      [67, 351],
      [85, 368],
      [172, 368],
      [259, 368],
      [279, 388],
      [279, 507],
      [294, 558]
    ),
    route(
      [59, 128],
      [227, 128],
      [259, 143],
      [260, 221],
      [250, 252],
      [111, 252],
      [83, 265],
      [83, 326],
      [96, 358],
      [246, 358],
      [265, 376],
      [266, 438],
      [252, 469],
      [112, 469],
      [79, 483],
      [61, 531],
      [55, 567]
    ),
    route(
      [59, 128],
      [144, 111],
      [225, 111],
      [246, 142],
      [246, 224],
      [232, 243],
      [141, 243],
      [72, 243],
      [52, 267],
      [52, 349],
      [69, 368],
      [172, 368],
      [243, 368],
      [263, 389],
      [263, 488],
      [276, 536],
      [298, 566]
    ),
    route(
      [59, 128],
      [98, 111],
      [193, 111],
      [251, 125],
      [274, 151],
      [274, 216],
      [259, 249],
      [111, 249],
      [78, 266],
      [77, 326],
      [96, 354],
      [243, 354],
      [270, 373],
      [270, 430],
      [254, 463],
      [111, 463],
      [77, 481],
      [68, 536],
      [56, 570]
    ),
    route(
      [59, 128],
      [104, 110],
      [205, 110],
      [250, 128],
      [266, 155],
      [266, 219],
      [250, 248],
      [105, 248],
      [75, 268],
      [75, 327],
      [94, 352],
      [238, 352],
      [266, 374],
      [266, 432],
      [249, 457],
      [105, 457],
      [75, 477],
      [75, 543],
      [91, 582],
      [135, 602],
      [217, 602],
      [269, 598],
      [299, 571]
    )
  ];

  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let pixelRatio = 1;
  let cssWidth = W;
  let cssHeight = H;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    cssWidth = Math.max(1, bounds.width);
    cssHeight = Math.max(1, bounds.height);
    pixelRatio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssWidth * pixelRatio);
    canvas.height = Math.round(cssHeight * pixelRatio);
    scale = Math.min(cssWidth / W, cssHeight / H);
    offsetX = (cssWidth - W * scale) / 2;
    offsetY = (cssHeight - H * scale) / 2;
  }

  window.addEventListener("resize", resize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", resize);
  }
  resize();

  function toScreen(x, y) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.left + offsetX + x * scale,
      y: bounds.top + offsetY + y * scale
    };
  }

  function readSave(key, fallback) {
    try {
      return localStorage.getItem("duckling-dash-" + key) ?? fallback;
    } catch (_) {
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem("duckling-dash-" + key, String(value));
    } catch (_) {
      // Storage is optional.
    }
  }

  let unlocked = clamp(
    parseInt(readSave("unlocked", "1"), 10) || 1, 1, levels.length
  );
  let soundOn = readSave("sound", "1") !== "0";
  let audio = null;

  function wakeAudio() {
    if (!soundOn) return;
    try {
      if (!audio) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (Audio) audio = new Audio();
      }
      if (audio && audio.state === "suspended") {
        audio.resume().catch(() => {});
      }
    } catch (_) {
      audio = null;
    }
  }

  function tone(from, to, duration, volume = 0.055, type = "sine", delay = 0) {
    if (!audio || !soundOn) return;
    try {
      const t = audio.currentTime + delay;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, from), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch (_) {}
  }

  function sfx(kind) {
    switch (kind) {
      case "button":
        tone(410, 670, 0.11);
        break;
      case "grab":
        tone(490, 930, 0.14);
        break;
      case "stretch":
        tone(510 + Math.random() * 100, 730, 0.075, 0.018);
        break;
      case "return":
        tone(470, 190, 0.21, 0.03);
        break;
      case "hit":
        tone(180, 42, 0.28, 0.095, "sawtooth");
        tone(390, 75, 0.35, 0.055, "triangle");
        break;
      case "sad":
        tone(400, 260, 0.22, 0.05, "triangle");
        tone(280, 150, 0.34, 0.05, "triangle", 0.17);
        break;
      case "chomp":
        tone(270, 80, 0.09, 0.09, "triangle");
        tone(520, 920, 0.13, 0.055, "sine", 0.07);
        break;
      case "win":
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
          tone(f, f * 1.015, 0.23, 0.045, "triangle", i * 0.085);
        });
        break;
      case "limit":
        tone(260, 190, 0.12, 0.035, "triangle");
        break;
    }
  }

  let screen = "title";
  let levelIndex = unlocked - 1;
  let level = levels[levelIndex];
  let state = "idle";
  let path = [];
  let length = 0;
  let pointerId = null;
  let dragOffset = { x: 0, y: 0 };
  let angle = 0;
  let timer = 0;
  let time = 0;
  let levelTime = 0;
  let lastStretch = -1;
  let lastLimit = -1;
  let rewindSpeed = 0;
  let outcome = "";
  let fishGone = false;
  let gears = [];
  let particles = [];
  let buttons = [];
  let pressed = "";
  let pressPointer = null;
  let shaking = 0;
  let limitFlash = 0;
  let attempts = 0;
  let titleSelection = unlocked - 1;
  let titlePointer = null;
  let lastFrame = performance.now();

  const head = () => path[path.length - 1];

  function resetPath() {
    path = [{ x: HOME.x, y: HOME.y, d: 0 }];
    length = 0;
    angle = 0;
  }

  function releasePointer() {
    if (pointerId !== null) {
      const id = pointerId;
      pointerId = null;
      try {
        if (canvas.hasPointerCapture(id)) {
          canvas.releasePointerCapture(id);
        }
      } catch (_) {}
    }
  }

  function startLevel(index) {
    releasePointer();
    levelIndex = clamp(index, 0, unlocked - 1);
    level = levels[levelIndex];
    titleSelection = levelIndex;
    screen = "game";
    state = "idle";
    outcome = "";
    levelTime = 0;
    timer = 0;
    attempts = 0;
    shaking = 0;
    limitFlash = 0;
    fishGone = false;
    particles = [];
    buttons = [];
    resetPath();
    gears = level.gears.map(g => ({
      ...g, cx: g.x, cy: g.y, oldX: g.x, oldY: g.y
    }));
    updateGears();
    for (const g of gears) {
      g.oldX = g.cx;
      g.oldY = g.cy;
    }
  }

  function showTitle() {
    releasePointer();
    screen = "title";
    state = "idle";
    titleSelection = unlocked - 1;
    particles = [];
    pressed = "";
    outcome = "";
    buttons = [];
  }

  resetPath();

  function updateGears() {
    for (const g of gears) {
      g.oldX = g.cx;
      g.oldY = g.cy;
      const wave = Math.sin(levelTime * g.speed + g.phase);
      g.cx = g.x + g.dx * wave;
      g.cy = g.y + g.dy * wave;
    }
  }

  function pointSegmentSq(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0
      ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1)
      : 0;
    const x = px - (ax + t * dx);
    const y = py - (ay + t * dy);
    return x * x + y * y;
  }

  function cross(ax, ay, bx, by, cx, cy) {
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  }

  function segmentSegmentSq(ax, ay, bx, by, cx, cy, dx, dy) {
    const c1 = cross(ax, ay, bx, by, cx, cy);
    const c2 = cross(ax, ay, bx, by, dx, dy);
    const c3 = cross(cx, cy, dx, dy, ax, ay);
    const c4 = cross(cx, cy, dx, dy, bx, by);
    if (c1 * c2 < 0 && c3 * c4 < 0) return 0;
    return Math.min(
      pointSegmentSq(ax, ay, cx, cy, dx, dy),
      pointSegmentSq(bx, by, cx, cy, dx, dy),
      pointSegmentSq(cx, cy, ax, ay, bx, by),
      pointSegmentSq(dx, dy, ax, ay, bx, by)
    );
  }

  function pointRectSq(x, y, b) {
    const dx = x - clamp(x, b.x, b.x + b.w);
    const dy = y - clamp(y, b.y, b.y + b.h);
    return dx * dx + dy * dy;
  }

  function segmentRectSq(a, b, block) {
    const left = block.x;
    const top = block.y;
    const right = left + block.w;
    const bottom = top + block.h;
    return Math.min(
      pointRectSq(a.x, a.y, block),
      pointRectSq(b.x, b.y, block),
      segmentSegmentSq(a.x, a.y, b.x, b.y, left, top, right, top),
      segmentSegmentSq(a.x, a.y, b.x, b.y, right, top, right, bottom),
      segmentSegmentSq(a.x, a.y, b.x, b.y, right, bottom, left, bottom),
      segmentSegmentSq(a.x, a.y, b.x, b.y, left, bottom, left, top)
    );
  }

  function withinBounds(x, y) {
    return x >= HEAD + 2 && x <= W - HEAD - 2 &&
      y >= TOP + HEAD && y <= BOTTOM - HEAD;
  }

  function freePoint(x, y) {
    if (!withinBounds(x, y)) return false;
    for (const b of level.blocks) {
      if (pointRectSq(x, y, b) < HEAD * HEAD) return false;
    }
    return true;
  }

  /*
   * Exact reference-route validation. A moving saw is treated as its entire
   * swept capsule, so a passing result does not depend on drag speed, frame
   * rate, or the starting phase of a moving hazard.
   */
  function verifySolution(index) {
    const data = levels[index];
    const points = solutions[index];
    const errors = [];
    let totalLength = 0;
    let wallClearance = Infinity;
    let sawClearance = Infinity;

    if (!data || !points || points.length < 2) {
      return {
        level: index + 1,
        valid: false,
        errors: ["Missing level or route."]
      };
    }

    if (dist(points[0], HOME) > 0.001) {
      errors.push("Route must start at the duck's head.");
    }

    if (dist(points[points.length - 1], data.goal) > 25) {
      errors.push("Route does not reach the fish.");
    }

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) ||
          !withinBounds(p.x, p.y)) {
        errors.push(`Point ${i} is outside the playable area.`);
      }
    }

    for (let i = 0; i < points.length; i++) {
      const a = i === 0 ? ROOT : points[i - 1];
      const b = points[i];
      const radius = i === 0 ? NECK : HEAD;

      if (i > 0) totalLength += dist(a, b);

      for (let j = 0; j < data.blocks.length; j++) {
        const clearance =
          Math.sqrt(segmentRectSq(a, b, data.blocks[j])) - radius;
        wallClearance = Math.min(wallClearance, clearance);
        if (clearance < -0.00001) {
          errors.push(`Segment ${i} intersects block ${j}.`);
        }
      }

      for (let j = 0; j < data.gears.length; j++) {
        const g = data.gears[j];
        const clearance = Math.sqrt(segmentSegmentSq(
          a.x, a.y, b.x, b.y,
          g.x - g.dx, g.y - g.dy,
          g.x + g.dx, g.y + g.dy
        )) - g.r - radius;
        sawClearance = Math.min(sawClearance, clearance);
        if (clearance <= 0) {
          errors.push(`Segment ${i} touches saw ${j}'s swept range.`);
        }
      }
    }

    if (data.limit && totalLength > data.limit + 0.00001) {
      errors.push("Route exceeds the neck length limit.");
    }

    return {
      level: index + 1,
      valid: errors.length === 0,
      length: Number(totalLength.toFixed(2)),
      limit: data.limit ?? null,
      remaining: data.limit
        ? Number((data.limit - totalLength).toFixed(2))
        : null,
      minimumWallClearance: Number(wallClearance.toFixed(2)),
      minimumSawClearance: Number(sawClearance.toFixed(2)),
      errors
    };
  }

  function verifySolutions() {
    return levels.map((_, i) => verifySolution(i));
  }

  /*
   * Testing interface: points use logical coordinates and toScreen returns
   * client coordinates suitable for PointerEvents and browser automation.
   */
  const verification = verifySolutions();

  window.__duck = {
    levels,
    solutions,
    toScreen,
    verification,
    verifySolutions,
    get state() {
      return {
        screen,
        state,
        levelIndex,
        unlocked,
        outcome,
        length,
        head: { x: head().x, y: head().y },
        soundOn
      };
    }
  };

  for (const result of verification) {
    if (!result.valid) {
      console.error(`Level ${result.level} route validation failed:`,
        result.errors);
    }
  }

  function hitsGearSegment(a, b, radius) {
    for (const g of gears) {
      const r = g.r + radius;
      if (pointSegmentSq(g.cx, g.cy, a.x, a.y, b.x, b.y) <= r * r) {
        return true;
      }
    }
    return false;
  }

  function movingGearCollision() {
    const h = head();
    for (const g of gears) {
      const hr = g.r + HEAD;
      if (pointSegmentSq(
        h.x, h.y, g.oldX, g.oldY, g.cx, g.cy
      ) <= hr * hr) return true;

      const r = g.r + NECK;
      const minX = Math.min(g.oldX, g.cx) - r;
      const maxX = Math.max(g.oldX, g.cx) + r;
      const minY = Math.min(g.oldY, g.cy) - r;
      const maxY = Math.max(g.oldY, g.cy) + r;

      for (let i = 0; i < path.length; i++) {
        const a = i === 0 ? ROOT : path[i - 1];
        const b = path[i];
        if ((a.x < minX && b.x < minX) ||
            (a.x > maxX && b.x > maxX) ||
            (a.y < minY && b.y < minY) ||
            (a.y > maxY && b.y > maxY)) continue;

        if (segmentSegmentSq(
          a.x, a.y, b.x, b.y,
          g.oldX, g.oldY, g.cx, g.cy
        ) <= r * r) return true;
      }
    }
    return false;
  }

  function beginRewind(result) {
    releasePointer();
    outcome = result;
    state = "rewind";
    timer = 0;
    rewindSpeed = Math.max(380, length / (result ? 0.52 : 0.55));
    if (!result) sfx("return");
  }

  function lose() {
    if (state !== "drag") return;
    releasePointer();
    state = "hit";
    outcome = "lose";
    timer = 0;
    shaking = 0.24;
    sfx("hit");
    burst(head().x, head().y, "spark", 12);
  }

  function win() {
    if (state !== "drag") return;
    releasePointer();
    state = "chomp";
    timer = 0;
    outcome = "win";
    fishGone = true;
    sfx("chomp");
    burst(level.goal.x, level.goal.y, "heart", 9);
    burst(level.goal.x, level.goal.y, "star", 12);
    unlocked = Math.max(unlocked, Math.min(levels.length, levelIndex + 2));
    save("unlocked", unlocked);
  }

  function appendPoint(x, y) {
    const a = head();
    const d = Math.hypot(x - a.x, y - a.y);
    if (d < 0.001) return;
    angle = Math.atan2(y - a.y, x - a.x);
    length += d;
    path.push({ x, y, d: length });
  }

  function extendTo(x, y) {
    if (state !== "drag") return;
    const start = head();
    const dx = x - start.x;
    const dy = y - start.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.15) return;

    const steps = Math.ceil(distance / STEP);
    const sx = dx / steps;
    const sy = dy / steps;

    for (let i = 1; i <= steps; i++) {
      if (state !== "drag") break;
      const prev = head();
      let nx = start.x + sx * i;
      let ny = start.y + sy * i;
      const remaining = level.limit ? level.limit - length : Infinity;
      let d = Math.hypot(nx - prev.x, ny - prev.y);

      if (remaining <= 0.015) {
        limitFlash = 0.35;
        if (time - lastLimit > 0.7) {
          sfx("limit");
          lastLimit = time;
        }
        break;
      }

      if (d > remaining) {
        const f = remaining / d;
        nx = mix(prev.x, nx, f);
        ny = mix(prev.y, ny, f);
        d = remaining;
      }

      if (!freePoint(nx, ny)) {
        let lo = 0;
        let hi = 1;
        for (let j = 0; j < 9; j++) {
          const f = (lo + hi) / 2;
          if (freePoint(mix(prev.x, nx, f), mix(prev.y, ny, f))) lo = f;
          else hi = f;
        }
        const edge = {
          x: mix(prev.x, nx, lo),
          y: mix(prev.y, ny, lo)
        };
        if (hitsGearSegment(prev, edge, HEAD)) {
          appendPoint(edge.x, edge.y);
          lose();
          return;
        }
        appendPoint(edge.x, edge.y);
        if (dist(edge, level.goal) <= 25) win();
        break;
      }

      const next = { x: nx, y: ny };
      if (hitsGearSegment(prev, next, HEAD)) {
        appendPoint(nx, ny);
        lose();
        return;
      }

      appendPoint(nx, ny);

      if (pointSegmentSq(
        level.goal.x, level.goal.y, prev.x, prev.y, nx, ny
      ) <= 25 * 25) {
        win();
        return;
      }

      if (d >= remaining - 0.001) {
        limitFlash = 0.35;
        break;
      }
    }

    if (state === "drag" && time - lastStretch > 0.16 && length > 10) {
      sfx("stretch");
      lastStretch = time;
    }
  }

  function rewind(dt) {
    const target = Math.max(0, length - rewindSpeed * dt);

    while (path.length > 1 && path[path.length - 2].d >= target) {
      path.pop();
    }

    if (path.length > 1) {
      const b = head();
      const a = path[path.length - 2];
      const t = clamp((target - a.d) / Math.max(0.0001, b.d - a.d), 0, 1);
      b.x = mix(a.x, b.x, t);
      b.y = mix(a.y, b.y, t);
      b.d = target;
      angle = Math.atan2(a.y - b.y, a.x - b.x);
    }
    length = target;

    if (target <= 0.01) {
      resetPath();
      timer = 0;
      if (outcome) {
        state = "result";
        if (outcome === "win") {
          sfx("win");
          burst(180, 230, "confetti", 40);
        } else {
          sfx("sad");
        }
      } else {
        state = "idle";
      }
    }
  }

  function burst(x, y, kind, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const speed = 35 + Math.random() * 105;
      const life = kind === "confetti"
        ? 1.4 + Math.random()
        : 0.45 + Math.random() * 0.65;
      particles.push({
        x, y, kind,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - (kind === "confetti" ? 120 : 55),
        life, max: life,
        size: 3 + Math.random() * 5,
        spin: Math.random() * TAU,
        color: ["#ffdf3f", "#ff7285", "#64dcad", "#ffffff", "#f4a254"][
          Math.floor(Math.random() * 5)
        ]
      });
    }
  }

  function update(dt) {
    time += dt;
    timer += dt;
    shaking = Math.max(0, shaking - dt);
    limitFlash = Math.max(0, limitFlash - dt);

    if (screen === "game") {
      if (state !== "result") {
        levelTime += dt;
        updateGears();
      }
      if (state === "drag" && movingGearCollision()) lose();

      if (state === "hit" && timer >= 0.24) beginRewind("lose");
      else if (state === "chomp" && timer >= 0.29) beginRewind("win");
      else if (state === "rewind") rewind(dt);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === "heart" ? 32 : 160) * dt;
      p.spin += dt * 4;
    }
  }

  // Canvas drawing primitives.
  function roundPath(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function paint(fill, stroke, lineWidth = 2) {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function box(x, y, w, h, r, fill, stroke, lineWidth) {
    roundPath(x, y, w, h, r);
    paint(fill, stroke, lineWidth);
  }

  function ellipse(x, y, rx, ry, fill, stroke, lineWidth = 2, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
    paint(fill, stroke, lineWidth);
  }

  function circle(x, y, r, fill, stroke, lineWidth) {
    ellipse(x, y, r, r, fill, stroke, lineWidth);
  }

  function line(points, color, width = 2) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) {
      ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function polygon(points, fill, stroke, width = 2) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) {
      ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.closePath();
    paint(fill, stroke, width);
  }

  function arc(x, y, r, a, b, color, width = 2) {
    ctx.beginPath();
    ctx.arc(x, y, r, a, b);
    paint(null, color, width);
  }

  function text(value, x, y, size, fill = C.ink, weight = 900,
                align = "center", stroke = null, sw = 3) {
    ctx.font = `${weight} ${size}px "Trebuchet MS", "Arial Rounded MT Bold", Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = sw;
      ctx.strokeText(value, x, y);
    }
    ctx.fillStyle = fill;
    ctx.fillText(value, x, y);
  }

  function star(x, y, radius, color, rotation = 0, points = 5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rotation - Math.PI / 2 + i * Math.PI / points;
      const r = i % 2 ? radius * 0.47 : radius;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    paint(color);
  }

  function heart(x, y, size, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 10, size / 10);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-17, -3, -7, -14, 0, -6);
    ctx.bezierCurveTo(7, -14, 17, -3, 0, 8);
    paint(fill);
    ctx.restore();
  }

  function drop(x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.bezierCurveTo(
      x + size, y, x + size * 0.65, y + size,
      x, y + size
    );
    ctx.bezierCurveTo(
      x - size * 0.65, y + size, x - size, y,
      x, y - size
    );
    paint("#53c9ff", "#248abd", 1);
    circle(x - size * 0.2, y, size * 0.19, "#e9fbff");
  }

  function cloud(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.globalAlpha *= 0.24;
    const fill = "#ffffff";
    ellipse(0, 0, 33, 9, fill);
    circle(-14, -6, 11, fill);
    circle(1, -12, 16, fill);
    circle(18, -6, 10, fill);
    ctx.restore();
  }

  function background(title = false) {
    ctx.fillStyle = C.sky;
    ctx.fillRect(0, 0, W, H);
    cloud(278 + Math.sin(time * 0.12) * 6, 113, 0.85);
    cloud(65, 270, 0.84);
    cloud(280, 493, 1.1);
    cloud(104, 582, 0.7);

    ctx.save();
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 35; i++) {
      const x = (i * 83 + 13) % 350 + 5;
      const y = (i * 139 + 59) % 600 + 20;
      circle(x, y, i % 3 === 0 ? 1.8 : 1.1, "#ffffff");
    }
    ctx.restore();

    if (title) {
      cloud(42, 125, 1.2);
      cloud(290, 366, 1);
      cloud(70, 473, 1.1);
    }
  }

  /*
   * Warm fired-clay brickwork with staggered courses, cream mortar,
   * a thin dark perimeter, and subtle hand-drawn surface details.
   */
  function wall(b) {
    const { x, y, w, h } = b;
    const rows = Math.max(2, Math.round(h / 20));
    const rowHeight = (h - 2) / rows;
    const brickWidth = 37;
    const palette = [
      "#e9583d",
      "#f26a43",
      "#df4f37",
      "#ef5c3b",
      "#f47448",
      "#e55339"
    ];

    box(x + 1, y + 4, w, h, 4, "rgba(80,83,103,.22)");
    box(x, y, w, h, 4, C.mortar, C.brickOutline, 2.3);

    ctx.save();
    roundPath(x + 1, y + 1, w - 2, h - 2, 3);
    ctx.clip();

    for (let row = 0; row < rows; row++) {
      const offset = row % 2 ? -brickWidth / 2 : 0;
      const by = y + 1 + row * rowHeight;

      for (let col = 0; col <= Math.ceil(w / brickWidth) + 1; col++) {
        const bx = x + offset + col * brickWidth;
        const seed = Math.abs(
          col * 13 + row * 17 + Math.floor(x * 0.3) + Math.floor(y * 0.2)
        );
        const fill = palette[seed % palette.length];

        box(
          bx + 1, by + 1,
          brickWidth - 2, rowHeight - 2,
          2.1, fill
        );

        line([
          bx + 3.5, by + 3,
          bx + brickWidth - 4, by + 3
        ], "#ff9870", 1.45);

        line([
          bx + 3, by + rowHeight - 3,
          bx + brickWidth - 3, by + rowHeight - 3
        ], "#c74430", 1.5);

        line([
          bx + 2.8, by + 5,
          bx + 2.8, by + rowHeight - 5
        ], "#ff8159", 1.05);

        if (seed % 3 === 0) {
          ellipse(
            bx + 9 + seed % 9,
            by + rowHeight * 0.56,
            2.3, 0.9, "rgba(153,47,32,.28)"
          );
          circle(
            bx + 22,
            by + rowHeight * 0.61,
            0.8, "rgba(153,47,32,.3)"
          );
        }

        if (seed % 5 === 0) {
          line([
            bx + 19, by + 6,
            bx + 25, by + 6
          ], "rgba(255,187,137,.52)", 1.1);
        }
      }
    }

    ctx.restore();

    box(x, y, w, h, 4, null, C.brickOutline, 2.1);
    line([x + 4, y + 1.5, x + w - 4, y + 1.5], "#ffac80", 1.25);
    line([
      x + 4, y + h - 1.5,
      x + w - 4, y + h - 1.5
    ], "#b9402f", 1.3);
  }

  function drawCrate(b) {
    const { x, y, w, h } = b;
    box(x, y + 3, w, h, 4, "#a16f43");
    box(x, y, w, h, 4, "#e3964a", "#854d32", 2.5);

    for (let i = 0; i < 4; i++) {
      const px = x + 4 + i * (w - 8) / 4;
      box(px, y + 4, (w - 8) / 4 - 1, h - 8, 1,
        i % 2 ? "#f1a452" : "#db8740");
      line([px + 2, y + 7, px + 2, y + h - 7], "#bf7038", 0.9);
    }

    line([x + 5, y + 5, x + w - 5, y + h - 5], "#99562e", 8);
    line([x + 5, y + h - 5, x + w - 5, y + 5], "#99562e", 8);
    line([x + 5, y + 5, x + w - 5, y + h - 5], "#ffc473", 5.2);
    line([x + 5, y + h - 5, x + w - 5, y + 5], "#fabb65", 5.2);

    box(x + 2, y + 2, w - 4, h - 4, 2, null, "#ffca7b", 3);
    for (const px of [x + 5, x + w - 5]) {
      for (const py of [y + 5, y + h - 5]) {
        circle(px, py, 1.6, "#835332");
        circle(px - 0.4, py - 0.4, 0.55, "#ead0a3");
      }
    }
  }

  function drawGear(g, t) {
    const x = g.cx ?? g.x;
    const y = g.cy ?? g.y;
    const r = g.r;
    const teeth = 14;

    if (g.dx || g.dy) {
      ctx.save();
      ctx.setLineDash([3, 5]);
      line([
        g.x - g.dx, g.y - g.dy,
        g.x + g.dx, g.y + g.dy
      ], "#5eacbc", 2.5);
      ctx.restore();
      circle(g.x - g.dx, g.y - g.dy, 3.5, "#78bdc8", "#528f9f", 1.3);
      circle(g.x + g.dx, g.y + g.dy, 3.5, "#78bdc8", "#528f9f", 1.3);
    }

    ctx.save();
    ctx.translate(x, y);

    circle(1, 3, r * 0.82, "rgba(47,83,109,.2)");

    ctx.rotate(t * (g.dx ? -3.5 : 3.5));
    ctx.beginPath();

    for (let i = 0; i < teeth; i++) {
      const a = i * TAU / teeth;
      const slice = TAU / teeth;
      const corners = [
        [0, 0.76],
        [0.16, 1],
        [0.33, 0.98],
        [0.81, 0.76]
      ];

      for (const [f, m] of corners) {
        const px = Math.cos(a + f * slice) * r * m;
        const py = Math.sin(a + f * slice) * r * m;
        if (i === 0 && f === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    paint("#f6f8fc", "#40576e", 1.7);
    circle(0, 0, r * 0.76, "#a9bfd1", "#526c83", 1.4);

    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      circle(
        Math.cos(a) * r * 0.56,
        Math.sin(a) * r * 0.56,
        r * 0.105, "#536d84"
      );
    }

    circle(0, 0, r * 0.38, "#ff6670", "#923f50", 1.5);
    circle(0, 0, r * 0.16, "#f5e8c6", "#8e4e4f", 1);
    ctx.restore();

    arc(x, y, r * 0.72, 3.6, 5.2, "#e0f0f9", 1.7);
  }

  function fish(x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 3.7) * 1.8 * s);
    ctx.scale(s, s);
    const wiggle = Math.sin(time * 8) * 2.2;
    polygon([
      8, -2, 19, -9 + wiggle, 17, 0,
      19, 9 + wiggle, 7, 3
    ], "#ff9136", "#ad5529", 1.7);
    polygon([-2, -6, 4, -12, 7, -5], "#ffb349", "#ad5529", 1.4);
    ellipse(-1, 0, 13, 9, "#ff993a", "#ad5529", 1.8);
    ellipse(-2, 3.5, 9, 3.4, "#ffd575");
    arc(1, -1, 5.3, -1.1, 1, "#ffe299", 2.4);
    ellipse(-7, -2, 3.4, 3.9, "#ffffff");
    circle(-8, -2, 2, "#294456");
    circle(-8.5, -2.7, 0.7, "#ffffff");
    arc(-12, 1.5, 2.5, -0.5, 1.3, "#9d4929", 1);
    ctx.restore();
  }

  function water(goal) {
    const x = goal.x;
    const y = goal.y;
    box(x - 34, y - 26, 68, 58, 13, "#3b91b5");
    box(x - 34, y - 29, 68, 57, 13, "#4bc9f4", "#2188b5", 2.6);
    box(x - 30, y - 25, 60, 48, 10, "#66dafa");
    ctx.save();
    roundPath(x - 30, y - 25, 60, 48, 10);
    ctx.clip();

    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      for (let i = -34; i <= 34; i++) {
        const yy = y - 17 + j * 12 + Math.sin(i * 0.18 + time * 2 + j) * 1.8;
        if (i === -34) ctx.moveTo(x + i, yy);
        else ctx.lineTo(x + i, yy);
      }
      paint(null, j % 2 ? "#52bde8" : "#a3eaff", 2);
    }
    ctx.restore();

    if (!fishGone) {
      fish(x - 1, y, 1.05);
      for (let i = 0; i < 3; i++) {
        const f = (time * 0.45 + i * 0.34) % 1;
        circle(x - 18 + Math.sin(f * 6 + i) * 2, y - 3 - f * 18,
          2.8 - f * 1.3, null, "#effcff", 1.1);
      }
    }

    line([x - 22, y - 25, x - 8, y - 25], "#e9ffff", 2.2);
    line([x + 15, y + 22, x + 25, y + 20], "#aaf0ff", 2.1);
  }

  function duckBody(x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    ellipse(-2, 19, 26, 4, "rgba(39,102,98,.24)");
    ellipse(-9, 16, 9, 3.1, "#f79035", "#a85d25", 1.5);
    ellipse(10, 16, 9, 3.1, "#f79035", "#a85d25", 1.5);
    polygon([-16, -3, -30, -10, -26, 1, -31, 4, -17, 9],
      C.yellow, C.yellowDark, 2);
    ellipse(0, 0, 25, 17, C.yellow, C.yellowDark, 2.4);
    ellipse(3, 7, 17, 7, "#fff079");
    ctx.beginPath();
    ctx.moveTo(4, -3);
    ctx.bezierCurveTo(-7, -12, -23, -4, -17, 5);
    ctx.bezierCurveTo(-11, 14, 5, 9, 9, 1);
    ctx.quadraticCurveTo(8, -2, 4, -3);
    paint("#f7c831", "#c78a27", 1.6);
    arc(-6, 0, 8, 0.8, 2.3, "#ffe77a", 1.6);
    ctx.restore();
  }

  function duckHead(x, y, s = 1, direction = 0, mood = "normal", chomp = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    const flip = Math.cos(direction) < -0.05;
    const tilt = Math.atan2(Math.sin(direction), Math.abs(Math.cos(direction)));
    if (flip) ctx.scale(-1, 1);
    ctx.rotate(clamp(tilt * 0.63, -0.87, 0.87));

    const isHit = mood === "hit";
    const bodyColor = isHit ? "#ff6670" : C.yellow;
    const outline = isHit ? "#b02b40" : C.yellowDark;

    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.quadraticCurveTo(-14, -21, -4, -16);
    ctx.quadraticCurveTo(-4, -23, 2, -15);
    ctx.lineTo(3, -11);
    paint(bodyColor, outline, 1.8);

    ellipse(0, 0, 16.2, 15.2, bodyColor, outline, 2.5);
    ellipse(-5.7, -8.1, 5.5, 2.5,
      isHit ? "#ffabb0" : "#fff397", null, 0, -0.35);

    const open = chomp * 4;
    ctx.beginPath();
    ctx.moveTo(8, 3);
    ctx.quadraticCurveTo(16, 2 - open, 22, 5 - open);
    ctx.quadraticCurveTo(24, 9 - open, 11, 8);
    ctx.quadraticCurveTo(8, 7, 8, 3);
    paint("#ff9c38", "#ad5828", 1.5);

    ctx.beginPath();
    ctx.moveTo(10, 7);
    ctx.quadraticCurveTo(18, 8 + open, 20, 7 + open);
    ctx.quadraticCurveTo(17, 13 + open, 9, 9);
    paint("#f87d30", "#ad5828", 1.3);

    if (mood === "sad") {
      line([-1, -3, 5, -1, 9, -4], C.ink, 2.1);
      arc(3, -4, 5, 3.8, 5.3, C.ink, 1.6);
    } else if (mood === "happy") {
      arc(4, -1, 4, Math.PI, TAU, C.ink, 2.4);
    } else if (isHit) {
      line([0, -6, 7, 0], C.ink, 2.2);
      line([7, -6, 0, 0], C.ink, 2.2);
    } else {
      const blink = Math.sin(time * 2.2) > 0.992;
      if (blink) {
        line([0, -2, 7, -2], C.ink, 2);
      } else {
        ellipse(4, -3.7, 4.2, 5.4, "#fffef5", C.ink, 1.1);
        ellipse(5, -3.2, 2.6, 3.8, C.ink);
        circle(5.8, -4.8, 1.05, "#ffffff");
      }
    }

    ellipse(-3, 4, 4.3, 2.2, isHit ? "#f38e98" : "#f6ac56");
    if (mood === "sad") {
      const t = (time * 2) % 1;
      drop(2, 3 + t * 13, 3.5 - t);
    }
    ctx.restore();
  }

  function neck() {
    const red = outcome === "lose" && state !== "result";

    function strokePath(color, width, ox = 0, oy = 0) {
      ctx.beginPath();
      ctx.moveTo(ROOT.x + ox, ROOT.y + oy);
      for (const point of path) {
        ctx.lineTo(point.x + ox, point.y + oy);
      }
      paint(null, color, width);
    }

    strokePath(red ? "#b52d45" : C.yellowDark, 19);
    strokePath(red ? "#ff5367" : C.yellow, 14.4);
    strokePath(red ? "#ff9ca1" : "#ffef87", 3.1, -2.4, -2.2);

    if (state === "hit" && Math.floor(timer * 24) % 2 === 0) {
      strokePath("#fff2e9", 11);
    }
  }

  function drawDuck() {
    duckBody(43, 159, 1);
    neck();

    const h = head();
    let mood = "normal";
    if (state === "hit" || (state === "rewind" && outcome === "lose")) {
      mood = "hit";
    }
    if (state === "result") mood = outcome === "win" ? "happy" : "sad";
    if (state === "chomp") mood = "happy";

    const chomp = state === "chomp" ? Math.sin(timer * 35) * 0.5 + 0.5 : 0;
    duckHead(
      h.x, h.y, 1,
      state === "idle" || state === "result" ? 0 : angle,
      mood, chomp
    );

    if (state === "result" && outcome === "lose") {
      for (let i = 0; i < 3; i++) {
        const f = (time * 1.5 + i / 3) % 1;
        drop(h.x + 3 - f * 9, h.y + 6 + f * 25, 3.1 * (1 - f * 0.5));
      }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / p.max * 2.2);
      if (p.kind === "heart") {
        heart(p.x, p.y, p.size, "#ff5e80");
      } else if (p.kind === "confetti") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin);
        box(-p.size / 2, -2, p.size, 4, 1, p.color);
      } else {
        star(p.x, p.y, p.size,
          p.kind === "spark" ? "#fff6c4" : "#ffdf3f", p.spin);
      }
      ctx.restore();
    }
  }

  function addButton(id, x, y, w, h, action) {
    buttons.push({ id, x, y, w, h, action });
  }

  function button(id, label, x, y, w, h, action, color = "#ffbe42",
                  shadow = "#bc702b", size = 23) {
    const down = pressed === id;
    const yy = y + (down ? 4 : 0);
    box(x, y + 5, w, h, h * 0.45, shadow, C.ink, 2.5);
    box(x, yy, w, h, h * 0.45, color, C.ink, 2.5);
    line([x + 20, yy + 6, x + w - 20, yy + 6], "#ffffff86", 2.8);
    text(label, x + w / 2, yy + h / 2 + 1, size, C.ink);
    addButton(id, x - 3, y - 3, w + 6, h + 10, action);
  }

  function iconButton(id, x, y, icon, action) {
    const down = pressed === id;
    const yy = y + (down ? 2 : 0);
    circle(x, y + 3, 19, "#5eb0c9", C.ink, 2);
    circle(x, yy, 19, "#fffef4", C.ink, 2);

    ctx.save();
    ctx.translate(x, yy);

    if (icon === "home") {
      // A clearly identifiable house: roof, chimney, walls, and doorway.
      box(4, -10, 4, 8, 0.8, C.ink);
      box(-8.5, -2, 17, 12, 1.5, C.ink);
      polygon([
        -12.5, -1.5,
        0, -12,
        12.5, -1.5,
        10.3, 1.2,
        0, -7.2,
        -10.3, 1.2
      ], C.ink);
      box(-2.8, 2, 5.6, 8, 0.8, C.white);
      box(-6.5, 0, 2.8, 3, 0.5, C.white);
      box(3.7, 0, 2.8, 3, 0.5, C.white);
    } else if (icon === "retry") {
      arc(0, 1, 9.3, -2.5, 2.7, C.ink, 3);
      polygon([-11, -10, -12, 1, -2, -4], C.ink);
    } else if (icon === "sound") {
      polygon([
        -11, -4, -6, -4, 0, -9,
        0, 9, -6, 4, -11, 4
      ], C.ink);
      if (soundOn) {
        arc(0, 0, 6.5, -0.8, 0.8, C.ink, 2.3);
        arc(0, 0, 11, -0.85, 0.85, C.ink, 2.3);
      } else {
        line([4, -4, 11, 4], C.red, 2.5);
        line([11, -4, 4, 4], C.red, 2.5);
      }
    }

    ctx.restore();
    addButton(id, x - 22, y - 22, 44, 44, action);
  }

  function toggleSound() {
    soundOn = !soundOn;
    save("sound", soundOn ? 1 : 0);
    if (soundOn) {
      wakeAudio();
      sfx("button");
    }
  }

  function header() {
    // Exactly three controls: home on the left, retry and sound on the right.
    iconButton("home", 27, 30, "home", showTitle);

    box(56, 10, 198, 43, 21, "#ffffffbb", "#5ca8bb", 1.5);
    text(`LEVEL ${levelIndex + 1}`, 155, 25, 20, C.ink);
    text(level.name, 155, 42, 11, "#438396", 800);

    iconButton("retry", 283, 30, "retry", () => startLevel(levelIndex));
    iconButton("sound", 333, 30, "sound", toggleSound);

    if (level.limit) {
      const f = clamp(1 - length / level.limit, 0, 1);
      const color = limitFlash > 0 || f < 0.15
        ? "#ff6570" : f < 0.35 ? "#ffb94d" : "#55ca92";
      box(52, 60, 256, 13, 7, "#4f95ae", "#34768e", 1.5);
      if (f > 0.008) box(54, 62, 252 * f, 9, 5, color);
      if (f > 0.05) {
        line([58, 64, 54 + 252 * f - 4, 64], "#ffffff68", 1.8);
      }
      text("MAX", 27, 67, 10, "#32758b");
      text(`${Math.ceil(f * 100)}%`, 334, 67, 10, "#32758b");
    } else {
      for (let i = 0; i < levels.length; i++) {
        const x = 138 + i * 12;
        circle(x, 65, i === levelIndex ? 4 : 2.8,
          i < unlocked ? (i === levelIndex ? "#ffbd35" : "#ffffff") : "#77bfd0",
          i === levelIndex ? "#ae7324" : "#69afc3", 1);
      }
    }
  }

  function hint() {
    if (state !== "idle") return;
    if (attempts > 0 && levelIndex !== 0) return;
    const pulse = (Math.sin(time * 4) + 1) / 2;
    ctx.save();
    ctx.globalAlpha = 0.36 + pulse * 0.28;
    circle(HOME.x, HOME.y, 23 + pulse * 5, null, "#ffffff", 2.7);
    ctx.restore();

    if (levelIndex === 0 && attempts < 3) {
      const x = 106 + Math.sin(time * 3.2) * 8;
      const y = 123;
      line([83, 128, x + 5, y], "#ffffff", 3.5);
      line([x - 2, y - 5, x + 5, y, x - 1, y + 6], "#ffffff", 3.5);
      box(112, 88, 122, 28, 14, "#ffffffde", "#6cbace", 1.4);
      text("Drag my head!", 173, 102, 14, C.ink);
    }
  }

  function drawGame() {
    background();
    ctx.save();
    if (shaking > 0) {
      ctx.translate(
        (Math.random() - 0.5) * shaking * 19,
        (Math.random() - 0.5) * shaking * 19
      );
    }

    for (const b of level.blocks) {
      if (!b.crate) wall(b);
    }
    water(level.goal);
    for (const b of level.blocks) {
      if (b.crate) drawCrate(b);
    }
    for (const g of gears) drawGear(g, levelTime);
    hint();
    drawDuck();

    if (state === "hit") {
      ctx.fillStyle = `rgba(255,65,80,${0.16 * (1 - timer / 0.24)})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();

    header();

    if (state === "result") {
      buttons = [];
      resultPanel();
    } else if (state !== "idle" && state !== "drag") {
      buttons = buttons.filter(b => b.id === "sound" || b.id === "home");
    }

    drawParticles();
  }

  function resultPanel() {
    const winResult = outcome === "win";
    const f = clamp(timer / 0.28, 0, 1);
    const ease = 1 - Math.pow(1 - f, 3);
    ctx.fillStyle = `rgba(30,72,90,${0.32 * ease})`;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(180, 320);
    const pop = 0.82 + ease * 0.18 + Math.sin(f * Math.PI) * 0.06;
    ctx.scale(pop, pop);
    ctx.translate(-180, -320);

    box(32, 208, 296, 235, 28, "#4e8995", C.ink, 3);
    box(32, 201, 296, 235, 28, "#fffdf0", C.ink, 3);
    box(41, 210, 278, 217, 22, null, "#f1e6c9", 2);

    circle(180, 201, 41, winResult ? "#b9f0c4" : "#ffd3cb", C.ink, 3);
    duckHead(178, 203, 1.65, 0, winResult ? "happy" : "sad");

    if (winResult) {
      star(119, 198, 12, "#ffc63f", -0.25);
      star(242, 191, 14, "#ffc63f", 0.3);
    } else {
      drop(151, 212 + Math.sin(time * 5) * 3, 6);
      drop(213, 205 + Math.cos(time * 5) * 3, 5);
    }

    text(winResult ? "YOU WIN!" : "YOU LOSE!",
      180, 272, 35, winResult ? "#32b878" : "#ec5261", 1000,
      "center", winResult ? "#22684f" : "#a63647", 2.4);

    text(
      winResult
        ? (levelIndex === levels.length - 1
          ? "All 8 canals mastered!"
          : "One very happy duckling!")
        : "Watch out for the saws!",
      180, 306, 15, "#527081", 800
    );

    if (timer > 0.2) {
      button(
        "continue",
        winResult
          ? (levelIndex === levels.length - 1 ? "PLAY AGAIN" : "NEXT LEVEL")
          : "RETRY",
        70, 333, 220, 51,
        () => {
          if (!winResult) startLevel(levelIndex);
          else startLevel((levelIndex + 1) % levels.length);
        },
        winResult ? "#69df9c" : "#ffbf47",
        winResult ? "#329e70" : "#bf772d",
        21
      );
      text("LEVEL SELECT", 180, 410, 13, "#54869a", 900);
      addButton("select", 105, 392, 150, 36, showTitle);
    }

    ctx.restore();
  }

  function titleArt() {
    const bob = Math.sin(time * 2.5) * 3;
    ctx.save();
    ctx.translate(0, bob);

    ellipse(180, 328, 121, 19, "#75c8df");
    ellipse(180, 325, 110, 13, "#8bd8e8");
    wall(rect(62, 303, 112, 35));
    drawCrate(crate(230, 294, 36));

    function titleNeck(color, width, shift = 0) {
      ctx.beginPath();
      ctx.moveTo(108, 282 + shift);
      ctx.bezierCurveTo(103, 235 + shift, 154, 214 + shift,
        192, 242 + shift);
      ctx.bezierCurveTo(209, 257 + shift, 222, 258 + shift,
        239, 247 + shift);
      paint(null, color, width);
    }

    duckBody(105, 278, 1.32);
    titleNeck(C.yellowDark, 26);
    titleNeck(C.yellow, 20);
    titleNeck("#fff18d", 4, -4);
    duckHead(242, 243, 1.55, -0.2, "normal");
    fish(293, 241, 0.9);

    heart(270, 201 + Math.sin(time * 3) * 3, 9, "#fa6c88");
    star(84, 221, 8, "#ffffff", time * 0.5);
    star(200, 201, 7, "#ffffff", -time * 0.5);
    star(303, 280, 6, "#fff6a6", time * 0.7);
    ctx.restore();
  }

  function titleScreen() {
    background(true);
    iconButton("sound", 330, 31, "sound", toggleSound);

    ctx.save();
    ctx.translate(180, 91);
    ctx.rotate(-0.035);
    text("DUCKLING", 0, 5, 51, "#3e91a9", 1000, "center", C.ink, 8);
    text("DUCKLING", 0, 0, 51, "#ffe14b", 1000, "center", C.ink, 6);
    text("DASH!", 0, 63, 68, "#3e91a9", 1000, "center", C.ink, 9);
    text("DASH!", 0, 57, 68, "#fffef2", 1000, "center", C.ink, 7);
    ctx.restore();

    titleArt();

    button("play", "PLAY", 79, 365, 202, 58,
      () => startLevel(titleSelection), "#ffca43", "#b9772d", 30);

    text("CHOOSE A LEVEL", 180, 458, 14, "#34788f", 900);

    const spacing = 39.5;
    for (let i = 0; i < levels.length; i++) {
      const x = 41.75 + i * spacing;
      const y = 492;
      const available = i < unlocked;
      const selected = i === titleSelection;

      circle(x, y + 3, 16.5, available ? "#569eb0" : "#81c5d5");
      circle(x, y, 16.5,
        selected ? "#ffdd4b" : available ? "#fffdf0" : "#8ad0df",
        selected ? "#986622" : available ? C.ink : "#6eb5c5",
        selected ? 2.6 : 1.6);

      if (available) {
        text(String(i + 1), x, y + 1, 17, C.ink);
        addButton(`level${i}`, x - 18, y - 19, 36, 39, () => {
          if (titleSelection === i) startLevel(i);
          else titleSelection = i;
        });
      } else {
        arc(x, y - 2, 4.3, Math.PI, TAU, "#5c9eae", 2);
        box(x - 6, y - 2, 12, 10, 2.5, "#5c9eae");
        circle(x, y + 2, 1.1, "#addde9");
      }
    }

    box(33, 534, 294, 51, 17, "#ffffff70");
    text("Drag your head to the fish.", 180, 550, 15, C.ink, 800);
    text("Avoid saws. Release to rewind.", 180, 570, 13, "#417b8d", 700);

    text("Built with GPT-6.3 Astra on GMI Cloud",
      180, 619, 10.5, "#427f91", 700);
  }

  function render() {
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.fillStyle = C.sky;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    buttons = [];
    if (screen === "title") titleScreen();
    else drawGame();
    ctx.restore();
  }

  function logicalPoint(event) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - r.left - offsetX) / scale,
      y: (event.clientY - r.top - offsetY) / scale
    };
  }

  function buttonAt(p) {
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.y >= b.y &&
          p.x <= b.x + b.w && p.y <= b.y + b.h) return b;
    }
    return null;
  }

  function capture(id) {
    try {
      canvas.setPointerCapture(id);
    } catch (_) {}
  }

  canvas.addEventListener("pointerdown", event => {
    event.preventDefault();
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (pointerId !== null || pressPointer !== null) return;
    wakeAudio();

    const p = logicalPoint(event);
    const b = buttonAt(p);

    if (b) {
      pressed = b.id;
      pressPointer = event.pointerId;
      titlePointer = b;
      capture(event.pointerId);
      return;
    }

    if (screen !== "game" || state !== "idle") return;
    if (dist(p, head()) > 40) return;

    pointerId = event.pointerId;
    capture(pointerId);
    dragOffset = { x: HOME.x - p.x, y: HOME.y - p.y };
    state = "drag";
    timer = 0;
    outcome = "";
    attempts++;
    sfx("grab");
    lastStretch = time;
  }, { passive: false });

  canvas.addEventListener("pointermove", event => {
    event.preventDefault();
    if (event.pointerId === pointerId && state === "drag") {
      const samples = typeof event.getCoalescedEvents === "function"
        ? event.getCoalescedEvents() : [];
      const events = samples.length ? samples : [event];

      for (const e of events) {
        if (state !== "drag") break;
        const p = logicalPoint(e);
        extendTo(p.x + dragOffset.x, p.y + dragOffset.y);
      }
      return;
    }

    const p = logicalPoint(event);
    if (event.pointerId === pressPointer) {
      const b = buttonAt(p);
      pressed = b && titlePointer && b.id === titlePointer.id ? b.id : "";
    } else if (event.pointerType === "mouse") {
      const hover = buttonAt(p) ||
        (screen === "game" && state === "idle" && dist(p, head()) <= 40);
      canvas.style.cursor = hover ? "pointer" : "default";
    }
  }, { passive: false });

  function pointerEnd(event, cancelled) {
    event.preventDefault();
    if (event.pointerId === pressPointer) {
      const p = logicalPoint(event);
      const b = buttonAt(p);
      const chosen = titlePointer;
      const activate = !cancelled && b && chosen &&
        b.id === chosen.id && pressed === chosen.id;
      pressPointer = null;
      pressed = "";
      titlePointer = null;
      if (activate) {
        if (chosen.id !== "sound") sfx("button");
        chosen.action();
      }
      return;
    }

    if (event.pointerId !== pointerId) return;
    if (state === "drag") {
      if (!cancelled) {
        const p = logicalPoint(event);
        extendTo(p.x + dragOffset.x, p.y + dragOffset.y);
      }
      if (state === "drag") beginRewind("");
    }
    releasePointer();
  }

  canvas.addEventListener("pointerup", e => pointerEnd(e, false), {
    passive: false
  });
  canvas.addEventListener("pointercancel", e => pointerEnd(e, true), {
    passive: false
  });

  canvas.addEventListener("lostpointercapture", e => {
    if (e.pointerId === pointerId && state === "drag") beginRewind("");
    if (e.pointerId === pressPointer) {
      pressPointer = null;
      titlePointer = null;
      pressed = "";
    }
  });

  canvas.addEventListener("contextmenu", e => e.preventDefault());
  canvas.addEventListener("dragstart", e => e.preventDefault());

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "drag") beginRewind("");
    lastFrame = performance.now();
  });

  window.addEventListener("blur", () => {
    if (state === "drag") beginRewind("");
    pressPointer = null;
    pressed = "";
    titlePointer = null;
  });

  window.addEventListener("keydown", e => {
    if (e.repeat) return;
    if (e.key === "Escape") {
      if (state === "drag") beginRewind("");
      else if (screen === "game") showTitle();
    } else if (e.key.toLowerCase() === "m") {
      toggleSound();
    } else if (e.key.toLowerCase() === "r" && screen === "game") {
      startLevel(levelIndex);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      wakeAudio();
      if (screen === "title") startLevel(titleSelection);
      else if (state === "result") {
        startLevel(outcome === "win"
          ? (levelIndex + 1) % levels.length
          : levelIndex);
      }
    } else if (screen === "title" && e.key === "ArrowRight") {
      titleSelection = Math.min(unlocked - 1, titleSelection + 1);
    } else if (screen === "title" && e.key === "ArrowLeft") {
      titleSelection = Math.max(0, titleSelection - 1);
    }
  });

  function frame(now) {
    const elapsed = Math.min(0.075, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;

    const steps = Math.max(1, Math.ceil(elapsed / (1 / 90)));
    for (let i = 0; i < steps; i++) update(elapsed / steps);

    render();
    requestAnimationFrame(frame);
  }

  render();
  requestAnimationFrame(frame);
})();