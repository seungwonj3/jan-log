// 잔로그 기능 전체
// 시음 기록은 이 브라우저의 localStorage("janlog.notes.v1")에 저장됩니다.
{
  const D = Array.isArray(window.DRINKS) ? window.DRINKS : [];
  const KEY = "janlog.notes.v1";

  const CATS = [
    { k: "all", n: "모든 종류" },
    { k: "trad", n: "전통주", c: "#2f8a4a" },
    { k: "soju", n: "소주·백주", c: "#3e9b5a" },
    { k: "sake", n: "사케·황주", c: "#7d8fbf" },
    { k: "whisky", n: "위스키", c: "#c98a2e" },
    { k: "wine", n: "와인", c: "#a52440" },
    { k: "beer", n: "맥주·사이더", c: "#e8b923" },
    { k: "brandy", n: "브랜디", c: "#8a5a34" },
    { k: "spirit", n: "진·보드카·럼·아가베", c: "#5fb3ad" },
    { k: "liqueur", n: "리큐르", c: "#c2577a" }
  ];
  const REGIONS = [
    { k: "all", n: "모든 지역" },
    { k: "kr", n: "한국" },
    { k: "asia", n: "아시아" },
    { k: "europe", n: "유럽" },
    { k: "america", n: "아메리카" },
    { k: "etc", n: "오세아니아·아프리카" }
  ];
  const TAGS = ["달콤", "새콤", "쌉쌀", "스모키", "과일향", "꽃향", "곡물향", "고소", "묵직", "깔끔", "탄산", "향신료"];

  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const byId = Object.fromEntries(D.map(d => [d.id, d]));
  const catOf = k => CATS.find(c => c.k === k) || { n: "기타", c: "#999" };

  // ── 저장 ──
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(v) ? v.filter(n => n && typeof n.name === "string") : [];
    } catch (e) { return []; }
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(notes)); }
    catch (e) { toast("이 브라우저에서는 저장할 수 없어요. 백업 파일로 보관해 주세요."); }
  }
  function today() {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  }
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const findDrink = name => {
    const s = name.trim().toLowerCase();
    return D.find(d => d.name.toLowerCase() === s || d.en.toLowerCase() === s);
  };
  const noteDrink = n => (n.drinkId && byId[n.drinkId]) || null;
  const noteTags = n => (n.tags && n.tags.length ? n.tags : (noteDrink(n)?.tags || []));
  // 별점은 0.5 단위(예: 3.5). 반 별은 CSS(.half)로 왼쪽 절반만 금색으로 칠합니다.
  const starCls = (i, r) => (r >= i ? "on" : r >= i - 0.5 ? "half" : "");
  const stars = r => `<span class="sv" role="img" aria-label="${r || 0}점">${[1, 2, 3, 4, 5].map(i =>
    `<span class="s ${starCls(i, r || 0)}">★</span>`).join("")}</span>`;

  // ── 나라 (data/countries.js) ──
  // 기록에는 나라 이름 대신 ISO 숫자 코드("392" 같은)를 저장합니다.
  const COUNTRY_LIST = Array.isArray(window.COUNTRIES) ? window.COUNTRIES : [];
  const NAME = Object.fromEntries(COUNTRY_LIST);
  const CODE_BY_NAME = { ...Object.fromEntries(COUNTRY_LIST.map(([c, n]) => [n, c])), ...(window.COUNTRY_ALIASES || {}) };
  const codeFromName = s => CODE_BY_NAME[String(s ?? "").trim()] || null;
  const drankIn = n => (n.drankIn && NAME[n.drankIn] ? n.drankIn : null);
  const placeText = n => [n.city, drankIn(n) && NAME[n.drankIn]].filter(Boolean).join(", ");
  // ── 브랜드 (data/brands.js) ──
  // 띄어쓰기·대소문자·악센트·기호를 빼고 비교해서 "참이슬후레쉬", "Moet" 같이 써도 찾습니다.
  const keyOf = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[\s'’.\-&·()!]/g, "");
  const BR = (Array.isArray(window.BRANDS) ? window.BRANDS : []).filter(b => NAME[b[3]]).map(([n, en, al, c, where, type, abv, id]) => ({
    n, en, c, where, type, abv, id: byId[id] ? id : null,
    keys: [...new Set([n, en, ...String(al || "").split("|")].map(keyOf).filter(Boolean))]
  }));
  // 이름이 딱 맞는 브랜드 (여러 브랜드가 같이 쓰는 이름, 예: "참이슬"은 하나로 정하지 않음)
  const BRAND_BY_KEY = {};
  BR.forEach(b => b.keys.forEach(k => (BRAND_BY_KEY[k] ||= []).push(b)));
  const findBrand = name => {
    const k = keyOf(name), l = BRAND_BY_KEY[k];
    if (!l) return null;
    return l.find(b => keyOf(b.n) === k) || (new Set(l).size === 1 ? l[0] : null); // 제품 이름 그대로면 그 제품
  };
  const brandPlace = b => (/^(스코틀랜드|북아일랜드)/.test(b.where) ? b.where : [NAME[b.c], b.where].filter(Boolean).join(" "));
  const noteBrand = n => findBrand(n.name);
  // 술의 나라: 브랜드 목록 → 도감 → 직접 고른 나라 순서로 찾습니다
  const originText = n => { const b = noteBrand(n); return b ? brandPlace(b) : noteDrink(n)?.country || (n.origin && NAME[n.origin]) || ""; };
  const originKey = n => originText(n).split(" ")[0] || null;
  const byNewest = (a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0);

  let notes = load();
  const view = { cat: "all", region: "all", q: "" };
  const form = { id: null, rating: 0, tags: new Set() };

  // ── 알림 (되돌리기 포함) ──
  let toastTimer;
  function toast(msg, undo) {
    const el = $("#toast");
    el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">되돌리기</button>' : ""}`;
    el.hidden = false;
    if (undo) el.querySelector("button").onclick = () => { undo(); el.hidden = true; };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 5000);
  }

  // ── 도감 ──
  function triedInfo(id) {
    const mine = notes.filter(n => n.drinkId === id);
    if (!mine.length) return null;
    const avg = mine.reduce((s, n) => s + (n.rating || 0), 0) / mine.length;
    return { count: mine.length, avg };
  }
  function card(d, extra = "") {
    const t = triedInfo(d.id);
    const c = catOf(d.cat);
    return `<button class="card" type="button" data-id="${esc(d.id)}">
      ${t ? `<span class="tried">마셔봄 ★${t.avg.toFixed(1)}</span>` : ""}
      <h3>${esc(d.name)}</h3>
      <span class="en">${esc(d.en)}</span>
      <span class="meta"><span><i class="cat-dot" style="background:${c.c}"></i>${esc(c.n)}</span><span>${esc(d.country)}</span><span class="abv">${esc(d.abv)}</span></span>
      <span class="tags">${d.tags.map(x => `<span class="tag">${esc(x)}</span>`).join("")}</span>
      ${extra}
    </button>`;
  }
  function renderChips() {
    $("#cat-chips").innerHTML = CATS.map(c => `<button type="button" class="chip" data-cat="${c.k}" aria-pressed="${view.cat === c.k}">${esc(c.n)}</button>`).join("");
    $("#region-chips").innerHTML = REGIONS.map(r => `<button type="button" class="chip" data-region="${r.k}" aria-pressed="${view.region === r.k}">${esc(r.n)}</button>`).join("");
  }
  function renderDogam() {
    const q = view.q.trim().toLowerCase();
    const list = D.filter(d =>
      (view.cat === "all" || d.cat === view.cat) &&
      (view.region === "all" || d.region === view.region) &&
      (!q || [d.name, d.en, d.country, d.base, d.taste, d.pair, ...d.tags].join(" ").toLowerCase().includes(q))
    );
    // 나라나 도시를 검색하면 "○○에 가면 꼭 마셔봐야 할 술"을 위에 같이 보여줍니다
    $("#dogam-trip").innerHTML = q ? findTrip(q).slice(0, 1).map(mustCard).join("") : "";
    $("#dogam-count").textContent = `${list.length}종`;
    $("#dogam-grid").innerHTML = list.length
      ? list.map(d => card(d)).join("")
      : `<p class="empty">조건에 맞는 술이 없어요. 검색어나 필터를 바꿔 보세요.</p>`;
  }

  // ── 상세 창 ──
  function openDetail(id) {
    const d = byId[id];
    if (!d) return;
    const mine = notes.filter(n => n.drinkId === id).sort((a, b) => b.date.localeCompare(a.date));
    $("#detail-body").innerHTML = `
      <div class="d-head">
        <h2>${esc(d.name)}</h2><div class="en">${esc(d.en)} · ${esc(d.country)}</div>
        <button class="d-close" type="button" aria-label="닫기">✕</button>
      </div>
      <div class="d-body">
        <dl>
          <dt>종류</dt><dd>${esc(catOf(d.cat).n)}</dd>
          <dt>도수</dt><dd>${esc(d.abv)}</dd>
          <dt>원료</dt><dd>${esc(d.base)}</dd>
          <dt>맛</dt><dd>${esc(d.taste)}</dd>
          <dt>안주</dt><dd>${esc(d.pair)}</dd>
        </dl>
        <div class="tags">${d.tags.map(x => `<span class="tag">${esc(x)}</span>`).join("")}</div>
        ${mine.length ? `<div class="d-notes"><h3>내 기록 ${mine.length}잔</h3><ul>${mine.map(n =>
          `<li>${esc(n.date)} <span style="color:var(--gold)">${stars(n.rating || 0)}</span> ${esc(n.memo || "")}</li>`).join("")}</ul></div>` : ""}
        <div class="actions"><button class="btn green" type="button" id="d-add">이 술 기록하기</button></div>
      </div>`;
    const dlg = $("#detail");
    dlg.querySelector(".d-close").onclick = () => dlg.close();
    $("#d-add").onclick = () => { dlg.close(); startNote(d.name); };
    dlg.showModal();
  }
  $("#detail").addEventListener("click", e => { if (e.target.id === "detail") e.target.close(); });

  // ── 시음 노트 입력 ──
  const hint = document.createElement("small");
  hint.id = "f-hint";
  $("#f-name").closest("label").append(hint);

  function renderForm() {
    renderStars();
    $("#f-tags").innerHTML = TAGS.map(t =>
      `<button type="button" class="chip" data-tag="${t}" aria-pressed="${form.tags.has(t)}">${t}</button>`).join("");
    renderHint();
    $("#form-title").textContent = form.id ? "기록 고치기" : "한 잔 기록하기";
    $("#f-save").textContent = form.id ? "고친 내용 저장" : "저장";
    $("#f-cancel").hidden = !form.id;
  }
  // 술 이름을 쓰면 도감과 브랜드 목록에서 찾아 술의 나라를 자동으로 보여줍니다.
  // 둘 다 없는 술이면 "술의 나라"를 직접 고르는 칸이 나옵니다.
  const brandLine = b => [brandPlace(b) + " 술", b.type, b.abv].filter(Boolean).join(" · ");
  function renderHint() {
    const name = $("#f-name").value.trim();
    const d = findDrink(name), b = !d && findBrand(name);
    hint.textContent = d ? `${d.country} 술 · ${d.abv} · ${d.taste}`
      : b ? brandLine(b)
      : name && suggest(name).length ? "아래 목록에서 고르면 나라가 자동으로 채워져요." : "";
    $("#origin-row").hidden = !name || !!d || !!b;
  }

  // ── 술 이름 자동 완성 ──
  // 도감 술과 브랜드를 함께 찾습니다. 이름 앞부분이 맞으면 먼저, 중간에 들어 있어도 보여줍니다.
  const SUG_ITEMS = [
    ...D.map(d => ({ label: d.name, sub: [d.country, d.abv].filter(Boolean).join(" · "), keys: [keyOf(d.name), keyOf(d.en)] })),
    ...BR.map(b => ({ label: b.n, sub: brandLine(b).replace(" 술 · ", " · "), keys: b.keys }))
  ];
  function suggest(q) {
    const k = keyOf(q);
    if (!k) return [];
    const out = [];
    for (const it of SUG_ITEMS) {
      const main = it.keys[0];
      const rank = main === k ? 0 : main.startsWith(k) ? 1 : it.keys.some(x => x.startsWith(k)) ? 2 : it.keys.some(x => x.includes(k)) ? 3 : -1;
      if (rank >= 0) out.push({ it, rank });
    }
    return out.sort((a, b) => a.rank - b.rank).slice(0, 8).map(x => x.it);
  }
  const sug = { list: [], at: -1 };
  function showSug() {
    const el = $("#name-sug"), inp = $("#f-name");
    const q = inp.value.trim();
    // 이름을 끝까지 정확히 썼으면 목록을 닫고, "후레쉬"처럼 일부만 썼으면 전체 이름을 보여줍니다
    const exact = findDrink(q) || findBrand(q);
    const found = q ? suggest(q) : [];
    sug.list = exact && keyOf(exact.name || exact.n) === keyOf(q) && found.length < 2 ? [] : found;
    sug.at = -1;
    el.hidden = !sug.list.length;
    inp.setAttribute("aria-expanded", String(!el.hidden));
    inp.removeAttribute("aria-activedescendant");
    el.innerHTML = sug.list.map((it, i) =>
      `<li role="option" id="sug-${i}" data-i="${i}" aria-selected="false"><b>${esc(it.label)}</b><small>${esc(it.sub)}</small></li>`).join("");
  }
  function hideSug() { $("#name-sug").hidden = true; $("#f-name").setAttribute("aria-expanded", "false"); sug.list = []; }
  function pickSug(i) {
    const it = sug.list[i];
    if (!it) return;
    $("#f-name").value = sug.picked = it.label;
    hideSug(); renderHint();
  }
  $("#f-name").addEventListener("input", showSug);
  $("#f-name").addEventListener("focus", () => { if ($("#f-name").value !== sug.picked) showSug(); });
  $("#f-name").addEventListener("blur", () => setTimeout(hideSug, 150));
  $("#f-name").addEventListener("keydown", e => {
    if ($("#name-sug").hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = sug.list.length;
      // -1(입력칸) → 0 … n-1 → 다시 -1 로 돌아갑니다
      sug.at = ((sug.at + 1 + (e.key === "ArrowDown" ? 1 : -1) + n + 1) % (n + 1)) - 1;
      document.querySelectorAll("#name-sug li").forEach((li, i) => li.setAttribute("aria-selected", String(i === sug.at)));
      if (sug.at >= 0) { $("#f-name").setAttribute("aria-activedescendant", "sug-" + sug.at); $("#sug-" + sug.at).scrollIntoView({ block: "nearest" }); }
      else $("#f-name").removeAttribute("aria-activedescendant");
    } else if (e.key === "Enter" && sug.at >= 0) { e.preventDefault(); pickSug(sug.at); }
    else if (e.key === "Escape") hideSug();
  });
  $("#name-sug").addEventListener("mousedown", e => e.preventDefault()); // 고르기 전에 입력칸이 닫히지 않게
  $("#name-sug").addEventListener("click", e => { const li = e.target.closest("li"); if (li) pickSug(+li.dataset.i); });
  // 여행 중엔 같은 나라에서 여러 잔 마시니까, 바로 전에 쓴 기록의 나라로 미리 채웁니다.
  // 처음 쓰는 기록이면 한국으로 채웁니다. 도시도 같은 나라일 때만 이어서 채웁니다.
  const lastWritten = () => notes.filter(drankIn).sort((a, b) => (b.created || 0) - (a.created || 0))[0];
  function resetForm(country) {
    form.id = null; form.rating = 0; form.tags = new Set();
    $("#note-form").reset();
    $("#f-date").value = today();
    const last = lastWritten();
    const code = country || (last ? last.drankIn : "410");
    $("#f-country").value = NAME[code] || "";
    $("#f-city").value = last && last.drankIn === code ? last.city || "" : "";
    renderForm();
  }
  function startNote(name = "", country) {
    resetForm(country);
    $("#f-name").value = name;
    renderForm();
    location.hash = "#notes";
    setTimeout(() => (name ? $("#f-stars") : $("#f-name")).focus(), 50);
  }
  function editNote(id) {
    const n = notes.find(x => x.id === id);
    if (!n) return;
    if (location.hash !== "#notes") location.hash = "#notes";
    form.id = id; form.rating = n.rating || 0; form.tags = new Set(n.tags || []);
    $("#f-name").value = n.name; $("#f-date").value = n.date;
    $("#f-country").value = NAME[n.drankIn] || ""; $("#f-city").value = n.city || "";
    $("#f-origin").value = NAME[n.origin] || "";
    $("#f-place").value = n.place || ""; $("#f-memo").value = n.memo || "";
    renderForm();
    setTimeout(() => { $("#note-form").scrollIntoView({ block: "start" }); $("#f-name").focus(); }, 50);
  }

  // 별점 입력 (0.5 단위). 반 개를 고르는 방법이 세 가지입니다.
  //  1) 별을 한 번 더 누르기: 4점인 상태에서 넷째 별을 또 누르면 3.5 ↔ 4로 바뀜 (가장 쉬움)
  //  2) 별의 왼쪽 절반 누르기: 처음부터 3.5
  //  3) 별 위를 손가락/마우스로 밀기: 지나가는 대로 0.5씩
  // 키보드는 ←→로 0.5씩, 0~5 숫자키로 바로.
  function renderStars() {
    const box = $("#f-stars"), r = form.rating;
    box.innerHTML = [1, 2, 3, 4, 5].map(i =>
      `<span class="star ${starCls(i, r)}" data-r="${i}" aria-hidden="true">★</span>`).join("") +
      `<span class="star-val" aria-hidden="true">${r ? `<b>${r.toFixed(1)}</b>점` : ""}</span>`;
    box.setAttribute("aria-valuenow", r);
    box.setAttribute("aria-valuetext", r ? `${r}점` : "선택 안 함");
  }
  function setRating(r) {
    r = Math.min(5, Math.max(0, r));
    if (r === form.rating) return;
    form.rating = r;
    renderStars();
  }
  // 손가락/마우스 위치 → 몇 점인지 (별 사이 틈도 가까운 쪽으로)
  function starAt(x) {
    const list = [...$("#f-stars").querySelectorAll(".star")];
    for (const s of list) {
      const b = s.getBoundingClientRect();
      if (x <= b.right + 2) return +s.dataset.r - (x < b.left + b.width / 2 ? 0.5 : 0);
    }
    return 5;
  }
  let drag = null;
  $("#f-stars").addEventListener("pointerdown", e => {
    if (!e.target.closest(".star") || e.button > 0) return;
    drag = { x: e.clientX, moved: false, star: +e.target.closest(".star").dataset.r, before: form.rating };
    $("#f-stars").setPointerCapture(e.pointerId);
  });
  $("#f-stars").addEventListener("pointermove", e => {
    if (!drag) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x) < 8) return;
    drag.moved = true;
    setRating(Math.max(0.5, starAt(e.clientX)));
  });
  const endDrag = e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved || e.type === "pointercancel") return;
    const i = d.star;
    // 이미 이 별까지 채워져 있으면(4 또는 3.5) 한 번 더 누를 때 반 개 ↔ 한 개
    if (d.before === i) setRating(i - 0.5);
    else if (d.before === i - 0.5) setRating(i);
    else setRating(starAt(e.clientX));
  };
  $("#f-stars").addEventListener("pointerup", endDrag);
  $("#f-stars").addEventListener("pointercancel", endDrag);
  $("#f-stars").addEventListener("keydown", e => {
    const step = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5 }[e.key];
    if (step) setRating(form.rating + step);
    else if (e.key === "Home") setRating(0);
    else if (e.key === "End") setRating(5);
    else if (/^[0-5]$/.test(e.key)) setRating(+e.key);
    else return;
    e.preventDefault();
  });
  $("#f-tags").addEventListener("click", e => {
    const b = e.target.closest(".chip");
    if (!b) return;
    const t = b.dataset.tag;
    form.tags.has(t) ? form.tags.delete(t) : form.tags.add(t);
    b.setAttribute("aria-pressed", form.tags.has(t));
  });
  $("#f-name").addEventListener("input", renderHint);
  $("#f-cancel").addEventListener("click", () => resetForm());

  $("#note-form").addEventListener("submit", e => {
    e.preventDefault();
    const name = $("#f-name").value.trim();
    if (!name) return;
    if (!form.rating) { toast("별점을 골라 주세요."); $("#f-stars").focus(); return; }
    const d = findDrink(name);
    const countryIn = $("#f-country").value.trim();
    const drank = codeFromName(countryIn);
    if (countryIn && !drank) { toast("마신 나라는 목록에 있는 이름으로 골라 주세요."); $("#f-country").focus(); return; }
    const b = !d && findBrand(name);
    const originIn = d || b ? "" : $("#f-origin").value.trim();
    const origin = codeFromName(originIn);
    if (originIn && !origin) { toast("술의 나라는 목록에 있는 이름으로 골라 주세요."); $("#f-origin").focus(); return; }
    const data = {
      name: d ? d.name : b ? b.n : name,
      drinkId: d ? d.id : b ? b.id : null,
      date: $("#f-date").value || today(),
      drankIn: drank,
      city: $("#f-city").value.trim(),
      origin: b ? b.c : origin,
      place: $("#f-place").value.trim(),
      rating: form.rating,
      tags: [...form.tags],
      memo: $("#f-memo").value.trim()
    };
    if (form.id) {
      notes = notes.map(n => n.id === form.id ? { ...n, ...data, updated: Date.now() } : n);
      toast("기록을 고쳤어요.");
    } else {
      notes.push({ id: newId(), ...data, created: Date.now() });
      toast(`${data.name} 한 잔을 기록했어요.`);
    }
    persist(); resetForm(); refresh();
  });

  // ── 내 기록 목록 ──
  // 기록 한 건. 시음 노트 목록과 지도 아래 목록에서 같이 씁니다.
  function noteItem(n, canDelete = true) {
    const d = noteDrink(n);
    const where = [placeText(n), n.place].filter(Boolean).join(" · ");
    const from = originText(n);
    return `<li class="note">
      <div class="note-top"><h3>${esc(n.name)}</h3><span class="rate" aria-label="${n.rating}점">${stars(n.rating || 0)}</span></div>
      <span class="when">${esc(n.date)}${where ? " · " + esc(where) : ""}${drankIn(n) ? "" : ' · <span class="nocountry">마신 나라 미정</span>'}</span>
      ${(() => { const b = noteBrand(n), extra = b ? [b.type, b.abv].filter(Boolean).join(" · ") : d ? d.abv : ""; return from || extra ? `<span class="when">${[from && esc(from) + " 술", extra && esc(extra)].filter(Boolean).join(" · ")}</span>` : ""; })()}
      ${n.tags && n.tags.length ? `<div class="tags">${n.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>` : ""}
      ${n.memo ? `<p>${esc(n.memo)}</p>` : ""}
      <div class="btns"><button class="btn ghost" type="button" data-edit="${esc(n.id)}">고치기</button>${canDelete ? `<button class="btn danger" type="button" data-del="${esc(n.id)}">지우기</button>` : ""}</div>
    </li>`;
  }
  function renderNotes() {
    const q = $("#note-q").value.trim().toLowerCase();
    const list = notes
      .filter(n => !q || [n.name, n.place, n.city, NAME[n.drankIn], originText(n), n.memo, ...(n.tags || [])].join(" ").toLowerCase().includes(q))
      .sort(byNewest);
    $("#note-list").innerHTML = list.length ? list.map(n => noteItem(n)).join("")
      : `<li class="empty">${notes.length ? "검색에 맞는 기록이 없어요." : "아직 기록이 없어요. 왼쪽에서 첫 잔을 기록해 보세요."}</li>`;
  }
  $("#note-q").addEventListener("input", renderNotes);
  $("#note-list").addEventListener("click", e => {
    const ed = e.target.closest("[data-edit]");
    const del = e.target.closest("[data-del]");
    if (ed) editNote(ed.dataset.edit);
    if (del) {
      const id = del.dataset.del;
      const idx = notes.findIndex(n => n.id === id);
      if (idx < 0) return;
      const [gone] = notes.splice(idx, 1);
      if (form.id === id) resetForm();
      persist(); refresh();
      toast(`${gone.name} 기록을 지웠어요.`, () => { notes.splice(idx, 0, gone); persist(); refresh(); });
    }
  });

  // ── 백업 ──
  // 마지막 백업 시각과 "나중에" 누른 시각은 따로 저장합니다 (기록 형식은 그대로).
  const BKEY = "janlog.backup.v1";
  const NUDGE_DAYS = 14;
  const DAY = 864e5;
  function backupInfo() {
    try { const v = JSON.parse(localStorage.getItem(BKEY) || "{}"); return v && typeof v === "object" ? v : {}; }
    catch (e) { return {}; }
  }
  function saveBackupInfo(patch) {
    try { localStorage.setItem(BKEY, JSON.stringify({ ...backupInfo(), ...patch })); } catch (e) { /* 저장 못 해도 백업 자체는 됨 */ }
  }
  const dayText = t => { const d = new Date(t); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };
  function daysSince(t) { return t ? Math.floor((Date.now() - t) / DAY) : Infinity; }
  // 마지막 백업 뒤에 새로 쓰거나 고친 기록 수
  // (불러온 옛 기록은 시각이 예전이라, 백업 때의 기록 수와도 비교합니다)
  const changedSince = t => {
    if (!t) return notes.length;
    const byTime = notes.filter(n => Math.max(n.created || 0, n.updated || 0) > t).length;
    const count = backupInfo().count;
    return Math.max(byTime, Number.isFinite(count) ? Math.abs(notes.length - count) : 0);
  };

  function renderBackup() {
    const { at } = backupInfo();
    const el = $("#backup-stat");
    if (!notes.length) el.textContent = "아직 기록이 없어요.";
    else if (!at) el.textContent = `기록 ${notes.length}개 · 아직 백업한 적 없어요`;
    else {
      const ch = changedSince(at), d = daysSince(at);
      el.textContent = `기록 ${notes.length}개 · 마지막 백업 ${dayText(at)}${d ? ` (${d}일 전)` : " (오늘)"}` +
        (ch ? ` · 그 뒤 바뀐 기록 ${ch}개` : " · 모두 백업됨");
    }
  }
  // 홈 알림: 기록이 있는데 백업한 적이 없거나 14일이 지났고, 그 뒤 바뀐 기록이 있을 때
  function renderNudge() {
    const el = $("#backup-nudge");
    const { at, snooze } = backupInfo();
    const ch = changedSince(at);
    const show = notes.length > 0 && ch > 0 && daysSince(at) >= NUDGE_DAYS && daysSince(snooze) >= 7;
    el.hidden = !show;
    if (!show) return;
    el.innerHTML = `<p><b>기록 ${notes.length}개가 이 브라우저에만 있어요.</b> ${at ? `마지막 백업은 ${daysSince(at)}일 전이에요.` : "아직 한 번도 백업하지 않았어요."} 파일로 내려받아 두면 잃어버리지 않아요.</p>
      <div class="btns"><button class="btn green" type="button" data-backup>백업 내려받기</button><button class="btn ghost" type="button" data-later>나중에</button></div>`;
  }
  $("#backup-nudge").addEventListener("click", e => {
    if (e.target.closest("[data-backup]")) exportNotes();
    else if (e.target.closest("[data-later]")) { saveBackupInfo({ snooze: Date.now() }); renderNudge(); toast("일주일 뒤에 다시 알려드릴게요."); }
  });

  function exportNotes() {
    if (!notes.length) { toast("아직 백업할 기록이 없어요."); return; }
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `janlog-backup-${today()}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    saveBackupInfo({ at: Date.now(), count: notes.length });
    renderBackup(); renderNudge();
    toast(`기록 ${notes.length}개를 백업 파일로 내려받았어요.`);
  }
  $("#export").addEventListener("click", exportNotes);

  // 백업 파일 한 건을 검사해서, 쓸 수 있으면 깨끗한 기록으로, 아니면 null
  const str = (v, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const num = v => (Number.isFinite(+v) && +v > 0 ? +v : 0);
  function cleanNote(n) {
    if (!n || typeof n !== "object" || Array.isArray(n)) return null;
    const name = str(n.name, 200), date = str(n.date, 10);
    if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    return {
      id: str(n.id, 40) || newId(), name, drinkId: byId[n.drinkId] ? n.drinkId : null, date,
      drankIn: NAME[n.drankIn] ? n.drankIn : null, city: str(n.city, 100),
      origin: NAME[n.origin] ? n.origin : null, place: str(n.place, 200),
      rating: Math.round(Math.min(5, Math.max(0, +n.rating || 0)) * 2) / 2,
      tags: Array.isArray(n.tags) ? [...new Set(n.tags.filter(t => typeof t === "string" && t.trim()).map(t => t.trim().slice(0, 20)))].slice(0, 20) : [],
      memo: str(n.memo), created: num(n.created) || Date.now(), updated: num(n.updated) || num(n.created) || Date.now()
    };
  }
  // 같은 기록인지: id가 같거나, 술 이름·날짜·한 줄 평이 모두 같으면 같은 기록으로 봅니다
  const sig = n => `${n.name}|${n.date}|${n.memo || ""}`;
  let pendingImport = null;
  $("#import").addEventListener("change", async e => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    let data;
    try {
      if (f.size > 20e6) throw new Error("big");
      data = JSON.parse(await f.text());
    } catch (err) { toast("백업 파일을 읽지 못했어요. 잔로그에서 내려받은 .json 파일인지 확인해 주세요."); return; }
    const arr = Array.isArray(data) ? data : Array.isArray(data?.notes) ? data.notes : null;
    if (!arr) { toast("잔로그 백업 파일이 아니에요. 지금 기록은 그대로예요."); return; }
    const ids = new Set(notes.map(n => n.id)), sigs = new Set(notes.map(sig));
    let bad = 0, same = 0;
    const add = [];
    for (const raw of arr) {
      const n = cleanNote(raw);
      if (!n) { bad++; continue; }
      if (ids.has(n.id) || sigs.has(sig(n))) { same++; continue; }
      ids.add(n.id); sigs.add(sig(n)); add.push(n);
    }
    pendingImport = add;
    const li = (k, v) => `<li>${k} <b>${v}개</b></li>`;
    $("#import-body").innerHTML = `
      <p class="imp-safe">파일: ${esc(f.name)}</p>
      <ul class="imp-list">
        ${li("새로 더할 기록", add.length)}
        ${same ? li("이미 있어서 건너뛸 기록", same) : ""}
        ${bad ? li("이름이나 날짜가 없어 읽지 못한 기록", bad) : ""}
      </ul>
      <p class="imp-safe">지금 있는 기록 ${notes.length}개는 지우거나 바꾸지 않아요. 새 기록만 더해요.</p>
      <div class="actions">
        ${add.length ? `<button class="btn green" type="button" data-imp="ok">${add.length}개 더하기</button>` : ""}
        <button class="btn ghost" type="button" data-imp="no">${add.length ? "취소" : "닫기"}</button>
      </div>`;
    $("#import-dlg").showModal();
  });
  $("#import-dlg").addEventListener("click", e => {
    const b = e.target.closest("[data-imp]");
    if (!b && e.target !== e.currentTarget) return;
    const ok = b?.dataset.imp === "ok" && pendingImport?.length;
    $("#import-dlg").close();
    if (ok) {
      const added = pendingImport;
      notes.push(...added); persist(); refresh();
      toast(`기록 ${added.length}개를 더했어요.`, () => {
        const drop = new Set(added.map(n => n.id));
        notes = notes.filter(n => !drop.has(n.id)); persist(); refresh();
      });
    }
    pendingImport = null;
  });

  // ── 내 취향 ──
  function bars(rows) {
    const max = Math.max(1, ...rows.map(r => r[1]));
    return `<div class="bars">${rows.map(([label, n], i) =>
      `<div class="bar ${i === 0 ? "top" : ""}"><span>${esc(label)}</span><span class="track"><span class="fill" style="width:${(n / max) * 100}%;display:block"></span></span><span class="n">${n}</span></div>`).join("")}</div>`;
  }
  // 별점 4점 이상 준 술(없으면 전체)에서 맛 태그를 세어 취향 점수를 만듭니다
  function tasteScore() {
    const liked = notes.filter(n => n.rating >= 4);
    const base = liked.length ? liked : notes;
    const tagScore = {};
    base.forEach(n => noteTags(n).forEach(t => { tagScore[t] = (tagScore[t] || 0) + 1; }));
    return { liked, tagScore };
  }
  // 취향 맛이 겹치는, 아직 안 마셔본 도감 술
  function recommend(limit) {
    const { tagScore } = tasteScore();
    const tried = new Set(notes.map(n => n.drinkId).filter(Boolean));
    return D.filter(d => !tried.has(d.id))
      .map(d => ({ d, s: d.tags.reduce((s, t) => s + (tagScore[t] || 0), 0), hit: d.tags.filter(t => tagScore[t]) }))
      .filter(x => x.s > 0).sort((a, b) => b.s - a.s || b.hit.length - a.hit.length).slice(0, limit);
  }
  function renderTaste() {
    const el = $("#taste-body");
    if (!notes.length) {
      el.innerHTML = `<div class="empty"><p>기록이 쌓이면 어떤 술을 좋아하는지 여기서 알려드려요.</p><button class="btn green" type="button" id="taste-start">첫 잔 기록하기</button></div>`;
      $("#taste-start").onclick = () => startNote();
      return;
    }
    const { liked, tagScore } = tasteScore();
    const tagRows = Object.entries(tagScore).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const catCount = {};
    notes.forEach(n => { const k = catOf(noteDrink(n)?.cat).n; catCount[k] = (catCount[k] || 0) + 1; });
    const catRows = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
    const avg = notes.reduce((s, n) => s + (n.rating || 0), 0) / notes.length;
    const countries = new Set(notes.map(drankIn).filter(Boolean));
    const origins = new Set(notes.map(originKey).filter(Boolean));
    const tried = new Set(notes.map(n => n.drinkId).filter(Boolean));
    const top = tagRows.slice(0, 2).map(r => r[0]);

    const reco = recommend(6);

    el.innerHTML = `
      <p class="verdict">${top.length ? `${liked.length ? "높은 별점을 준 술" : "지금까지 마신 술"}에서 가장 많이 느낀 맛은 <em>${top.map(esc).join("</em>, <em>")}</em>이에요.` : "맛을 골라 기록하면 취향을 분석해 드려요."}</p>
      <div class="taste-top">
        <div class="big"><b>${notes.length}잔</b>기록</div>
        <div class="big"><b>★${avg.toFixed(1)}</b>평균 별점</div>
        <div class="big"><b>${countries.size}곳</b>마셔본 나라</div>
        <div class="big"><b>${origins.size}곳</b>술의 고향</div>
        <div class="big"><b>${Math.round((tried.size / Math.max(1, D.length)) * 100)}%</b>도감 달성 (${tried.size}/${D.length})</div>
      </div>
      <div class="taste-cols">
        <div><h2>좋아하는 맛</h2><p class="sub">${liked.length ? "별점 4점 이상 준 술 기준" : "아직 4점 이상이 없어 전체 기록 기준"}</p>${tagRows.length ? bars(tagRows) : '<p class="sub">맛 기록이 없어요.</p>'}</div>
        <div><h2>많이 마신 종류</h2><p class="sub">전체 기록 기준</p>${bars(catRows)}</div>
      </div>
      <div class="reco"><h2>다음에 마셔볼 술</h2><p class="sub" style="color:var(--soft)">좋아하는 맛이 겹치는, 아직 안 마셔본 술</p>
        ${reco.length ? `<div class="grid">${reco.map(x => card(x.d, `<span class="meta">겹치는 맛: ${esc(x.hit.join(", "))}</span>`)).join("")}</div>` : '<p class="sub">추천할 술을 찾지 못했어요. 맛을 골라 기록해 보세요.</p>'}
      </div>`;
  }

  // ── 나의 잔로그 지도 ──
  // 내가 술을 마신 나라(기록의 drankIn)만 칠합니다. 많이 마신 나라일수록 진합니다.
  // 지도 모양과 그리는 도구는 처음 지도 탭을 열 때 인터넷(jsdelivr)에서 받아옵니다.
  const LIBS = [
    "https://cdn.jsdelivr.net/npm/d3-array@3.2.4/dist/d3-array.min.js",
    "https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/dist/d3-geo.min.js",
    "https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js"
  ];
  const WORLD = "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json";
  const NONE = "none"; // 마신 나라를 정하지 않은 기록 모음
  const mapState = { sel: null, world: null, loading: null };

  // 나라 코드 → 그 나라에서 마신 기록들
  function notesByCountry() {
    const g = {};
    notes.forEach(n => { const k = drankIn(n) || NONE; (g[k] ||= []).push(n); });
    return g;
  }
  const level = c => (c >= 5 ? 3 : c >= 2 ? 2 : 1);
  function loadScript(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = fail;
      document.head.append(s);
    });
  }
  function loadWorld() {
    if (!mapState.loading) {
      mapState.loading = (async () => {
        for (const src of LIBS) await loadScript(src);
        const topo = await (await fetch(WORLD)).json();
        mapState.world = window.topojson.feature(topo, topo.objects.countries).features.filter(f => f.id !== "010");
      })();
      mapState.loading.catch(() => { mapState.loading = null; });
    }
    return mapState.loading;
  }

  // 여러 조각으로 된 나라(섬, 해외 영토)에서 가장 큰 조각만 고릅니다
  function mainland(f) {
    const g = f.geometry;
    if (!g || g.type !== "MultiPolygon") return f;
    const polys = g.coordinates.map(c => ({ type: "Polygon", coordinates: c }));
    return polys.reduce((a, b) => (window.d3.geoArea(b) > window.d3.geoArea(a) ? b : a));
  }
  // 지도 하나를 그립니다. 홈의 큰 지도와 "내 지도" 탭이 같이 씁니다.
  function drawWorld(svg, sel) {
    if (!mapState.world || !window.d3) return;
    const w = svg.clientWidth || 800, h = Math.round(w * 0.5);
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const proj = window.d3.geoNaturalEarth1().fitExtent([[4, 4], [w - 4, h - 4]], { type: "FeatureCollection", features: mapState.world });
    const path = window.d3.geoPath(proj);
    const g = notesByCountry();
    const shapes = mapState.world.map(f => {
      const c = (g[f.id] || []).length;
      const cls = "land" + (c ? ` got l${level(c)}` : "") + (f.id === sel ? " sel" : "");
      const label = (NAME[f.id] || f.properties?.name || "") + (c ? ` ${c}잔` : "");
      // 커지는 중심: 나라에서 가장 큰 땅덩어리의 무게중심 (프랑스령 기아나 같은 먼 땅, 날짜변경선을 넘는 러시아 때문에 중심이 바다로 가지 않게)
      const main = mainland(f);
      const [[x0, y0], [x1, y1]] = path.bounds(main);
      const [mx, my] = path.centroid(main).map(v => (isFinite(v) ? v : 0).toFixed(1));
      const core = `data-cx="${mx}" data-cy="${my}" data-top="${y0.toFixed(1)}" data-size="${Math.max(x1 - x0, y1 - y0).toFixed(0)}"`;
      return { sel: f.id === sel, html: `<path class="${cls}" data-iso="${esc(f.id ?? "")}" ${core} style="transform-origin:${mx}px ${my}px" d="${path(f)}"><title>${esc(label)}</title></path>` };
    });
    // 선택한 나라는 맨 위에 그리고, 이름을 지도 위에 직접 씁니다
    const f = mapState.world.find(x => x.id === sel);
    let pin = "";
    if (f) { const [x, y] = path.centroid(f); pin = `<text class="pin" x="${x}" y="${y - 10}">${esc(NAME[f.id] || "")}</text>`; }
    const order = [...shapes.filter(s => !s.sel), ...shapes.filter(s => s.sel)].map(s => s.html);
    svg.innerHTML = `<rect class="sea" width="${w}" height="${h}" rx="12"></rect>${order.join("")}${pin}`;
    (mapState.paths ||= {})[svg.id] = path; // 마우스를 올렸을 때 다시 쓰려고 기억해 둡니다
  }
  const drawMap = () => drawWorld($("#map-svg"), mapState.sel);
  const drawSpot = () => drawWorld($("#spot-svg"), lastPlaced()?.drankIn);
  const mapObserver = new ResizeObserver(() => {
    if (!$("#view-map").hidden) drawMap();
    if (!$("#view-home").hidden) drawSpot();
  });
  mapObserver.observe($("#spot-svg"));
  mapObserver.observe($("#map-svg"));

  // 나라에 마우스를 올리면(휴대폰은 누르면) 그 나라가 부드럽게 커지고 이름이 뜹니다.
  // 큰 나라는 조금, 작은 나라는 더 많이 키워서 어느 나라든 눈에 띄게 합니다.
  // 큰 나라는 키우지 않고 살짝 떠오르게만, 작은 나라일수록 많이 키웁니다
  const growScale = size => (size > 80 ? 1 : size > 40 ? 1.15 : size > 20 ? 1.45 : 1.9);
  function growCountry(svg, p) {
    if (svg.querySelector(".land.lift")?.dataset.iso === p.dataset.iso) return;
    shrinkCountry(svg);
    const iso = p.dataset.iso;
    const f = mapState.world?.find(x => x.id === iso);
    const path = mapState.paths?.[svg.id];
    if (!f || !path) return;
    const s = growScale(+p.dataset.size || 50);
    // 원래 나라는 그대로 두고, 가장 큰 땅덩어리만 복사해서 위에 띄워 키웁니다
    // (프랑스령 기아나처럼 멀리 떨어진 땅이 같이 움직이지 않게)
    const lift = document.createElementNS("http://www.w3.org/2000/svg", "path");
    lift.setAttribute("class", p.getAttribute("class").replace(/\b(sel|hover)\b/g, "") + " lift");
    lift.setAttribute("d", path(mainland(f)));
    lift.dataset.iso = iso;
    lift.style.transformOrigin = p.style.transformOrigin;
    lift.style.setProperty("--s", s);
    svg.insertBefore(lift, svg.querySelector("text"));
    svg.classList.add("hovering"); // 지도에 적힌 나라 이름은 잠시 숨겨 겹치지 않게
    lift.getBoundingClientRect(); // 한 번 그린 뒤에 커져야 움직임이 보입니다
    lift.classList.add("hover");

    // 이름표: 커진 나라 위쪽에 배경이 있는 말풍선으로 (나라 모양을 가리지 않게)
    const c = (notesByCountry()[iso] || []).length;
    const name = NAME[iso] || f.properties?.name || "";
    if (!name) return;
    const cx = +p.dataset.cx, cy = +p.dataset.cy, top = +p.dataset.top;
    const lifted = cy - (cy - top) * s - 3; // 커진 뒤의 위쪽 끝
    const NS = "http://www.w3.org/2000/svg";
    const tip = document.createElementNS(NS, "g");
    tip.setAttribute("class", "tip");
    const rect = document.createElementNS(NS, "rect");
    const t = document.createElementNS(NS, "text");
    t.textContent = name + (c ? ` · ${c}잔` : "");
    tip.append(rect, t);
    svg.append(tip);
    const tb = t.getBBox();
    const w = tb.width + 20, h = 26;
    const vb = svg.viewBox.baseVal;
    const x = Math.min(Math.max(cx - w / 2, 4), vb.width - w - 4);
    let y = lifted - h - 8;
    if (y < 4) y = cy + (cy - top) * s + 8; // 위에 자리가 없으면 아래로
    rect.setAttribute("x", x); rect.setAttribute("y", y);
    rect.setAttribute("width", w); rect.setAttribute("height", h); rect.setAttribute("rx", 13);
    t.setAttribute("x", x + w / 2); t.setAttribute("y", y + h / 2);
    if (c) tip.classList.add("got");
  }
  function shrinkCountry(svg) {
    svg.classList.remove("hovering");
    svg.querySelectorAll(".lift, .tip").forEach(x => x.remove());
  }
  ["#map-svg", "#spot-svg"].forEach(sel => {
    const svg = $(sel);
    svg.addEventListener("pointerover", e => {
      const p = e.target.closest("path.land");
      if (p && !p.classList.contains("lift")) growCountry(svg, p);
    });
    svg.addEventListener("pointerleave", () => shrinkCountry(svg));
    // 휴대폰: 누르는 순간 커지게 (마우스 올리기가 없으니까)
    svg.addEventListener("pointerdown", e => {
      const p = e.target.closest("path.land");
      if (e.pointerType !== "mouse" && p) growCountry(svg, p);
    });
  });

  function renderMapSide() {
    const g = notesByCountry();
    const visited = Object.keys(g).filter(k => k !== NONE).sort((a, b) => g[b].length - g[a].length || NAME[a].localeCompare(NAME[b], "ko"));
    const cities = new Set(notes.filter(n => drankIn(n) && n.city).map(n => n.drankIn + "|" + n.city.trim().toLowerCase()));
    const placed = notes.length - (g[NONE] || []).length;
    $("#map-figs").innerHTML = `
      <div><dt>나라</dt><dd>${visited.length}곳</dd></div>
      <div><dt>도시</dt><dd>${cities.size}곳</dd></div>
      <div><dt>지도에 남긴 잔</dt><dd>${placed}잔</dd></div>`;
    $("#country-chips").innerHTML = visited.map(k =>
      `<button type="button" class="chip" data-key="${esc(k)}" aria-pressed="${mapState.sel === k}">${esc(NAME[k])}<span class="num">${g[k].length}</span></button>`).join("")
      + (g[NONE] ? `<button type="button" class="chip warn" data-key="${NONE}" aria-pressed="${mapState.sel === NONE}">나라 미정<span class="num">${g[NONE].length}</span></button>` : "");

    const panel = $("#country-panel");
    if (!notes.length) {
      panel.innerHTML = `<p class="empty">첫 잔을 기록하면 마신 나라가 지도에 금색으로 칠해져요.</p>
        <div class="actions"><button class="btn green" type="button" data-start="">첫 잔 기록하기</button></div>`;
      return;
    }
    if (!mapState.sel) { panel.innerHTML = `<p class="empty">지도나 위의 나라를 눌러 그곳에서 마신 기록을 보세요.</p>`; return; }
    const list = (g[mapState.sel] || []).slice().sort(byNewest);
    if (mapState.sel === NONE) {
      panel.innerHTML = `<div class="cp-head"><h2>나라를 정하지 않은 기록</h2><span>${list.length}잔</span></div>
        <p class="sub">마신 나라를 넣기 전에 쓴 기록이에요. 고치기를 눌러 마신 나라를 채우면 지도에 표시돼요.</p>
        <ol class="note-list">${list.map(n => noteItem(n, false)).join("")}</ol>`;
      return;
    }
    const cityList = [...new Set(list.map(n => n.city).filter(Boolean))];
    panel.innerHTML = `<div class="cp-head"><h2>${esc(NAME[mapState.sel] || "")}</h2>
        <span>${list.length}잔${cityList.length ? " · " + esc(cityList.join(", ")) : ""}</span>
        <button class="btn ghost" type="button" data-start="${esc(mapState.sel)}">여기서 한 잔 기록하기</button></div>
      ${list.length ? `<ol class="note-list">${list.map(n => noteItem(n, false)).join("")}</ol>` : `<p class="empty">아직 이 나라에서 마신 기록이 없어요.</p>`}`;
  }
  function selectCountry(key) {
    if (!key) return;
    mapState.sel = key;
    renderMapSide();
    drawMap();
  }
  async function renderMap() {
    if (mapState.sel === null) {
      const last = notes.filter(drankIn).sort(byNewest)[0];
      mapState.sel = last ? last.drankIn : null;
    }
    renderMapSide();
    const msg = $("#map-msg");
    if (mapState.world) { msg.hidden = true; drawMap(); return; }
    msg.hidden = false;
    msg.textContent = "지도를 불러오는 중…";
    try {
      await loadWorld();
      msg.hidden = true;
      drawMap();
    } catch (e) {
      msg.textContent = "지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요. 아래에서 나라를 골라 볼 수는 있어요.";
    }
  }
  $("#map-svg").addEventListener("click", e => {
    const p = e.target.closest("path[data-iso]");
    if (p && NAME[p.dataset.iso]) selectCountry(p.dataset.iso);
  });
  $("#country-chips").addEventListener("click", e => {
    const b = e.target.closest("[data-key]");
    if (b) selectCountry(b.dataset.key);
  });
  $("#country-panel").addEventListener("click", e => {
    const ed = e.target.closest("[data-edit]");
    const st = e.target.closest("[data-start]");
    if (ed) editNote(ed.dataset.edit);
    if (st) startNote("", st.dataset.start || undefined);
  });

  // ── 여행지 술 찾기 (data/must-try.js) ──
  // 나라 이름(한국어·영어)이나 도시 이름으로 "○○에 가면 꼭 마셔봐야 할 술"을 찾습니다.
  const MUST = (Array.isArray(window.MUST_TRY) ? window.MUST_TRY : []).filter(m => NAME[m.code]);
  const norm = s => String(s ?? "").toLowerCase().replace(/\s+/g, "");
  // 검색어 → [{ m: 나라 자료, via: 찾은 도시 이름(없으면 null) }]
  function findTrip(q) {
    const s = norm(q);
    if (!s) return [];
    const aliasNames = m => Object.entries(window.COUNTRY_ALIASES || {}).filter(([, c]) => c === m.code).map(([n]) => n);
    const hits = [];
    for (const m of MUST) {
      const names = [NAME[m.code], ...aliasNames(m), ...(m.en || [])].map(norm);
      const city = (m.cities || []).find(c => norm(c).startsWith(s));
      const exact = names.includes(s) || (m.cities || []).some(c => norm(c) === s);
      if (names.some(n => n.startsWith(s))) hits.push({ m, via: null, score: exact ? 0 : 1 });
      else if (city) hits.push({ m, via: city, score: exact ? 0 : 2 });
    }
    return hits.sort((a, b) => a.score - b.score).slice(0, 3);
  }
  // 이 술을 마셔본 기록 (도감 id나 이름이 같은 기록)
  const triedMust = x => notes.filter(n => (x.id && n.drinkId === x.id) || norm(n.name) === norm(x.name));
  function mustCard({ m, via }) {
    const country = NAME[m.code];
    const items = m.drinks.map(x => ({ x, d: x.id && byId[x.id], mine: triedMust(x) }));
    const done = items.filter(i => i.mine.length).length;
    return `<section class="must">
      <div class="must-head">
        <div><p class="kicker">${via ? `${esc(via)} · ` : ""}${esc(country)}</p>
          <h2>${esc(country)}에 가면 꼭 마셔봐야 할 술</h2>
          <p class="must-sum"><b>${items.length}가지</b> 중 <b>${done}가지</b> 마셔봤어요</p></div>
      </div>
      <ol class="must-list">${items.map(({ x, d, mine }, i) => {
        const best = mine.length ? Math.max(...mine.map(n => n.rating || 0)) : 0;
        return `<li class="must-item${mine.length ? " done" : ""}">
          <span class="must-no">${i + 1}</span>
          <div class="must-body">
            <h3>${esc(x.name)} <span class="local">${esc(x.local || "")}</span></h3>
            <p>${esc(x.what)}</p>
            <div class="must-meta"><span class="pill">${esc(d && x.abv !== "칵테일" ? d.abv : x.abv)}</span>${d ? `<span class="pill cat"><i class="cat-dot" style="background:${catOf(d.cat).c}"></i>${esc(catOf(d.cat).n)}</span>` : ""}${mine.length ? `<span class="pill got">마셔봄 ★${best}</span>` : ""}</div>
          </div>
          <div class="must-btns">
            ${d ? `<button class="btn ghost" type="button" data-id="${esc(d.id)}">도감</button>` : ""}
            <button class="btn ${mine.length ? "ghost" : "green"}" type="button" data-log="${esc(d ? d.name : x.name)}" data-code="${esc(m.code)}">기록</button>
          </div>
        </li>`;
      }).join("")}</ol>
    </section>`;
  }
  function tripHtml(q) {
    const hits = findTrip(q);
    if (!q.trim()) return "";
    if (!hits.length) return `<p class="empty">"${esc(q)}"에 맞는 나라를 아직 못 찾았어요. 지금은 술로 유명한 ${MUST.length}개 나라가 들어 있어요.</p>`;
    return hits.map(mustCard).join("");
  }
  function renderTrip() { $("#trip-result").innerHTML = tripHtml($("#trip-q").value); }
  // 홈에서 나라를 골라 검색창에 넣고 결과로 내려갑니다
  function showTrip(code) {
    if (location.hash !== "#home" && location.hash !== "") location.hash = "#home";
    $("#trip-q").value = NAME[code] || "";
    renderTrip();
    setTimeout(() => $(".trip").scrollIntoView({ block: "start" }), 60);
  }
  $("#trip-q").addEventListener("input", renderTrip);
  function onMustClick(e) {
    const dd = e.target.closest(".must [data-id]");
    const lg = e.target.closest("[data-log]");
    if (dd) openDetail(dd.dataset.id);
    if (lg) startNote(lg.dataset.log, lg.dataset.code);
  }
  $("#trip-result").addEventListener("click", onMustClick);
  $("#dogam-trip").addEventListener("click", onMustClick);

  // ── 홈 ──
  // 맨 위에 큰 내 지도, 아래에 옆으로 넘겨 보는 술 줄들이 있습니다.
  const lastPlaced = () => notes.filter(drankIn).sort(byNewest)[0];
  const STARTERS = ["makgeolli", "sake", "japanese-whisky", "champagne", "cidre", "ipa", "bokbunja", "london-gin"];
  // 카드 그림: 술 종류별 병 모양 (사진이 생기기 전까지 쓰는 그림)
  const SHAPES = {
    wine: "M24 118V52Q24 40 28 34V6H32V34Q36 40 36 52V118Z",
    beer: "M20 118V64Q20 52 25 46Q27 40 27 30V14H33V30Q33 40 35 46Q40 52 40 64V118Z",
    sake: "M30 118C14 118 10 104 13 90C16 76 24 66 26 50C27 44 25 40 23 37H37C35 40 33 44 34 50C36 66 44 76 47 90C50 104 46 118 30 118Z",
    trad: "M16 118V70Q16 56 24 50V36H36V50Q44 56 44 70V118Z",
    spirit: "M14 118V54Q14 46 24 42V22H36V42Q46 46 46 54V118Z"
  };
  const shapeOf = cat => SHAPES[{ wine: "wine", beer: "beer", sake: "sake", trad: "trad", soju: "wine" }[cat] || "spirit"];
  const shortDate = s => { const [, m, d] = (s || "").split("-"); return m ? `${+m}월 ${+d}일` : ""; };

  function tile({ d, note, rank }) {
    const cat = d ? d.cat : noteDrink(note)?.cat;
    const color = cat ? catOf(cat).c : "#2c7356";
    const name = note ? note.name : d.name;
    const sub = note
      ? [placeText(note) || "나라 미정", shortDate(note.date)].join(" · ")
      : `${d.country} · ${d.abv}`;
    const badge = note ? `<span class="t-badge">★${note.rating || 0}</span>`
      : triedInfo(d.id) ? `<span class="t-badge">마셔봄</span>` : "";
    const target = note ? (note.drinkId && byId[note.drinkId] ? `data-id="${esc(note.drinkId)}"` : `data-note="${esc(note.id)}"`) : `data-id="${esc(d.id)}"`;
    return `<li class="tile-li${rank ? " ranked" : ""}">${rank ? `<span class="rank" aria-hidden="true">${rank}</span>` : ""}
      <button class="tile" type="button" ${target} style="--c:${color}" aria-label="${esc(name)}${rank ? `, ${rank}위` : ""}">
        <svg class="t-shape" viewBox="0 0 60 120" aria-hidden="true"><path d="${shapeOf(cat)}"/></svg>
        ${badge}
        <span class="t-text"><span class="t-name">${esc(name)}</span><span class="t-sub">${esc(sub)}</span></span>
      </button></li>`;
  }
  // 나라 카드: 나라 이름과 꼭 마셔볼 술 이름들. 색은 첫 번째 술의 종류 색입니다.
  function countryTile(m) {
    const first = m.drinks.map(x => x.id && byId[x.id]).find(Boolean);
    const color = first ? catOf(first.cat).c : "#2c7356";
    return `<li class="tile-li"><button class="tile" type="button" data-trip="${esc(m.code)}" style="--c:${color}" aria-label="${esc(NAME[m.code])}에 가면 꼭 마셔봐야 할 술">
      <svg class="t-shape" viewBox="0 0 60 120" aria-hidden="true"><path d="${shapeOf(first?.cat)}"/></svg>
      <span class="t-badge">${m.drinks.length}가지</span>
      <span class="t-text"><span class="t-name">${esc(NAME[m.code])}에 가면</span><span class="t-sub">${esc(m.drinks.map(x => x.name).join(", "))}</span></span>
    </button></li>`;
  }
  function row(id, title, sub, items) {
    if (!items.length) return "";
    return `<section class="row-sec" aria-labelledby="${id}-h">
      <div class="row-head"><div><h2 id="${id}-h">${esc(title)}</h2>${sub ? `<p class="row-sub">${sub}</p>` : ""}</div>
        <div class="row-nav"><button type="button" class="arrow" data-scroll="-1" aria-label="${esc(title)} 앞으로">‹</button><button type="button" class="arrow" data-scroll="1" aria-label="${esc(title)} 더 보기">›</button></div></div>
      <ol class="row scroll" id="${id}">${items.join("")}</ol>
    </section>`;
  }

  function renderSpot() {
    const g = notesByCountry();
    const visited = Object.keys(g).filter(k => k !== NONE);
    const cities = new Set(notes.filter(n => drankIn(n) && n.city).map(n => n.drankIn + "|" + n.city.trim().toLowerCase()));
    const avg = notes.length ? notes.reduce((s, n) => s + (n.rating || 0), 0) / notes.length : 0;
    const last = lastPlaced();
    $("#spot-info").innerHTML = notes.length ? `
      <p class="kicker">나의 잔로그</p>
      <h1>${visited.length ? `${visited.length}개 나라에서 ${notes.length - (g[NONE] || []).length}잔` : `${notes.length}잔 기록 중`}</h1>
      ${last ? `<p class="spot-last">최근 · ${esc(placeText(last))} · ${esc(shortDate(last.date))} · ${esc(last.name)} ★${last.rating || 0}</p>` : ""}
      <dl class="spot-figs">
        <div><dt>나라</dt><dd>${visited.length}</dd></div>
        <div><dt>도시</dt><dd>${cities.size}</dd></div>
        <div><dt>기록한 잔</dt><dd>${notes.length}</dd></div>
        <div><dt>평균 별점</dt><dd>★${avg.toFixed(1)}</dd></div>
      </dl>
      <div class="spot-btns"><button class="btn gold" type="button" data-start="">＋ 한 잔 기록하기</button><a class="btn glass" href="#map">내 지도 자세히</a></div>`
      : `
      <p class="kicker">나의 잔로그</p>
      <h1>여행지에서 마신 술로<br>나만의 지도를 채워 보세요</h1>
      <p class="spot-last">첫 잔을 기록하면 그 나라가 금색으로 칠해져요.</p>
      <div class="spot-btns"><button class="btn gold" type="button" data-start="">＋ 첫 잔 기록하기</button><a class="btn glass" href="#dogam">도감 둘러보기</a></div>`;
  }

  // ── 진행률과 배지 ──
  // 나라 목록(data/countries.js)의 190곳과 대륙 묶음으로 계산합니다. 따로 저장하지 않고 기록에서 매번 셉니다.
  const CONTS = (Array.isArray(window.CONTINENTS) ? window.CONTINENTS : []).map(([k, n, codes]) => ({ k, n, codes: codes.filter(c => NAME[c]) }));
  const CONT_OF = Object.fromEntries(CONTS.flatMap(c => c.codes.map(code => [code, c.k])));
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  function progressStats() {
    const visited = new Set(notes.map(drankIn).filter(Boolean));
    const cities = new Set(notes.filter(n => drankIn(n) && n.city).map(n => n.drankIn + "|" + n.city.trim().toLowerCase()));
    const conts = CONTS.map(c => ({ ...c, got: c.codes.filter(code => visited.has(code)).length }));
    // 꼭 마셔볼 술: 나라별로 몇 개를 마셨는지, 그리고 그 나라에서 직접 마신 적이 있는지
    const must = MUST.map(m => {
      const mine = m.drinks.map(x => triedMust(x));
      return { m, done: mine.filter(a => a.length).length, total: m.drinks.length, local: mine.some(a => a.some(n => drankIn(n) === m.code)) };
    });
    const best = must.reduce((b, x) => (x.done / x.total > (b ? b.done / b.total : -1) ? x : b), null);
    return { visited, cities, conts, must, best };
  }
  function badgeList(s) {
    const v = s.visited.size, contN = s.conts.filter(c => c.got).length;
    const abroad = [...s.visited].some(c => c !== "410");
    const local = s.must.filter(x => x.local).length;
    const full = s.must.filter(x => x.done && x.done === x.total).length;
    const b = (mark, name, how, now, goal, hint) => ({ mark, name, how, hint, now: Math.min(now, goal), goal, got: now >= goal });
    return [
      b("첫", "첫 잔", "첫 기록 남기기", notes.length, 1),
      b("✈", "첫 해외 잔", "한국 밖에서 한 잔", abroad ? 1 : 0, 1),
      b("5", "5개국", "5개 나라에서 마시기", v, 5),
      b("10", "10개국", "10개 나라에서 마시기", v, 10),
      b("25", "25개국", "25개 나라에서 마시기", v, 25),
      b("3", "세 대륙", "3개 대륙에서 마시기", contN, 3),
      b("6", "여섯 대륙", "모든 대륙에서 마시기", contN, 6),
      b("10", "도시 열 곳", "10개 도시에서 마시기", s.cities.size, 10),
      b("현", "현지의 맛", "그 나라에서 그 나라의 꼭 마셔볼 술 한 잔", local, 1),
      b("완", "나라 완주", "한 나라의 꼭 마셔볼 술 모두 마시기", full, 1, s.best && s.best.done ? `${NAME[s.best.m.code]} ${s.best.done}/${s.best.total}` : "")
    ];
  }
  function renderProgress() {
    const s = progressStats();
    const total = CONTS.reduce((t, c) => t + c.codes.length, 0) || COUNTRY_LIST.length;
    const v = s.visited.size, p = pct(v, total);
    const badges = badgeList(s), got = badges.filter(x => x.got).length;
    $("#prog").innerHTML = `
      <div class="prog-main">
        <h2 id="prog-h" class="kicker">세계 일주 진행률</h2>
        <p class="prog-big"><b>${v}</b>곳 <span>/ ${total}곳 · ${p}%</span></p>
        <div class="bar" role="img" aria-label="${total}곳 중 ${v}곳, ${p}퍼센트"><i style="width:${v ? Math.max(p, 1) : 0}%"></i></div>
        <ul class="conts">${s.conts.map(c => `
          <li class="${c.got ? "on" : ""}"><span>${esc(c.n)}</span><b>${c.got}<small>/${c.codes.length}</small></b>
            <div class="bar sm"><i style="width:${c.got ? Math.max(pct(c.got, c.codes.length), 2) : 0}%"></i></div></li>`).join("")}
        </ul>
        <p class="prog-note">지도에 있는 나라·지역 ${total}곳 기준</p>
      </div>
      <div class="prog-badges">
        <h2 class="kicker">배지 <span>${got}/${badges.length}</span></h2>
        <ul class="badges">${badges.map(x => `
          <li class="badge ${x.got ? "got" : ""}" title="${esc(x.how)}">
            <span class="b-mark" aria-hidden="true">${esc(x.mark)}</span>
            <b>${esc(x.name)}</b>
            <small>${x.got ? "받음" : x.hint ? esc(x.hint) : x.goal > 1 ? `${x.now}/${x.goal}` : esc(x.how)}</small>
          </li>`).join("")}
        </ul>
      </div>`;
  }

  function renderRows() {
    const recent = notes.slice().sort(byNewest).slice(0, 12);
    const reco = recommend(10);
    const top = Object.entries(tasteScore().tagScore).sort((a, b) => b[1] - a[1]).slice(0, 2).map(r => r[0]);
    const trending = (window.TRENDING || []).map(id => byId[id]).filter(Boolean);
    // 아직 술을 마셔보지 않은 나라 (한국은 집이니 뺍니다). 누르면 그 나라의 꼭 마셔볼 술이 나와요.
    const visited = new Set(["410", ...notes.map(drankIn).filter(Boolean)]);
    const nextTrip = MUST.filter(m => !visited.has(m.code)).slice(0, 14);
    $("#rows").innerHTML = [
      row("row-recent", "최근에 마신 술", "내 기록 최신순", recent.map(n => tile({ note: n }))),
      reco.length
        ? row("row-reco", "내 취향 추천", `좋아한 맛 <b>${top.map(esc).join(", ")}</b>이 겹치는, 아직 안 마셔본 술`, reco.map(x => tile({ d: x.d })))
        : row("row-reco", "처음이라면 이 술부터", "도감에서 고른 입문하기 좋은 술", STARTERS.map(id => byId[id]).filter(Boolean).map(d => tile({ d }))),
      row("row-hot", "지금 뜨는 술", "잔로그가 고른 요즘 주목받는 술이에요. 여러 사람의 기록이 모이면 실제 순위로 바뀌어요.", trending.map((d, i) => tile({ d, rank: i + 1 }))),
      row("row-trip", "다음 여행지의 술", "아직 술을 마셔보지 않은 나라에서 꼭 마셔봐야 할 술", nextTrip.map(m => countryTile(m)))
    ].join("");
  }

  async function renderHome() {
    renderNudge();
    renderProgress();
    renderSpot();
    renderRows();
    const msg = $("#spot-msg");
    if (mapState.world) { msg.hidden = true; drawSpot(); return; }
    try {
      await loadWorld();
      msg.hidden = true;
      drawSpot();
    } catch (e) {
      msg.hidden = false;
      msg.textContent = "지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.";
    }
  }
  $("#view-home").addEventListener("click", e => {
    const arrow = e.target.closest("[data-scroll]");
    if (arrow) {
      const r = arrow.closest(".row-sec").querySelector(".row");
      r.scrollBy({ left: +arrow.dataset.scroll * r.clientWidth * 0.9, behavior: "smooth" });
      return;
    }
    const t = e.target.closest(".tile");
    if (t) { t.dataset.trip ? showTrip(t.dataset.trip) : t.dataset.id ? openDetail(t.dataset.id) : editNote(t.dataset.note); return; }
    if (e.target.closest("[data-start]")) { startNote(); return; }
    const p = e.target.closest("#spot-svg path[data-iso]");
    if (p && NAME[p.dataset.iso]) { mapState.sel = p.dataset.iso; location.hash = "#map"; }
  });

  // ── 화면 전환 ──
  const VIEWS = ["home", "dogam", "map", "notes", "taste"];
  function route() {
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
    VIEWS.forEach(k => { $("#view-" + k).hidden = k !== v; });
    document.querySelectorAll(".tabs a").forEach(a => {
      if (a.dataset.view === v) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (v === "map") renderMap();
    if (v === "home") renderHome();
  }
  window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); });

  function refresh() {
    renderDogam(); renderNotes(); renderTaste(); renderBackup();
    if (!$("#view-map").hidden) renderMap();
    if (!$("#view-home").hidden) renderHome();
  }

  // ── 이벤트 연결 ──
  $("#q").addEventListener("input", e => { view.q = e.target.value; renderDogam(); });
  $("#cat-chips").addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if (b) { view.cat = b.dataset.cat; renderChips(); renderDogam(); } });
  $("#region-chips").addEventListener("click", e => { const b = e.target.closest("[data-region]"); if (b) { view.region = b.dataset.region; renderChips(); renderDogam(); } });
  document.addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openDetail(c.dataset.id); });

  function pickBottle(g) {
    view.cat = g.dataset.cat; view.region = "all"; view.q = ""; $("#q").value = "";
    renderChips(); renderDogam();
    location.hash = "#dogam";
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".bottle").forEach(g => {
    g.addEventListener("click", () => pickBottle(g));
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickBottle(g); } });
  });
  $("#hero-add").addEventListener("click", () => startNote());

  // ── 밝은/어두운 화면 ──
  // 기기 설정 따라가기 → 밝게 → 어둡게 순서로 바뀝니다. 고른 것은 "janlog.theme.v1"에 기억합니다.
  const THEME_KEY = "janlog.theme.v1";
  const THEMES = {
    auto: { next: "light", label: "기기 설정 따라가는 중", icon: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>' },
    light: { next: "dark", label: "밝은 화면", icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' },
    dark: { next: "auto", label: "어두운 화면", icon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>' }
  };
  function applyTheme(t) {
    const th = THEMES[t] ? t : "auto";
    if (th === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = th;
    const btn = $("#theme"), nx = THEMES[THEMES[th].next];
    btn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${THEMES[th].icon}</svg>`;
    btn.setAttribute("aria-label", `화면 밝기: ${THEMES[th].label}. 누르면 ${nx.label.replace(" 따라가는 중", " 따라가기")}`);
    btn.title = btn.getAttribute("aria-label");
    btn.dataset.mode = th;
  }
  $("#theme").addEventListener("click", () => {
    const next = THEMES[$("#theme").dataset.mode || "auto"].next;
    try { next === "auto" ? localStorage.removeItem(THEME_KEY) : localStorage.setItem(THEME_KEY, next); } catch (e) { /* 기억 못 해도 지금 화면은 바뀜 */ }
    applyTheme(next);
    toast(next === "auto" ? "기기 설정에 맞춰 밝기가 바뀌어요." : next === "light" ? "밝은 화면으로 바꿨어요." : "어두운 화면으로 바꿨어요.");
  });
  try { applyTheme(localStorage.getItem(THEME_KEY) || "auto"); } catch (e) { applyTheme("auto"); }

  // ── 시작 ──
  $("#country-list").innerHTML = COUNTRY_LIST.map(([, n]) => n).sort((a, b) => a.localeCompare(b, "ko")).map(n => `<option value="${esc(n)}"></option>`).join("");
  renderChips();
  resetForm();
  refresh();
  route();
}
