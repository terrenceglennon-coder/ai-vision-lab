/* SPDX-License-Identifier: AGPL-3.0-or-later */
/* Vestra Studio front-end: image, live tracking and batch modes on one page. */
(function () {
  "use strict";

  var Core = window.VestraCore;

  var CLASS_EN = [];
  var CLASS_ZH = {};
  var COCO_MAP = {};
  var COCO_NAMES = [];
  var THRESHOLDS = {};   // class id -> minimum score (assets/thresholds.json)
  var POLICY = null;     // assets/clean_desk_policy.json
  var NAME_TO_ID = {};

  var I18N = {
    en: {
      docTitle: "Vestra Studio · detect, track and batch-scan objects in your browser",
      "nav.studio": "Studio",
      "nav.history": "Uploads",
      "nav.how": "How it works",
      "hero.eyebrow": "191 classes · live tracking · everything stays on your device",
      "hero.title": "Point at a scene.<br /><span class=\"grad\">Watch what moves.</span>",
      "hero.lede": "Three modes, one local model: label a photo, track objects through your camera with persistent ids, or scan a whole folder at once. Every pixel is processed in your browser — nothing is uploaded.",
      "stats.classes": "everyday classes",
      "stats.modes": "image · live · batch",
      "stats.models": "detectors, 62 MB total",
      "stats.upload": "bytes leave your device",
      "tab.image": "Image",
      "tab.live": "Live camera",
      "tab.batch": "Batch",
      "status.loading": "Loading model…",
      "status.ready": "Model ready · local inference",
      "status.error": "Model failed to load — check your network and reload",
      "status.loadingFull": "Loading the 191-class model…",
      "status.fullFailed": "191-class model failed to load — staying in fast mode",
      "demo.choose": "Choose or drop a photo",
      "drop.title": "Click to choose an image, or drag it here",
      "drop.sub": "JPG / PNG / WebP · resized to 480–640 px internally",
      "controls.confidence": "Confidence threshold",
      "samples.title": "Or try a sample scene",
      "result.title": "Detected objects",
      "result.empty": "Upload a photo or pick a sample to start",
      "result.found": "objects found",
      "export.json": "Export JSON",
      "export.csv": "Export CSV",
      "latency": "Inference {ms} ms",
      "mode.fast": "Fast · COCO 80",
      "mode.full": "Full · 191 classes",
      "live.source": "Video source",
      "live.camera": "Start camera",
      "live.clip": "Use demo clip",
      "live.stop": "Stop",
      "live.privacy": "Camera frames are read into a canvas on this device and never leave it. Tracking ids come from a Kalman-filter motion model matched frame to frame.",
      "live.size": "Detection resolution",
      "live.tracking": "Assign persistent ids",
      "live.trails": "Draw motion trails",
      "live.fps": "Display",
      "live.rate": "Detection",
      "live.tracks": "Tracks",
      "live.title": "Live tracking",
      "live.idle": "Idle — start a source",
      "live.empty": "No source yet — start your camera or load the demo clip",
      "live.running": "Tracking · {ms} ms per detection",
      "live.loading": "Preparing the detection worker…",
      "live.cameraError": "Camera unavailable here — try the demo clip instead",
      "live.workerError": "Worker failed — falling back to main-thread inference",
      "live.clipMissing": "Demo clip not found",
      "live.objects": "objects",
      "live.age": "frames tracked",
      "batch.title": "Batch scan",
      "batch.note": "Drop a folder of photos, run them through the same detector, then export one CSV for the whole set.",
      "batch.run": "Scan all",
      "batch.clear": "Clear",
      "batch.drop": "Drop several photos, or click to choose",
      "batch.images": "images",
      "batch.objects": "objects",
      "batch.classes": "classes",
      "batch.time": "total",
      "batch.avg": "avg / image",
      "batch.queued": "queued",
      "batch.running": "scanning…",
      "batch.done": "{n} objects · {ms} ms",
      "batch.failed": "failed",
      "batch.empty": "No images yet",
      "audit.toggle": "Clean-desk audit",
      "audit.export": "Audit CSV",
      "audit.hint": "Flags phones, paper, personal items and food using assets/clean_desk_policy.json. Uses the 191-class model (loads on Scan all). Triage only: confirm every FAIL in person.",
      "audit.person": "person in photo",
      "audit.clean": "No flagged items",
      "audit.unavailable": "Audit policy could not be loaded",
      "analytics.title": "Run analytics",
      "analytics.note": "Measured on this device, for the last detection run.",
      "analytics.latency": "Latency breakdown",
      "analytics.classes": "Objects by class",
      "analytics.confidence": "Confidence distribution",
      "analytics.pre": "Preprocess",
      "analytics.infer": "Inference",
      "analytics.post": "Decode",
      "analytics.total": "{ms} ms total · {px} px",
      "analytics.none": "Run a detection to fill these charts.",
      "how.title": "How it works",
      "how.1.title": "Letterbox, on the client",
      "how.1.text": "Each frame is resized to a square with its aspect ratio preserved, padded and normalized in a canvas — no server round trip.",
      "how.2.title": "Two detectors, one label set",
      "how.2.text": "A fast COCO model handles people and common objects; the 191-class open-vocabulary model covers everything else. Their boxes are fused with class-aware NMS.",
      "how.3.title": "Decode and non-maximum suppression",
      "how.3.text": "The raw (1, 84, 8400) tensor becomes boxes, scores and classes, filtered per class so a mug and a bowl can overlap.",
      "how.4.title": "Kalman ids, not blinkers",
      "how.4.text": "In live mode a constant-velocity Kalman filter predicts where each object will be, Hungarian matching assigns it to a detection, and the id survives a few dropped frames.",
      "footer.note": "Vestra Studio · 191-class detection, live tracking, batch scan · YOLO11n + YOLO-World + ONNX Runtime Web",
      "footer.source": "Source",
      "footer.readme": "README",
      "history.title": "Your uploads",
      "history.empty": "No uploads yet — choose a photo above.",
      "history.clear": "Clear all",
      "history.confirmClear": "Delete all saved uploads from this browser?",
      "history.delete": "Delete this upload",
      "history.reopen": "Reopen this upload",
      "history.objects": "objects",
      "history.degraded": "Storage is blocked here; uploads are kept for this session only.",
      "langButton": "中文",
      "insight": "{n} objects · {k} classes · most common: {top}",
      "insight.none": "No objects above the confidence threshold.",
      "samples": { "bus.jpg": "City bus", "zidane.jpg": "Football", "picsum_7.jpg": "Table with backpack", "picsum_1.jpg": "Workspace", "picsum_20.jpg": "Desk objects", "picsum_0.jpg": "Indoor scene", "picsum_5.jpg": "Room corner", "picsum_3.jpg": "Living room" },
    },
    zh: {
      docTitle: "Vestra Studio · 在浏览器里检测、跟踪与批量扫描",
      "nav.studio": "工作台",
      "nav.history": "上传记录",
      "nav.how": "工作原理",
      "hero.eyebrow": "191 类物体 · 实时跟踪 · 全部在本地运行",
      "hero.title": "对准一个场景，<br /><span class=\"grad\">看清什么在动。</span>",
      "hero.lede": "三种模式，同一套本地模型：为照片标注物体、用摄像头持续跟踪并分配稳定编号、或一次扫描整批照片。所有像素都在浏览器里处理，不会上传。",
      "stats.classes": "可识别日常类别",
      "stats.modes": "图片 · 实时 · 批量",
      "stats.models": "个检测器，共 62 MB",
      "stats.upload": "字节离开你的设备",
      "tab.image": "图片",
      "tab.live": "实时摄像头",
      "tab.batch": "批量",
      "status.loading": "模型加载中…",
      "status.ready": "模型就绪 · 本地推理",
      "status.error": "模型加载失败，请检查网络后刷新",
      "status.loadingFull": "正在加载 191 类模型…",
      "status.fullFailed": "191 类模型加载失败，已回退到快速模式",
      "demo.choose": "选择或拖入一张照片",
      "drop.title": "点击选择图片，或直接拖进来",
      "drop.sub": "支持 JPG / PNG / WebP，内部缩放到 480–640 像素",
      "controls.confidence": "置信度阈值",
      "samples.title": "或者试试示例场景",
      "result.title": "识别到的物体",
      "result.empty": "上传照片或选择示例开始",
      "result.found": "个物体",
      "export.json": "导出 JSON",
      "export.csv": "导出 CSV",
      "latency": "推理 {ms} 毫秒",
      "mode.fast": "快速 · COCO 80 类",
      "mode.full": "完整 · 191 类",
      "live.source": "视频来源",
      "live.camera": "打开摄像头",
      "live.clip": "使用演示片段",
      "live.stop": "停止",
      "live.privacy": "摄像头画面只在本地画布里读取，不会离开设备。跟踪编号来自卡尔曼运动模型与逐帧匹配。",
      "live.size": "检测分辨率",
      "live.tracking": "分配稳定编号",
      "live.trails": "绘制运动轨迹",
      "live.fps": "画面",
      "live.rate": "检测",
      "live.tracks": "跟踪目标",
      "live.title": "实时跟踪",
      "live.idle": "空闲——先选择一个来源",
      "live.empty": "还没有画面——打开摄像头或加载演示片段",
      "live.running": "跟踪中 · 每次检测 {ms} 毫秒",
      "live.loading": "正在准备检测线程…",
      "live.cameraError": "这里无法使用摄像头——试试演示片段",
      "live.workerError": "检测线程启动失败，已回退到主线程推理",
      "live.clipMissing": "找不到演示片段",
      "live.objects": "个物体",
      "live.age": "已跟踪帧数",
      "batch.title": "批量扫描",
      "batch.note": "拖入一批照片，用同一套检测器依次跑完，再一次性导出整批 CSV。",
      "batch.run": "开始扫描",
      "batch.clear": "清空",
      "batch.drop": "拖入多张照片，或点击选择",
      "batch.images": "图片",
      "batch.objects": "物体",
      "batch.classes": "类别",
      "batch.time": "总耗时",
      "batch.avg": "单图均值",
      "batch.queued": "排队中",
      "batch.running": "扫描中…",
      "batch.done": "{n} 个物体 · {ms} 毫秒",
      "batch.failed": "失败",
      "batch.empty": "还没有图片",
      "audit.toggle": "桌面清洁审核",
      "audit.export": "审核 CSV",
      "audit.hint": "按 assets/clean_desk_policy.json 标记手机、纸张、个人物品和食物。使用 191 类模型（点击开始扫描时加载）。仅用于初筛：每个 FAIL 请现场确认。",
      "audit.person": "照片中有人",
      "audit.clean": "没有违规物品",
      "audit.unavailable": "无法加载审核规则",
      "analytics.title": "本次运行分析",
      "analytics.note": "数据来自当前设备上最近一次检测。",
      "analytics.latency": "耗时构成",
      "analytics.classes": "各类别数量",
      "analytics.confidence": "置信度分布",
      "analytics.pre": "预处理",
      "analytics.infer": "推理",
      "analytics.post": "解码",
      "analytics.total": "共 {ms} 毫秒 · {px} 像素",
      "analytics.none": "先跑一次检测，这里就会有数据。",
      "how.title": "它是怎么跑起来的",
      "how.1.title": "浏览器内预处理",
      "how.1.text": "每一帧在画布里保持比例缩放、填充并归一化，不需要任何服务器往返。",
      "how.2.title": "两个检测器，一套标签",
      "how.2.text": "轻量 COCO 模型负责人与常见物体，191 类开放词表模型覆盖其余类别，两者用按类别的 NMS 融合。",
      "how.3.title": "解码与极大值抑制",
      "how.3.text": "原始 (1, 84, 8400) 张量被解码成框、分数与类别，并按类别过滤，杯子与碗可以重叠存在。",
      "how.4.title": "用卡尔曼维持编号",
      "how.4.text": "实时模式下，匀速卡尔曼滤波预测每个物体的位置，匈牙利匹配把预测与检测配起来，短暂漏检也不会换号。",
      "footer.note": "Vestra Studio · 191 类检测、实时跟踪、批量扫描 · YOLO11n + YOLO-World + ONNX Runtime Web",
      "footer.source": "源码",
      "footer.readme": "说明文档",
      "history.title": "你的上传记录",
      "history.empty": "还没有上传记录——先在上方选一张照片。",
      "history.clear": "全部清空",
      "history.confirmClear": "删除本浏览器里保存的所有上传照片？",
      "history.delete": "删除这张照片",
      "history.reopen": "重新打开这张照片",
      "history.objects": "个目标",
      "history.degraded": "当前环境禁止本地存储，上传记录仅在本次会话可见。",
      "langButton": "English",
      "insight": "{n} 个物体 · {k} 个类别 · 最多的是{top}",
      "insight.none": "没有超过置信度阈值的物体。",
      "samples": { "bus.jpg": "城市巴士", "zidane.jpg": "球场", "picsum_7.jpg": "桌边背包", "picsum_1.jpg": "办公区", "picsum_20.jpg": "桌面物件", "picsum_0.jpg": "室内一角", "picsum_5.jpg": "房间角落", "picsum_3.jpg": "客厅" },
    },
  };

  var state = {
    lang: "en",
    ready: false,
    busy: false,
    mode: "fast",
    image: null,
    imageName: "image",
    detections: [],
    elapsed: null,
    timing: null,
    tab: "image",
    history: [],
    storageOk: true,
    historyUrls: [],
    samples: [],
  };

  var live = {
    active: false,
    source: null,
    worker: null,
    workerReady: false,
    workerBroken: false,
    seq: 0,
    pending: new Map(),
    tracker: null,
    smooth: new Map(),
    raf: null,
    detectTimer: null,
    frames: 0,
    fps: 0,
    detectCount: 0,
    detectMs: 0,
    lastFpsAt: 0,
    lastDetectAt: 0,
    lastTracks: [],
    stream: null,
    size: 480,
  };

  var batch = {
    items: [],
    running: false,
  };

  var el = {};
  function bindRefs() {
    var refs = {
      status: "status", latency: "latency", canvas: "canvas", empty: "empty", objects: "objects",
      count: "count", samples: "samples", dropzone: "dropzone", file: "file", conf: "conf",
      confValue: "conf-value", langToggle: "lang-toggle", mode: "mode-toggle",
      historyGrid: "history-grid", historyEmpty: "history-empty", historyNote: "history-note",
      historyClear: "history-clear", studioStatus: "studio-status", insight: "insight", hud: "hud",
      exportJson: "export-json", exportCsv: "export-csv", paneImage: "pane-image",
      paneLive: "pane-live", paneBatch: "pane-batch", video: "video", liveCanvas: "live-canvas",
      liveEmpty: "live-empty", liveHud: "live-hud", liveCamera: "live-camera", liveClip: "live-clip",
      liveStop: "live-stop", liveSize: "live-size", liveTrack: "live-track", liveTrails: "live-trails",
      liveFps: "live-fps", liveRate: "live-rate", liveCount: "live-count", liveTracks: "live-tracks",
      liveStatus: "live-status", chartLatency: "chart-latency", chartLatencyNote: "chart-latency-note",
      chartClasses: "chart-classes", chartConfidence: "chart-confidence", batchFiles: "batch-files",
      batchDrop: "batch-drop", batchRun: "batch-run", batchCsv: "batch-csv", batchJson: "batch-json",
      batchClear: "batch-clear", batchGrid: "batch-grid", batchSummary: "batch-summary",
      batchImages: "batch-images", batchObjects: "batch-objects", batchClasses: "batch-classes",
      batchTime: "batch-time", batchAvg: "batch-avg",
      batchAudit: "batch-audit", batchAuditCsv: "batch-audit-csv", batchAuditHint: "batch-audit-hint",
      batchAuditSummary: "batch-audit-summary",
    };
    Object.keys(refs).forEach(function (key) {
      el[key] = document.getElementById(refs[key]);
    });
  }

  function t(key, vars) {
    var table = I18N[state.lang] || I18N.en;
    var text = table[key] || I18N.en[key] || key;
    if (typeof text !== "string") return text;
    if (vars) {
      Object.keys(vars).forEach(function (name) {
        text = text.split("{" + name + "}").join(vars[name]);
      });
    }
    return text;
  }

  function classLabel(id) {
    var name = CLASS_EN[id] || "";
    return state.lang === "zh" ? (CLASS_ZH[name] || name) : name;
  }

  function classColor(id) { return Core.colorFor(id); }

  // ------------------------------------------------------------------ util
  function setStatus(text, kind) {
    var node = el.studioStatus || el.status;
    if (!node) return;
    node.textContent = text;
    node.className = "tabs-note " + (kind || "");
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      image.onload = function () { resolve(image); };
      image.onerror = reject;
      image.src = src;
    });
  }

  function formatTime(ts) {
    var date = new Date(ts);
    return (date.getMonth() + 1) + "/" + date.getDate() + " " +
      String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
  }

  function classHistogram(detections) {
    var map = new Map();
    detections.forEach(function (det) {
      var entry = map.get(det.cls) || { count: 0, best: 0 };
      entry.count += 1;
      entry.best = Math.max(entry.best, det.score);
      map.set(det.cls, entry);
    });
    return map;
  }

  // ------------------------------------------------------------- language
  function applyLanguage() {
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    document.title = t("docTitle");
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      node.textContent = t(node.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (node) {
      node.innerHTML = t(node.dataset.i18nHtml);
    });
    el.langToggle.textContent = t("langButton");
    if (state.ready) setStatus(t("status.ready"), "ready");
    renderSamples();
    renderObjects(state.detections);
    drawScene();
    renderInsight(state.detections);
    renderAnalytics(state.detections, state.timing);
    renderLiveTrackList(live.lastTracks);
    renderBatch();
    renderHistory();
    if (state.elapsed !== null) el.latency.textContent = t("latency", { ms: state.elapsed.toFixed(1) });
    if (live.active) updateLiveStatus();
    if (!live.active) el.liveStatus.textContent = t("live.idle");
  }

  // ---------------------------------------------------------------- tabs
  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".tab").forEach(function (node) {
      var active = node.dataset.tab === tab;
      node.classList.toggle("is-active", active);
      node.setAttribute("aria-selected", active ? "true" : "false");
    });
    el.paneImage.hidden = tab !== "image";
    el.paneLive.hidden = tab !== "live";
    el.paneBatch.hidden = tab !== "batch";
    if (tab !== "live") stopLive();
  }

  // --------------------------------------------------------------- models
  async function ensureOrt() {
    if (window.ort) return;
    await new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://unpkg.com/onnxruntime-web@1.23.0/dist/ort.min.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async function loadClasses() {
    var responses = await Promise.all([
      fetch("assets/classes.json").then(function (r) { return r.json(); }),
      fetch("assets/classes_zh.json").then(function (r) { return r.json(); }),
      fetch("assets/coco_map.json").then(function (r) { return r.json(); }),
    ]);
    CLASS_EN = responses[0];
    CLASS_ZH = responses[1];
    COCO_MAP = responses[2];
    NAME_TO_ID = {};
    CLASS_EN.forEach(function (name, index) { NAME_TO_ID[name] = index; });
    // Optional config: the Studio still works if either file is missing.
    try {
      var th = await fetch("assets/thresholds.json").then(function (r) { return r.json(); });
      THRESHOLDS = {};
      Object.keys(th.per_class || {}).forEach(function (name) {
        if (NAME_TO_ID[name] != null) THRESHOLDS[NAME_TO_ID[name]] = th.per_class[name];
      });
    } catch (error) { console.warn("thresholds.json not loaded", error); }
    try {
      POLICY = await fetch("assets/clean_desk_policy.json").then(function (r) { return r.json(); });
    } catch (error) { POLICY = null; console.warn("clean_desk_policy.json not loaded", error); }
  }

  async function initModel() {
    try {
      await ensureOrt();
      await loadClasses();
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.0/dist/";
      state.session = await ort.InferenceSession.create("assets/coco.onnx", {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
      });
      state.mode = "fast";
      state.ready = true;
      setStatus(t("status.ready"), "ready");
      el.mode.textContent = t("mode.fast");
    } catch (error) {
      setStatus(t("status.error") + " (" + ((error && error.message) || error) + ")", "error");
    }
  }

  async function loadFullModel() {
    if (state.mode === "full" || state.busy) return;
    setStatus(t("status.loadingFull"), "");
    try {
      // Keep the small COCO session: batch audit uses it for people and phones (like hybrid.py).
      if (state.mode === "fast" && state.session) state.cocoSession = state.session;
      state.session = await ort.InferenceSession.create("assets/omni191.onnx", {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
      });
      state.mode = "full";
      el.mode.textContent = t("mode.full");
      setStatus(t("status.ready"), "ready");
    } catch (error) {
      setStatus(t("status.fullFailed"), "error");
    }
  }

  // -------------------------------------------------------------- image mode
  function currentSize() { return state.mode === "full" ? 480 : 640; }

  function decodeOutput(output, meta, threshold) {
    var dets = Core.decode(output, meta.scale, meta.padX, meta.padY, threshold, 0.45, 100);
    if (state.mode === "fast") dets = Core.mapClasses(dets, COCO_MAP);
    dets = Core.applyThresholds(dets, threshold, THRESHOLDS);
    dets.sort(function (a, b) { return b.score - a.score; });
    return dets;
  }

  async function runImage(image, options) {
    options = options || {};
    if (!state.ready || state.busy || !image) return;
    state.busy = true;
    try {
      if (options.cache !== false) state.image = image;
      var threshold = parseFloat(el.conf.value);
      var size = currentSize();
      var t0 = performance.now();
      var box = Core.letterbox(image, size);
      var t1 = performance.now();
      var rgba = box.ctx.getImageData(0, 0, size, size).data;
      var tensor = new ort.Tensor("float32", Core.rgbaToTensor(rgba, size), [1, 3, size, size]);
      var results = await state.session.run({ images: tensor });
      var t2 = performance.now();
      var output = results[Object.keys(results)[0]];
      var dets = decodeOutput(output, box, threshold);
      var t3 = performance.now();

      state.detections = dets;
      state.elapsed = t2 - t1;
      state.timing = { pre: t1 - t0, infer: t2 - t1, post: t3 - t2, size: size };

      el.latency.textContent = t("latency", { ms: state.elapsed.toFixed(1) });
      el.count.textContent = dets.length;
      el.empty.style.display = "none";
      drawScene();
      renderObjects(dets);
      renderInsight(dets);
      renderAnalytics(dets, state.timing);
      updateHud();
    } catch (error) {
      console.error(error);
      setStatus(t("status.error"), "error");
    } finally {
      state.busy = false;
    }
  }

  function stageSize(image) {
    var scale = Math.min(1, 900 / image.width);
    return { width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
  }

  function drawScene() {
    if (!state.image) return;
    var canvas = el.canvas;
    var ctx = canvas.getContext("2d");
    var size = stageSize(state.image);
    canvas.width = size.width;
    canvas.height = size.height;
    ctx.drawImage(state.image, 0, 0, size.width, size.height);

    var scaleX = size.width / state.image.width;
    var scaleY = size.height / state.image.height;
    ctx.font = "600 14px 'Segoe UI', system-ui, sans-serif";
    ctx.textBaseline = "top";

    state.detections.forEach(function (det) {
      var color = classColor(det.cls);
      var x = det.box[0] * scaleX;
      var y = det.box[1] * scaleY;
      var w = (det.box[2] - det.box[0]) * scaleX;
      var h = (det.box[3] - det.box[1]) * scaleY;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, w, h);

      var label = classLabel(det.cls) + " " + det.score.toFixed(2);
      var textWidth = ctx.measureText(label).width;
      var labelY = Math.max(0, y - 24);
      ctx.fillStyle = color;
      ctx.fillRect(Math.max(0, x), labelY, textWidth + 10, 22);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(label, Math.max(0, x) + 5, labelY + 3);
    });
  }

  function updateHud() {
    var chips = [];
    if (state.timing) {
      chips.push(t("analytics.infer") + " " + Math.round(state.timing.infer) + " ms");
      chips.push(state.timing.size + " px");
    }
    chips.push(state.detections.length + " " + t("result.found"));
    el.hud.innerHTML = chips.map(function (text, index) {
      return '<span class="chip-hud' + (index === 0 ? " good" : "") + '">' + text + "</span>";
    }).join("");
  }

  function renderObjects(detections) {
    el.objects.innerHTML = "";
    if (!detections || !detections.length) return;
    var grouped = classHistogram(detections);
    Array.from(grouped.entries())
      .sort(function (a, b) { return b[1].count - a[1].count || b[1].best - a[1].best; })
      .forEach(function (entry) {
        var cls = entry[0];
        var info = entry[1];
        var li = document.createElement("li");
        li.className = "object-row";
        li.innerHTML =
          '<span class="swatch" style="background:' + classColor(cls) + '"></span>' +
          '<span class="object-name">' + escapeHtml(classLabel(cls)) + (info.count > 1 ? " × " + info.count : "") + "</span>" +
          '<span class="object-score">' + info.best.toFixed(2) + "</span>";
        el.objects.appendChild(li);
      });
  }

  function renderInsight(detections) {
    if (!detections || !detections.length) {
      el.insight.textContent = state.image ? t("insight.none") : "";
      return;
    }
    var counts = classHistogram(detections);
    var top = Array.from(counts.entries()).sort(function (a, b) { return b[1].count - a[1].count; })[0];
    el.insight.innerHTML = t("insight", {
      n: "<strong>" + detections.length + "</strong>",
      k: "<strong>" + counts.size + "</strong>",
      top: "<strong>" + escapeHtml(classLabel(top[0])) + "</strong>",
    });
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  // ---------------------------------------------------------- analytics
  function renderAnalytics(detections, timing) {
    if (!el.chartLatency) return;
    if (!timing) {
      el.chartLatency.innerHTML = '<p class="chart-note">' + t("analytics.none") + "</p>";
      el.chartClasses.innerHTML = "";
      el.chartConfidence.innerHTML = "";
      el.chartLatencyNote.textContent = "";
      return;
    }

    var total = Math.max(1, timing.pre + timing.infer + timing.post);
    var parts = [
      { label: t("analytics.pre"), value: timing.pre, color: "#93c5fd" },
      { label: t("analytics.infer"), value: timing.infer, color: "#2563eb" },
      { label: t("analytics.post"), value: timing.post, color: "#f59e0b" },
    ];
    el.chartLatency.innerHTML = parts.map(function (part) {
      var pct = (part.value / total) * 100;
      var showLabel = pct > 14;
      return '<div class="seg" style="width:' + Math.max(2, pct) + "%;background:" + part.color + '">' +
        (showLabel ? Math.round(part.value) + " ms" : "") + "</div>";
    }).join("");
    el.chartLatencyNote.textContent = t("analytics.total", { ms: Math.round(total), px: timing.size });

    var counts = classHistogram(detections);
    var entries = Array.from(counts.entries())
      .sort(function (a, b) { return b[1].count - a[1].count; })
      .slice(0, 6);
    var maxCount = entries.length ? entries[0][1].count : 1;
    el.chartClasses.innerHTML = entries.length ? entries.map(function (entry) {
      var width = Math.max(4, (entry[1].count / maxCount) * 100);
      return '<div class="hbar"><span title="' + escapeHtml(classLabel(entry[0])) + '">' +
        escapeHtml(classLabel(entry[0])) + '</span><span class="bar"><i style="width:' + width + '%"></i></span>' +
        "<span>" + entry[1].count + "</span></div>";
    }).join("") : '<p class="chart-note">' + t("analytics.none") + "</p>";

    var bins = new Array(10).fill(0);
    (detections || []).forEach(function (det) {
      var index = Math.min(9, Math.max(0, Math.floor((det.score - 0.2) / 0.08)));
      bins[index] += 1;
    });
    var maxBin = Math.max.apply(null, bins) || 1;
    el.chartConfidence.innerHTML = bins.map(function (value, index) {
      var height = Math.max(2, (value / maxBin) * 100);
      var hot = value === maxBin && value > 0;
      return '<div class="bin' + (hot ? " hot" : "") + '" style="height:' + height + '%" title="' +
        (0.2 + index * 0.08).toFixed(2) + "+: " + value + '"></div>';
    }).join("");
  }

  // --------------------------------------------------------------- export
  function download(name, text, type) {
    var blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function detectionsToCsv(rows) {
    var head = "image,class,class_id,score,x1,y1,x2,y2";
    var lines = rows.map(function (row) {
      var det = row.det;
      return [row.image, JSON.stringify(classLabel(det.cls)), det.cls, det.score.toFixed(4)]
        .concat(det.box.map(function (v) { return Math.round(v); })).join(",");
    });
    return head + "\n" + lines.join("\n");
  }

  function exportCurrent(format) {
    if (!state.detections.length) return;
    var stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    if (format === "json") {
      download("vestra-" + stamp + ".json", JSON.stringify({
        image: state.imageName, mode: state.mode, latency_ms: state.elapsed,
        timing_ms: state.timing, detections: state.detections,
      }, null, 2), "application/json");
    } else {
      var rows = state.detections.map(function (det) { return { image: state.imageName, det: det }; });
      download("vestra-" + stamp + ".csv", detectionsToCsv(rows), "text/csv;charset=utf-8");
    }
  }

  // ----------------------------------------------------------- live mode
  function initWorker() {
    if (live.worker || live.workerBroken) return;
    try {
      live.worker = new Worker("worker.js");
      live.worker.onmessage = function (event) {
        var msg = event.data;
        if (msg.type === "ready") {
          live.workerReady = true;
          if (live.active) setStatus(t("status.ready"), "ready");
          return;
        }
        if (msg.type === "error") {
          console.warn("worker error", msg);
          if (msg.stage === "init") {
            live.workerBroken = true;
            setStatus(t("live.workerError"), "error");
          }
          var pending = live.pending.get(msg.id);
          if (pending) { live.pending.delete(msg.id); pending.reject(new Error(msg.message)); }
          return;
        }
        if (msg.type === "result") {
          var entry = live.pending.get(msg.id);
          if (entry) {
            live.pending.delete(msg.id);
            entry.resolve(msg);
          }
        }
      };
      live.worker.onerror = function (error) {
        live.workerBroken = true;
        console.warn("worker crashed", error);
        setStatus(t("live.workerError"), "error");
      };
      live.worker.postMessage({ type: "init", model: "assets/coco.onnx" });
    } catch (error) {
      live.workerBroken = true;
    }
  }

  function workerDetect(frame, size, threshold) {
    return new Promise(function (resolve, reject) {
      if (live.workerBroken || !live.worker) { reject(new Error("worker unavailable")); return; }
      var id = ++live.seq;
      live.pending.set(id, { resolve: resolve, reject: reject });
      setTimeout(function () {
        if (live.pending.has(id)) {
          live.pending.delete(id);
          reject(new Error("worker timeout"));
        }
      }, 20000);
      live.worker.postMessage({
        type: "frame",
        id: id,
        model: "assets/coco.onnx",
        size: size,
        mode: "fast",
        classMap: COCO_MAP,
        conf: threshold,
        iou: 0.45,
        scale: frame.scale,
        padX: frame.padX,
        padY: frame.padY,
        buffer: frame.imageData.data.buffer,
      }, [frame.imageData.data.buffer]);
    });
  }

  async function startLive(source) {
    if (live.active) stopLive();
    live.tracker = new Core.Tracker({ iou: 0.3, maxAge: 10, minHits: 3, trail: 40 });
    live.smooth = new Map();
    live.frames = 0;
    live.detectCount = 0;
    live.detectMs = 0;
    live.lastTracks = [];
    live.size = parseInt(el.liveSize.value, 10) || 480;

    initWorker();
    setStatus(t("live.loading"), "");

    var video = el.video;
    video.loop = true;
    try {
      if (source === "camera") {
        live.stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
        });
        video.srcObject = live.stream;
        video.src = "";
      } else {
        video.srcObject = null;
        video.src = "assets/demo_pan.mp4";
      }
      await video.play();
    } catch (error) {
      console.warn(error);
      setStatus(t("live.cameraError"), "error");
      if (source === "camera" && video.src !== "assets/demo_pan.mp4") {
        live.source = null;
        return;
      }
      return;
    }

    var vw = video.videoWidth || 960;
    var vh = video.videoHeight || 540;
    var scale = Math.min(1, 900 / vw);
    el.liveCanvas.width = Math.round(vw * scale);
    el.liveCanvas.height = Math.round(vh * scale);
    el.liveEmpty.style.display = "none";
    el.liveStatus.textContent = "";

    live.active = true;
    live.source = source;
    if (live.workerBroken) setStatus(t("live.workerError"), "error");
    else if (live.workerReady) setStatus(t("status.ready"), "ready");
    else setStatus(t("live.loading"), "");
    live.lastFpsAt = performance.now();
    live.lastDetectAt = performance.now();
    liveDetectLoop();
    liveDrawLoop();
  }

  function stopLive() {
    live.active = false;
    live.source = null;
    if (live.raf) { cancelAnimationFrame(live.raf); live.raf = null; }
    if (live.detectTimer) { clearTimeout(live.detectTimer); live.detectTimer = null; }
    if (live.stream) {
      live.stream.getTracks().forEach(function (track) { track.stop(); });
      live.stream = null;
    }
    if (el.video) {
      try { el.video.pause(); } catch (error) { /* ignore */ }
      el.video.srcObject = null;
    }
    if (el.liveEmpty) el.liveEmpty.style.display = "";
    if (el.liveHud) el.liveHud.innerHTML = "";
    if (el.liveTracks) el.liveTracks.innerHTML = "";
    if (el.liveFps) el.liveFps.textContent = "—";
    if (el.liveRate) el.liveRate.textContent = "—";
    if (el.liveCount) el.liveCount.textContent = "0";
    if (el.liveStatus && state.tab === "live") el.liveStatus.textContent = t("live.idle");
    live.pending.forEach(function (entry) { entry.reject(new Error("stopped")); });
    live.pending.clear();
  }

  async function liveDetectLoop() {
    var threshold = parseFloat(el.conf.value);
    while (live.active) {
      var video = el.video;
      if (!video.videoWidth) { await sleep(120); continue; }
      var size = live.size;
      var started = performance.now();
      var frame = Core.letterbox(video, size);
      frame.imageData = frame.ctx.getImageData(0, 0, size, size);
      var dets = null;
      try {
        if (live.workerBroken) {
          dets = await mainThreadDetect(frame, size, threshold);
        } else {
          var result = await workerDetect(frame, size, threshold);
          dets = result.detections;
          live.detectMs = result.timing.total;
        }
        dets = Core.applyThresholds(dets, threshold, THRESHOLDS);
      } catch (error) {
        if (live.workerBroken) {
          await sleep(200);
          continue;
        }
        live.workerBroken = true;
        setStatus(t("live.workerError"), "error");
        continue;
      }
      if (!live.active) break;
      if (!live.detectMs) live.detectMs = performance.now() - started;
      live.detectCount += 1;
      var now = performance.now();
      live.lastDetectAt = now;
      if (el.liveTrack.checked) {
        live.lastTracks = live.tracker.update(dets, now);
      } else {
        live.tracker.reset();
        live.lastTracks = dets.map(function (det, index) {
          return { id: 0, cls: det.cls, box: det.box, score: det.score, hits: 0, trail: [] };
        });
      }
      updateLiveStatus();
      if (state.tab === "live") renderLiveTrackList(live.lastTracks);
      await sleep(0);
    }
  }

  async function mainThreadDetect(frame, size, threshold) {
    if (!state.ready) throw new Error("model not ready");
    var tensor = new ort.Tensor("float32", Core.rgbaToTensor(frame.imageData.data, size), [1, 3, size, size]);
    var t1 = performance.now();
    var results = await state.session.run({ images: tensor });
    var output = results[Object.keys(results)[0]];
    var dets = Core.decode(output, frame.scale, frame.padX, frame.padY, threshold, 0.45, 100);
    // Only the COCO model needs remapping; the 191-class model already uses Vestra ids.
    if (state.mode === "fast") dets = Core.mapClasses(dets, COCO_MAP);
    live.detectMs = performance.now() - t1;
    return dets;
  }

  function liveDrawLoop() {
    if (!live.active) return;
    var canvas = el.liveCanvas;
    var ctx = canvas.getContext("2d");
    var video = el.video;

    if (video.videoWidth) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      var sx = canvas.width / video.videoWidth;
      var sy = canvas.height / video.videoHeight;
      var seen = new Set();
      var tracks = live.lastTracks || [];

      tracks.forEach(function (track) {
        seen.add(track.id);
        var target = track.box;
        var smooth = live.smooth.get(track.id);
        if (!smooth) {
          smooth = { box: target.slice(), trail: [] };
          live.smooth.set(track.id, smooth);
        } else {
          for (var i = 0; i < 4; i += 1) {
            smooth.box[i] += (target[i] - smooth.box[i]) * 0.32;
          }
        }
        var cx = ((smooth.box[0] + smooth.box[2]) / 2) * sx;
        var cy = ((smooth.box[1] + smooth.box[3]) / 2) * sy;
        smooth.trail.push([cx, cy]);
        if (smooth.trail.length > 26) smooth.trail.shift();

        var color = classColor(track.cls);
        if (el.liveTrails.checked && smooth.trail.length > 1) {
          for (var j = 1; j < smooth.trail.length; j += 1) {
            ctx.strokeStyle = hexToRgba(color, 0.12 + 0.55 * (j / smooth.trail.length));
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(smooth.trail[j - 1][0], smooth.trail[j - 1][1]);
            ctx.lineTo(smooth.trail[j][0], smooth.trail[j][1]);
            ctx.stroke();
          }
        }

        var x = smooth.box[0] * sx;
        var y = smooth.box[1] * sy;
        var w = (smooth.box[2] - smooth.box[0]) * sx;
        var h = (smooth.box[3] - smooth.box[1]) * sy;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, y, w, h);

        var label = (track.id ? "#" + track.id + " " : "") +
          classLabel(track.cls) + " " + track.score.toFixed(2);
        ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
        var textWidth = ctx.measureText(label).width;
        var labelY = Math.max(0, y - 21);
        ctx.fillStyle = color;
        ctx.fillRect(Math.max(0, x), labelY, textWidth + 10, 20);
        ctx.fillStyle = "#fff";
        ctx.textBaseline = "top";
        ctx.fillText(label, Math.max(0, x) + 5, labelY + 3);
      });

      live.smooth.forEach(function (value, key) {
        if (!seen.has(key)) live.smooth.delete(key);
      });
    }

    live.frames += 1;
    var now = performance.now();
    if (now - live.lastFpsAt >= 500) {
      live.fps = Math.round((live.frames * 1000) / (now - live.lastFpsAt));
      live.frames = 0;
      live.lastFpsAt = now;
      if (el.liveFps) el.liveFps.textContent = live.fps + " fps";
      if (el.liveRate) {
        var hz = live.detectMs ? (1000 / live.detectMs) : 0;
        el.liveRate.textContent = hz.toFixed(1) + " Hz";
      }
      if (el.liveCount) el.liveCount.textContent = String((live.lastTracks || []).length);
      updateLiveHud();
    }
    live.raf = requestAnimationFrame(liveDrawLoop);
  }

  function updateLiveHud() {
    var chips = [
      live.fps + " fps",
      (live.detectMs ? (1000 / live.detectMs).toFixed(1) : "0") + " Hz",
      live.size + " px",
      (live.lastTracks || []).length + " " + t("live.objects"),
    ];
    el.liveHud.innerHTML = chips.map(function (text, index) {
      return '<span class="chip-hud' + (index === 0 ? " good" : "") + '">' + text + "</span>";
    }).join("");
  }

  function updateLiveStatus() {
    if (!live.active) return;
    el.liveStatus.textContent = t("live.running", { ms: Math.round(live.detectMs) });
  }

  function renderLiveTrackList(tracks) {
    if (!el.liveTracks) return;
    el.liveTracks.innerHTML = "";
    (tracks || []).slice(0, 12).forEach(function (track) {
      var li = document.createElement("li");
      li.className = "object-row";
      li.innerHTML =
        '<span class="swatch" style="background:' + classColor(track.cls) + '"></span>' +
        '<span class="object-name">' + escapeHtml(classLabel(track.cls)) +
        (track.id ? ' <span class="track-id">#' + track.id + "</span>" : "") + "</span>" +
        '<span class="object-score">' + track.score.toFixed(2) + "</span>";
      el.liveTracks.appendChild(li);
    });
  }

  function hexToRgba(hex, alpha) {
    var value = hex.replace("#", "");
    var r = parseInt(value.slice(0, 2), 16);
    var g = parseInt(value.slice(2, 4), 16);
    var b = parseInt(value.slice(4, 6), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  // -------------------------------------------------------------- batch
  function addBatchFiles(files) {
    Array.from(files).forEach(function (file) {
      if (!file.type.startsWith("image/")) return;
      batch.items.push({
        id: file.name + "-" + Math.random().toString(36).slice(2, 7),
        file: file,
        name: file.name,
        url: URL.createObjectURL(file),
        status: "queued",
        detections: [],
        ms: 0,
      });
    });
    renderBatch();
  }

  async function runBatch() {
    if (batch.running) return;
    if (!state.ready) { setStatus(t("status.loading"), ""); return; }
    var auditing = auditOn();
    if (auditing && state.mode !== "full") {
      // The COCO model only knows ~80 classes (no notebook, pen, wallet…): audit needs the 191-class one.
      await loadFullModel();
      if (state.mode !== "full") auditing = false;
    }
    var pending = batch.items.filter(function (item) {
      return item.status !== "done" || (auditing && item.mode !== "full");
    });
    if (!pending.length) { renderBatch(); return; }
    batch.running = true;
    el.batchRun.disabled = true;
    var started = performance.now();

    for (var i = 0; i < pending.length; i += 1) {
      var item = pending[i];
      item.status = "running";
      renderBatch();
      await sleep(0);
      try {
        var image = await loadImage(item.url);
        var size = currentSize();
        var box = Core.letterbox(image, size);
        var rgba = box.ctx.getImageData(0, 0, size, size).data;
        var tensor = new ort.Tensor("float32", Core.rgbaToTensor(rgba, size), [1, 3, size, size]);
        var t0 = performance.now();
        var results = await state.session.run({ images: tensor });
        var output = results[Object.keys(results)[0]];
        item.detections = decodeOutput(output, box, parseFloat(el.conf.value));
        if (auditing && state.mode === "full") {
          // Kept apart so the plain detection CSV/JSON is not polluted with duplicates.
          item.assist = await cocoAssist(image, parseFloat(el.conf.value));
        }
        item.ms = performance.now() - t0;
        item.width = image.width;
        item.height = image.height;
        item.mode = state.mode;
        item.status = "done";
      } catch (error) {
        console.warn("batch item failed", item.name, error);
        item.status = "failed";
      }
      renderBatch();
      await sleep(0);
    }

    batch.running = false;
    el.batchRun.disabled = false;
    renderBatch(performance.now() - started);
  }

  function renderBatch(totalMs) {
    if (!el.batchGrid) return;
    el.batchGrid.innerHTML = "";
    var done = batch.items.filter(function (item) { return item.status === "done"; });
    var objects = done.reduce(function (sum, item) { return sum + item.detections.length; }, 0);
    var classes = new Set();
    done.forEach(function (item) {
      item.detections.forEach(function (det) { classes.add(det.cls); });
    });
    var elapsed = totalMs || done.reduce(function (sum, item) { return sum + (item.ms || 0); }, 0);

    el.batchSummary.hidden = batch.items.length === 0;
    el.batchImages.textContent = String(batch.items.length);
    el.batchObjects.textContent = String(objects);
    el.batchClasses.textContent = String(classes.size);
    el.batchTime.textContent = elapsed ? (elapsed / 1000).toFixed(1) + " s" : "—";
    el.batchAvg.textContent = done.length ? Math.round(elapsed / done.length) + " ms" : "—";
    el.batchRun.disabled = batch.running || batch.items.length === 0;
    el.batchCsv.disabled = done.length === 0;
    el.batchJson.disabled = done.length === 0;
    var auditing = auditOn();
    var verdicts = { PASS: 0, REVIEW: 0, FAIL: 0 };
    done.forEach(function (item) {
      item.audit = auditing ? Core.auditDesk(item.detections.concat(item.assist || []), POLICY, NAME_TO_ID) : null;
      if (item.audit) verdicts[item.audit.status] += 1;
    });
    if (el.batchAuditCsv) el.batchAuditCsv.hidden = !auditing;
    if (el.batchAuditCsv) el.batchAuditCsv.disabled = done.length === 0;
    if (el.batchAuditHint) el.batchAuditHint.hidden = !el.batchAudit || !el.batchAudit.checked;
    if (el.batchAuditHint && el.batchAudit && el.batchAudit.checked && !POLICY) {
      el.batchAuditHint.textContent = t("audit.unavailable");
    }
    if (el.batchAuditSummary) {
      el.batchAuditSummary.hidden = !auditing || done.length === 0;
      el.batchAuditSummary.innerHTML =
        '<span class="verdict fail">FAIL ' + verdicts.FAIL + "</span>" +
        '<span class="verdict review">REVIEW ' + verdicts.REVIEW + "</span>" +
        '<span class="verdict pass">PASS ' + verdicts.PASS + "</span>";
    }

    if (!batch.items.length) {
      el.batchGrid.innerHTML = '<p class="chart-note">' + t("batch.empty") + "</p>";
      return;
    }

    batch.items.forEach(function (item) {
      var card = document.createElement("article");
      card.className = "batch-card" + (item.status === "done" ? " is-done" : "");
      var stateText = item.status === "done"
        ? t("batch.done", { n: item.detections.length, ms: Math.round(item.ms) })
        : item.status === "running" ? t("batch.running")
        : item.status === "failed" ? t("batch.failed") : t("batch.queued");
      card.innerHTML =
        '<img class="thumb" src="' + item.url + '" alt="" loading="lazy" />' +
        '<div class="batch-meta"><b title="' + escapeHtml(item.name) + '">' + escapeHtml(item.name) + "</b>" +
        '<span class="batch-state"><span class="dot ' + (item.status === "done" ? "done" : item.status === "running" ? "running" : "") + '"></span>' +
        stateText + "</span>" + auditHtml(item) + "</div>";
      if (item.audit) card.classList.add("audit-" + item.audit.status.toLowerCase());
      if (item.status === "done") {
        card.querySelector(".thumb").addEventListener("click", function () {
          switchTab("image");
          state.image = null;
          loadImage(item.url).then(function (image) {
            state.image = image;
            state.imageName = item.name;
            state.detections = item.detections;
            state.elapsed = item.ms;
            state.timing = null;
            el.count.textContent = item.detections.length;
            el.latency.textContent = t("latency", { ms: item.ms.toFixed(1) });
            el.empty.style.display = "none";
            drawScene();
            renderObjects(item.detections);
            renderInsight(item.detections);
            renderAnalytics(item.detections, null);
            updateHud();
          });
        });
      }
      el.batchGrid.appendChild(card);
    });
  }

  /**
   * Second opinion from the COCO model (people, phones, cups, books…) mapped to Vestra ids.
   * The world model scores small people low; scripts/hybrid.py fuses COCO for the same reason.
   * Overlaps are resolved later by Core.auditDesk's cross-class de-duplication.
   */
  async function cocoAssist(image, threshold) {
    try {
      if (!state.cocoSession) {
        state.cocoSession = await ort.InferenceSession.create("assets/coco.onnx", {
          executionProviders: ["wasm"], graphOptimizationLevel: "all",
        });
      }
      var size = 640;
      var box = Core.letterbox(image, size);
      var rgba = box.ctx.getImageData(0, 0, size, size).data;
      var tensor = new ort.Tensor("float32", Core.rgbaToTensor(rgba, size), [1, 3, size, size]);
      var results = await state.cocoSession.run({ images: tensor });
      var output = results[Object.keys(results)[0]];
      var dets = Core.mapClasses(Core.decode(output, box.scale, box.padX, box.padY, threshold, 0.45, 100), COCO_MAP);
      return Core.applyThresholds(dets, threshold, THRESHOLDS);
    } catch (error) {
      console.warn("COCO assist unavailable", error);
      return [];
    }
  }

  function auditOn() {
    return !!(el.batchAudit && el.batchAudit.checked && POLICY);
  }

  function auditHtml(item) {
    if (!item.audit) return "";
    var a = item.audit;
    var lines = a.findings.slice(0, 4).map(function (f) {
      return '<li class="' + f.severity + '">' + escapeHtml(classLabel(f.cls)) + " · " + f.severity + "</li>";
    });
    if (a.findings.length > 4) lines.push("<li>+" + (a.findings.length - 4) + "</li>");
    if (a.people) lines.push('<li class="medium">' + t("audit.person") + " ×" + a.people + "</li>");
    if (!lines.length) lines.push("<li>" + t("audit.clean") + "</li>");
    return '<span class="verdict ' + a.status.toLowerCase() + '">' + a.status + "</span>" +
      '<ul class="audit-list">' + lines.join("") + "</ul>";
  }

  function csvCell(value) {
    var text = String(value == null ? "" : value);
    return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function exportAudit() {
    var done = batch.items.filter(function (item) { return item.status === "done" && item.audit; });
    if (!done.length) return;
    var head = ["image", "status", "class", "severity", "reason", "score", "x1", "y1", "x2", "y2"];
    var lines = [head.join(",")];
    done.forEach(function (item) {
      var a = item.audit;
      if (!a.findings.length) {
        lines.push([item.name, a.status, a.people ? "Person" : "", "", a.people ? "person in photo x" + a.people : "", "", "", "", "", ""].map(csvCell).join(","));
      }
      a.findings.forEach(function (f) {
        lines.push([item.name, a.status, f.name, f.severity, f.reason, f.det.score.toFixed(4)]
          .concat(f.det.box.map(function (v) { return Math.round(v); })).map(csvCell).join(","));
      });
    });
    var stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    // BOM so Excel reads accents and Chinese labels correctly.
    download("vestra-audit-" + stamp + ".csv", "\ufeff" + lines.join("\n"), "text/csv;charset=utf-8");
  }

  function exportBatch(format) {
    var done = batch.items.filter(function (item) { return item.status === "done"; });
    if (!done.length) return;
    var stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    if (format === "json") {
      download("vestra-batch-" + stamp + ".json", JSON.stringify({
        mode: state.mode,
        generated: new Date().toISOString(),
        images: done.map(function (item) {
          return {
            name: item.name, width: item.width, height: item.height,
            latency_ms: item.ms, detections: item.detections,
          };
        }),
      }, null, 2), "application/json");
    } else {
      var rows = [];
      done.forEach(function (item) {
        item.detections.forEach(function (det) { rows.push({ image: item.name, det: det }); });
      });
      download("vestra-batch-" + stamp + ".csv", detectionsToCsv(rows), "text/csv;charset=utf-8");
    }
  }

  // ------------------------------------------------------------ history
  var HISTORY_DB = "vestra-history";
  var HISTORY_STORE = "uploads";
  var HISTORY_LIMIT = 24;
  var historyDB = null;

  function openHistoryDB() {
    return new Promise(function (resolve, reject) {
      if (!("indexedDB" in window)) { reject(new Error("indexedDB unavailable")); return; }
      var request = indexedDB.open(HISTORY_DB, 1);
      request.onupgradeneeded = function () { request.result.createObjectStore(HISTORY_STORE, { keyPath: "id" }); };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  function historyRequest(mode, action) {
    return new Promise(function (resolve, reject) {
      if (!historyDB) { reject(new Error("no history db")); return; }
      var tx = historyDB.transaction(HISTORY_STORE, mode);
      var request = action(tx.objectStore(HISTORY_STORE));
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  async function loadHistory() {
    try {
      historyDB = await openHistoryDB();
      var rows = await historyRequest("readonly", function (store) { return store.getAll(); });
      state.history = (rows || []).sort(function (a, b) { return b.ts - a.ts; });
      state.storageOk = true;
    } catch (error) {
      historyDB = null;
      state.storageOk = false;
      state.history = state.history || [];
    }
    renderHistory();
  }

  function downscale(image, max) {
    max = max || 720;
    var scale = Math.min(1, max / Math.max(image.width, image.height));
    var canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return new Promise(function (resolve) { canvas.toBlob(function (blob) { resolve(blob); }, "image/jpeg", 0.82); });
  }

  async function archiveUpload(image, name) {
    try {
      var blob = await downscale(image);
      var record = {
        id: Date.now() + "-" + Math.random().toString(36).slice(2, 8),
        ts: Date.now(),
        blob: blob,
        name: name || "upload",
        detections: state.detections.map(function (det) {
          return { box: det.box, score: det.score, cls: det.cls };
        }),
        mode: state.mode,
        latency: state.elapsed,
      };
      state.history.unshift(record);
      if (state.history.length > HISTORY_LIMIT) {
        var removed = state.history.splice(HISTORY_LIMIT);
        if (historyDB) {
          for (var i = 0; i < removed.length; i += 1) {
            try { await historyRequest("readwrite", function (store) { return store.delete(removed[i].id); }); }
            catch (error) { /* best effort */ }
          }
        }
      }
      if (historyDB) {
        await historyRequest("readwrite", function (store) { return store.put(record); });
      } else {
        state.storageOk = false;
      }
    } catch (error) {
      console.warn("history write failed", error);
      state.storageOk = false;
    }
    renderHistory();
  }

  function renderHistory() {
    if (!el.historyGrid) return;
    state.historyUrls.forEach(function (url) { URL.revokeObjectURL(url); });
    state.historyUrls = [];
    el.historyGrid.innerHTML = "";
    el.historyEmpty.style.display = state.history.length ? "none" : "block";
    el.historyNote.textContent = state.storageOk ? "" : t("history.degraded");
    el.historyClear.disabled = state.history.length === 0;

    state.history.forEach(function (record) {
      var url = URL.createObjectURL(record.blob);
      state.historyUrls.push(url);
      var card = document.createElement("article");
      card.className = "history-card";
      var count = record.detections.length;
      card.innerHTML =
        '<button class="history-open" type="button" title="' + t("history.reopen") + '">' +
        '<img src="' + url + '" alt="" loading="lazy" /></button>' +
        '<div class="history-meta"><span>' + count + " " + t("history.objects") + "</span>" +
        "<span>" + formatTime(record.ts) + "</span>" +
        '<button class="history-delete" type="button" aria-label="' + t("history.delete") + '">×</button></div>';

      card.querySelector(".history-open").addEventListener("click", function () {
        switchTab("image");
        loadImage(url).then(function (image) {
          state.image = image;
          state.imageName = record.name || "upload";
          state.detections = record.detections;
          state.elapsed = record.latency || null;
          el.count.textContent = String(record.detections.length);
          el.latency.textContent = record.latency ? t("latency", { ms: record.latency.toFixed(1) }) : "—";
          el.empty.style.display = "none";
          drawScene();
          renderObjects(record.detections);
          renderInsight(record.detections);
          renderAnalytics(record.detections, null);
          updateHud();
          document.getElementById("studio").scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
      card.querySelector(".history-delete").addEventListener("click", async function () {
        state.history = state.history.filter(function (item) { return item.id !== record.id; });
        if (historyDB) {
          try { await historyRequest("readwrite", function (store) { return store.delete(record.id); }); }
          catch (error) { /* best effort */ }
        }
        renderHistory();
      });
      el.historyGrid.appendChild(card);
    });
  }

  async function clearHistory() {
    if (!state.history.length) return;
    if (!window.confirm(t("history.confirmClear"))) return;
    state.history = [];
    if (historyDB) {
      try { await historyRequest("readwrite", function (store) { return store.clear(); }); }
      catch (error) { /* best effort */ }
    }
    renderHistory();
  }

  // -------------------------------------------------------------- samples
  async function buildSamples() {
    try {
      var response = await fetch("assets/samples.json");
      state.samples = await response.json();
      renderSamples();
    } catch (error) {
      console.warn("samples failed", error);
    }
  }

  function renderSamples() {
    if (!el.samples) return;
    el.samples.innerHTML = "";
    state.samples.forEach(function (item) {
      var name = (t("samples") && t("samples")[item.file]) || item.name;
      var button = document.createElement("button");
      button.type = "button";
      button.className = "sample";
      button.title = name;
      button.setAttribute("aria-label", name);
      var img = document.createElement("img");
      img.src = "assets/samples/" + item.file;
      img.alt = name;
      img.loading = "lazy";
      button.appendChild(img);
      button.addEventListener("click", async function () {
        el.samples.querySelectorAll(".sample").forEach(function (node) { node.classList.remove("active"); });
        button.classList.add("active");
        var image = await loadImage(img.src);
        state.imageName = item.file;
        state.image = image;
        await runImage(image);
      });
      el.samples.appendChild(button);
    });
  }

  // --------------------------------------------------------------- events
  function bindEvents() {
    document.querySelectorAll(".tab").forEach(function (node) {
      node.addEventListener("click", function () { switchTab(node.dataset.tab); });
    });

    el.file.addEventListener("change", async function (event) {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      var url = URL.createObjectURL(file);
      try {
        var image = await loadImage(url);
        state.imageName = file.name;
        state.image = image;
        el.samples.querySelectorAll(".sample").forEach(function (node) { node.classList.remove("active"); });
        await runImage(image);
        await archiveUpload(image, file.name);
      } finally {
        URL.revokeObjectURL(url);
        el.file.value = "";
      }
    });

    ["dragenter", "dragover"].forEach(function (name) {
      el.dropzone.addEventListener(name, function (event) {
        event.preventDefault();
        el.dropzone.classList.add("drag");
      });
    });
    ["dragleave", "drop"].forEach(function (name) {
      el.dropzone.addEventListener(name, function (event) {
        event.preventDefault();
        el.dropzone.classList.remove("drag");
      });
    });
    el.dropzone.addEventListener("drop", async function (event) {
      var file = event.dataTransfer.files && event.dataTransfer.files[0];
      if (!file) return;
      var image = await loadImage(URL.createObjectURL(file));
      state.imageName = file.name;
      state.image = image;
      await runImage(image);
      await archiveUpload(image, file.name);
    });

    var timer = null;
    el.conf.addEventListener("input", function () {
      el.confValue.textContent = parseFloat(el.conf.value).toFixed(2);
      if (!state.image || state.tab !== "image") return;
      clearTimeout(timer);
      timer = setTimeout(function () { runImage(state.image, { cache: false }); }, 120);
    });

    el.mode.addEventListener("click", function () { if (state.mode === "fast") loadFullModel(); });
    el.historyClear.addEventListener("click", clearHistory);
    el.langToggle.addEventListener("click", function () {
      state.lang = state.lang === "en" ? "zh" : "en";
      applyLanguage();
    });

    el.exportJson.addEventListener("click", function () { exportCurrent("json"); });
    el.exportCsv.addEventListener("click", function () { exportCurrent("csv"); });

    // live
    el.liveCamera.addEventListener("click", function () { startLive("camera"); });
    el.liveClip.addEventListener("click", function () { startLive("clip"); });
    el.liveStop.addEventListener("click", stopLive);
    el.liveSize.addEventListener("change", function () {
      live.size = parseInt(el.liveSize.value, 10) || 480;
    });
    el.liveTrack.addEventListener("change", function () {
      if (!el.liveTrack.checked) {
        live.tracker.reset();
        live.smooth.clear();
      }
    });

    // batch
    el.batchFiles.addEventListener("change", function (event) {
      addBatchFiles(event.target.files || []);
      el.batchFiles.value = "";
    });
    ["dragenter", "dragover"].forEach(function (name) {
      el.batchDrop.addEventListener(name, function (event) {
        event.preventDefault();
        el.batchDrop.classList.add("drag");
      });
    });
    ["dragleave", "drop"].forEach(function (name) {
      el.batchDrop.addEventListener(name, function (event) {
        event.preventDefault();
        el.batchDrop.classList.remove("drag");
      });
    });
    el.batchDrop.addEventListener("drop", function (event) {
      addBatchFiles(event.dataTransfer.files || []);
    });
    el.batchRun.addEventListener("click", runBatch);
    el.batchCsv.addEventListener("click", function () { exportBatch("csv"); });
    el.batchJson.addEventListener("click", function () { exportBatch("json"); });
    if (el.batchAudit) el.batchAudit.addEventListener("change", function () { renderBatch(); });
    if (el.batchAuditCsv) el.batchAuditCsv.addEventListener("click", exportAudit);
    el.batchClear.addEventListener("click", function () {
      batch.items.forEach(function (item) { URL.revokeObjectURL(item.url); });
      batch.items = [];
      renderBatch();
    });

    window.addEventListener("beforeunload", stopLive);
  }

  // ----------------------------------------------------------------- boot
  function boot() {
    bindRefs();
    bindEvents();
    applyLanguage();
    renderAnalytics([], null);
    buildSamples();
    loadHistory();
    initModel();
    switchTab("image");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();