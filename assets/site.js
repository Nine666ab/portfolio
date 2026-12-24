(function () {
  "use strict";

  var works = window.PORTFOLIO_WORKS || [];
  var CATS = [
    { key: "all", label: "全部" },
    { key: "video", label: "影片" },
    { key: "lazy", label: "居家" },
    { key: "model", label: "模特" },
    { key: "detail", label: "电商" },
    { key: "store", label: "门店" },
    { key: "pattern", label: "图案" }
  ];
  var RATIO = { r169: 16 / 9, r916: 9 / 16, r34: 3 / 4, r43: 4 / 3, r32: 3 / 2, r11: 1, rwide: 21 / 6 };

  var grid = document.getElementById("grid");
  var filters = document.getElementById("filters");
  var masthead = document.getElementById("masthead");
  var modal = document.getElementById("modal");
  var stage = document.getElementById("modalStage");
  var mNo = document.getElementById("modalNo");
  var mTitle = document.getElementById("modalTitle");
  var mDesc = document.getElementById("modalDesc");
  var mSpec = document.getElementById("modalSpec");
  var mPrev = document.getElementById("modalPrev");
  var mNext = document.getElementById("modalNext");
  var mClose = document.getElementById("modalClose");
  var progressEl = document.getElementById("progress");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealer = (!reduce && "IntersectionObserver" in window)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add("in");
          revealer.unobserve(en.target);
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 })
    : null;

  var active = "all";
  var view = works.slice();
  var cursor = 0;
  var lastFocus = null;

  function count(key) {
    if (key === "all") return works.length;
    return works.filter(function (w) { return w.cat === key; }).length;
  }

  function buildFilters() {
    CATS.forEach(function (cat) {
      var c = count(cat.key);
      if (cat.key !== "all" && !c) return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (cat.key === active ? " is-active" : "");
      b.dataset.cat = cat.key;
      b.innerHTML = cat.label + "<span>" + String(c).padStart(2, "0") + "</span>";
      b.addEventListener("click", function () { setFilter(cat.key); });
      filters.appendChild(b);
    });
    var meta = document.createElement("span");
    meta.className = "count";
    meta.id = "filtersCount";
    filters.appendChild(meta);
  }

  function syncCount() {
    var el = document.getElementById("filtersCount");
    if (el) el.textContent = String(view.length).padStart(2, "0") + " 件作品";
  }

  function setFilter(key) {
    if (key === active) return;
    active = key;
    Array.prototype.forEach.call(filters.querySelectorAll(".chip"), function (chip) {
      chip.classList.toggle("is-active", chip.dataset.cat === key);
    });
    render();
  }

  function render() {
    view = active === "all" ? works.slice() : works.filter(function (w) { return w.cat === active; });
    grid.replaceChildren();
    view.forEach(function (work, i) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "card";
      // 极端比例的图需要单独布局：围挡类超宽图跨两列保持原比例，长图卡片显示顶部
      if (work.ratio === "rwide") card.className += " card-wide";
      if (work.tall) card.className += " card-tall";
      card.style.transitionDelay = Math.min(i, 10) * 38 + "ms";
      card.setAttribute("aria-label", (work.type === "video" ? "播放 " : "查看 ") + work.title);

      var media = document.createElement("span");
      media.className = "card-media";
      media.style.aspectRatio = String(RATIO[work.ratio] || 0.75);

      var img = document.createElement("img");
      img.src = work.poster || work.thumb || work.src;
      img.alt = work.title;
      img.loading = i < 4 ? "eager" : "lazy";
      img.fetchPriority = i < 3 ? "high" : "low";
      img.decoding = "async";
      if (img.complete && img.naturalWidth) img.className = "is-loaded";
      else img.addEventListener("load", function () { img.className = "is-loaded"; });
      media.appendChild(img);

      if (work.type === "video") {
        var tag = document.createElement("span");
        tag.className = "card-tag";
        tag.textContent = "▶ " + (work.dur || "PLAY");
        media.appendChild(tag);
      } else if (work.tall) {
        var tag2 = document.createElement("span");
        tag2.className = "card-tag";
        tag2.textContent = "长图";
        media.appendChild(tag2);
      }

      var meta = document.createElement("span");
      meta.className = "card-meta";
      var title = document.createElement("span");
      title.className = "card-title";
      title.textContent = work.title;
      var sub = document.createElement("span");
      sub.className = "card-sub";
      sub.textContent = work.type === "video" ? work.dur || "影片" : "影像";
      meta.appendChild(title);
      meta.appendChild(sub);

      card.appendChild(media);
      card.appendChild(meta);
      card.addEventListener("click", function () { open(i, card); });
      grid.appendChild(card);
      if (revealer) revealer.observe(card); else card.classList.add("in");
    });
    syncCount();
  }

  function open(index, trigger) {
    lastFocus = trigger || null;
    cursor = (index + view.length) % view.length;
    paint();
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    mClose.focus();
  }

  function paint() {
    var work = view[cursor];
    if (!work) return;
    stage.replaceChildren();
    if (work.type === "video") {
      var v = document.createElement("video");
      v.src = work.src;
      v.poster = work.poster;
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      v.setAttribute("playsinline", "");
      v.preload = "auto";
      stage.appendChild(v);
    } else {
      var img = document.createElement("img");
      img.src = work.src;
      img.alt = work.title;
      stage.appendChild(img);
    }
    mNo.textContent = String(cursor + 1).padStart(2, "0") + " / " + String(view.length).padStart(2, "0");
    mTitle.textContent = work.title;
    mDesc.textContent = work.desc || "";
    var spec = [work.type === "video" ? "影片" : "静态影像"];
    if (work.dur) spec.push(work.dur);
    if (work.meta) spec.push(work.meta);
    if (mSpec) mSpec.textContent = spec.join("  ·  ");
  }

  function step(delta) {
    cursor = (cursor + delta + view.length) % view.length;
    stage.replaceChildren();
    paint();
  }

  function close() {
    if (!modal.classList.contains("open")) return;
    var v = stage.querySelector("video");
    if (v) v.pause();
    modal.classList.remove("open");
    stage.replaceChildren();
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  mClose.addEventListener("click", close);
  mPrev.addEventListener("click", function () { step(-1); });
  mNext.addEventListener("click", function () { step(1); });
  modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
  document.addEventListener("keydown", function (e) {
    if (!modal.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  var touchX = null;
  stage.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
    touchX = null;
  }, { passive: true });

  var ticking = false;
  function updateScrollUI() {
    if (masthead) masthead.classList.toggle("is-scrolled", window.scrollY > 8);
    if (progressEl) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? window.scrollY / h : 0;
      progressEl.style.transform = "scaleX(" + Math.max(0, Math.min(1, p)).toFixed(4) + ")";
    }
    ticking = false;
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateScrollUI);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  buildFilters();
  render();
})();
