// 잔로그 기능 전체
// 2026-12-15부터: 링크를 가진 사람 모두가 함께 채우는 술 도감입니다. 로그인·닉네임·날짜는 없습니다.
// 기록은 Supabase 서버에 있고, 공유 링크(#k=입장코드)의 코드가 있어야 읽고 쓸 수 있습니다.
// 예전 개인 기록(localStorage "janlog.notes.v1")은 백업 받기·지우기용으로만 읽습니다.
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

  // ── 서버 (Supabase) ──
  // 아래 키는 공개용(publishable) 키라 저장소에 있어도 괜찮습니다. 표는 직접 못 건드리고,
  // 서버 함수 jl_entries(읽기)·jl_add(추가)만 부를 수 있으며 둘 다 입장 코드를 확인합니다(plans/supabase-setup.sql).
  // 입장 코드는 저장소에 넣지 않습니다. 공유 링크의 #k=코드 로 들어오면 이 기기에 기억합니다.
  const SB_RPC = "https://lspoitmolwcjmooywjyb.supabase.co/rest/v1/rpc/";
  const SB_KEY = "sb_publishable_cBYXd892YIf2Tpl1EF0ANA_nkDeq9s2";
  const CODE_KEY = "janlog.code.v1";
  const CODE = (() => {
    const m = location.hash.match(/[#&]k=([A-Za-z0-9]{8,64})/);
    if (m) {
      try { localStorage.setItem(CODE_KEY, m[1]); } catch (e) { /* 이번 방문만 */ }
      history.replaceState(null, "", location.pathname + location.search + "#home"); // 주소창에서 코드를 지워 화면 공유 때 안 보이게
      return m[1];
    }
    try { return localStorage.getItem(CODE_KEY) || ""; } catch (e) { return ""; }
  })();
  const shareLink = () => `${location.origin}${location.pathname}#k=${CODE}`;
  async function rpc(fn, body = {}) {
    const r = await fetch(SB_RPC + fn, {
      method: "POST",
      headers: { apikey: SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ k: CODE, ...body })
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) { const e = new Error(j?.message || String(r.status)); e.code = j?.code; throw e; }
    return j;
  }
  // 서버 글 한 줄 → 화면에서 쓰는 기록 모양. 지도는 "술을 만든 나라"를 칠하므로 drankIn 자리에 origin을 넣습니다.
  const fromRow = r => ({
    id: r.id, name: r.name, drinkId: byId[r.drink_id] ? r.drink_id : null, origin: r.origin, drankIn: r.origin,
    city: "", place: "", date: "", rating: +r.rating || 0, tags: Array.isArray(r.tags) ? r.tags : [], memo: r.memo || "",
    created: Date.parse(r.created_at) || 0
  });
  const net = { state: CODE ? "loading" : "nokey" }; // loading | ok | nokey | error
  async function loadEntries() {
    if (!CODE) { net.state = "nokey"; refresh(); return; }
    try { notes = (await rpc("jl_entries")).map(fromRow); net.state = "ok"; }
    catch (e) { net.state = e.code === "JL403" ? "nokey" : "error"; }
    refresh();
  }

  // ── 예전 개인 기록 (이 기기에만 있던 것) ──
  function loadOld() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(v) ? v.filter(n => n && typeof n.name === "string") : [];
    } catch (e) { return []; }
  }
  function today() {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  }
  const findDrink = name => {
    const s = name.trim().toLowerCase();
    return D.find(d => d.name.toLowerCase() === s || d.en.toLowerCase() === s) ||
      D.find(d => (d.also || "").toLowerCase().split("|").includes(s) && !findBrand(name)); // 다른 이름 (브랜드 이름이면 브랜드가 먼저)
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

  let notes = []; // 모두의 기록 (서버에서 받아옴)
  const PAGE = 60; // 도감에서 세계 술을 한 번에 보여주는 수 ("더 보기"를 누르면 늘어남)
  const view = { cat: "all", region: "all", q: "", shown: PAGE };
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
  // 같은 술 묶기: 브랜드 목록에 있으면 그 제품 이름, 아니면 쓴 이름 그대로(띄어쓰기·대소문자 무시)
  const groupKey = n => keyOf(findBrand(n.name)?.n || n.name);
  const entriesOfDrink = d => notes.filter(n => n.drinkId === d.id || keyOf(n.name) === keyOf(d.name));
  const avgOf = list => { const r = list.filter(n => n.rating); return r.length ? r.reduce((s, n) => s + n.rating, 0) / r.length : 0; };
  function triedInfo(id) {
    const d = byId[id];
    const all = d ? entriesOfDrink(d) : [];
    return all.length ? { count: all.length, avg: avgOf(all) } : null;
  }
  // 도감에 없는 술끼리 묶은 목록: [{ key, name, list }]
  function userGroups() {
    const g = new Map();
    for (const n of notes) {
      if (n.drinkId || D.some(d => keyOf(d.name) === keyOf(n.name))) continue;
      const k = groupKey(n);
      if (!g.has(k)) g.set(k, { key: k, name: findBrand(n.name)?.n || n.name, list: [] });
      g.get(k).list.push(n);
    }
    return [...g.values()].sort((a, b) => b.list.length - a.list.length || a.name.localeCompare(b.name, "ko"));
  }
  function card(d, extra = "") {
    const t = triedInfo(d.id);
    const c = catOf(d.cat);
    return `<button class="card" type="button" data-id="${esc(d.id)}">
      ${t ? `<span class="tried">기록 ${t.count}${t.avg ? ` · ★${t.avg.toFixed(1)}` : ""}</span>` : ""}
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
  // ── 세계 술 목록 (data/brands.js)도 도감에서 종류·지역으로 거를 수 있게 나눕니다 ──
  // 도감 술과 이어진 술은 그 종류를 따르고, 아니면 "종류" 글자를 보고 위에서부터 처음 맞는 것으로 정합니다.
  const CAT_RULES = [
    ["liqueur", /리큐르|아마로|비터(?!\s*에일)|담금주/],
    ["beer", /맥주|에일|라거|IPA|필스|스타우트|포터|람빅|사이더|시드르|발포주|탄산주|사워|셀처|하이볼|츄하이|캔 술/],
    ["whisky", /위스키|버번/],
    ["sake", /사케|황주|사오싱주/],
    ["trad", /막걸리|탁주|약주|청주|과하주|이화주/],
    ["brandy", /브랜디|코냑|아르마냑|칼바도스|피스코|그라파/],
    ["soju", /소주|쇼추|아와모리|바이주|백주|고량주/],
    ["spirit", /보드카|럼|데킬라|메스칼|소톨|카샤사|예네버르|아크바비트|압생트|우조|라크|아락|(^|\s)진($|\s)|증류주|주정/],
    ["liqueur", /매실주|복분자주|과실주|유자주|들쭉|계수나무|슈납스/],
    ["wine", /와인|샴페인|셰리|카바|마데이라|베르무트|카베르네|소비뇽|말벡|피노/]
  ];
  const regionOfCode = c => {
    if (c === "410") return "kr";
    const k = (window.CONTINENTS || []).find(x => x[2].includes(c))?.[0];
    return k === "asia" || k === "europe" ? k : k === "namerica" || k === "samerica" ? "america" : "etc";
  };
  BR.forEach(b => {
    const rule = CAT_RULES.find(([, re]) => re.test(b.type));
    b.cat = b.id ? byId[b.id].cat : b.c === "410" && /증류주/.test(b.type) ? "soju" : rule ? rule[0] : "etc";
    b.region = regionOfCode(b.c);
    b.text = [b.n, b.en, brandPlace(b), b.type, catOf(b.cat).n].join(" ").toLowerCase();
  });
  function brandCard(b, list) {
    const c = catOf(b.cat), avg = avgOf(list);
    return `<button class="card" type="button" data-group="${esc(keyOf(b.n))}">
      ${list.length ? `<span class="tried">기록 ${list.length}${avg ? ` · ★${avg.toFixed(1)}` : ""}</span>` : ""}
      <h3>${esc(b.n)}</h3>
      <span class="en">${esc(b.en)}</span>
      <span class="meta"><span><i class="cat-dot" style="background:${c.c}"></i>${esc(b.type || c.n)}</span><span>${esc(brandPlace(b))}</span>${b.abv ? `<span class="abv">${esc(b.abv)}</span>` : ""}</span>
    </button>`;
  }
  function renderDogam() {
    const q = view.q.trim().toLowerCase();
    const list = D.filter(d =>
      (view.cat === "all" || d.cat === view.cat) &&
      (view.region === "all" || d.region === view.region) &&
      (!q || [d.name, d.en, d.also, d.country, d.base, d.taste, d.pair, ...d.tags].join(" ").toLowerCase().includes(q))
    );
    // 나라나 도시를 검색하면 "○○에 가면 꼭 마셔봐야 할 술"을 위에 같이 보여줍니다
    $("#dogam-trip").innerHTML = q ? findTrip(q).slice(0, 1).map(mustCard).join("") : "";
    // 모두가 추가한 술 (도감에도 세계 술 목록에도 없는 술). 종류·지역을 모르는 술도 있어 검색어로만 거릅니다.
    const ug = view.cat === "all" && view.region === "all"
      ? userGroups().filter(g => !findBrand(g.name)).filter(g => !q || [g.name, originText(g.list[0]), ...g.list.map(n => n.memo), ...g.list.flatMap(n => n.tags)].join(" ").toLowerCase().includes(q))
      : [];
    // 세계 술: 기록이 있는 술을 먼저 보여주고, 나머지는 목록 순서대로 조금씩 보여줍니다
    const byGroup = new Map();
    notes.forEach(n => { const k = groupKey(n); if (!byGroup.has(k)) byGroup.set(k, []); byGroup.get(k).push(n); });
    const qk = keyOf(q);
    const world = BR.filter(b =>
      (view.cat === "all" || b.cat === view.cat) &&
      (view.region === "all" || b.region === view.region) &&
      (!q || b.text.includes(q) || (qk && b.keys.some(k => k.includes(qk))))
    ).map(b => ({ b, list: byGroup.get(keyOf(b.n)) || [] })).sort((x, y) => y.list.length - x.list.length);
    const rest = world.length - view.shown;
    $("#dogam-more").hidden = rest <= 0;
    $("#dogam-more").textContent = `더 보기 (${Math.max(rest, 0).toLocaleString("ko")}종 남음)`;
    $("#dogam-count").textContent = `기본 도감 ${list.length}종 · 세계 술 ${world.length.toLocaleString("ko")}종${ug.length ? ` · 모두가 추가한 술 ${ug.length}종` : ""}`;
    $("#dogam-grid").innerHTML = (list.length || ug.length || world.length)
      ? list.map(d => card(d)).join("") + ug.map(groupCard).join("") + world.slice(0, view.shown).map(w => brandCard(w.b, w.list)).join("")
      : `<p class="empty">조건에 맞는 술이 없어요. 검색어나 필터를 바꿔 보세요.</p>`;
  }

  function groupCard(g) {
    const b = findBrand(g.name), avg = avgOf(g.list);
    const meta = [originText(g.list[0]), b?.type, b?.abv].filter(Boolean);
    const tags = [...new Set(g.list.flatMap(n => n.tags))].slice(0, 5);
    return `<button class="card user" type="button" data-group="${esc(g.key)}">
      <span class="tried">기록 ${g.list.length}${avg ? ` · ★${avg.toFixed(1)}` : ""}</span>
      <h3>${esc(g.name)}</h3>
      <span class="en">모두가 추가한 술</span>
      <span class="meta">${meta.map(x => `<span>${esc(x)}</span>`).join("")}</span>
      <span class="tags">${tags.map(x => `<span class="tag">${esc(x)}</span>`).join("")}</span>
    </button>`;
  }
  // 한 술에 모인 모두의 기록 (최신순, 이름 없이)
  function entryList(list) {
    const avg = avgOf(list);
    return `<div class="d-notes"><h3>모두의 기록 ${list.length}개${avg ? ` · 평균 ★${avg.toFixed(1)}` : ""}</h3>
      <ul>${list.slice().sort(byNewest).map(n => `<li><span class="rate">${stars(n.rating || 0)}</span>
        ${n.tags.length ? `<span class="d-tags">${n.tags.map(esc).join(" · ")}</span>` : ""}
        ${n.memo ? `<p>${esc(n.memo)}</p>` : ""}</li>`).join("")}</ul></div>`;
  }
  function openGroup(key) {
    const list = notes.filter(n => groupKey(n) === key);
    const b = (BRAND_BY_KEY[key] || []).find(x => keyOf(x.n) === key) || null;
    if (!b && !list.length) return;
    const name = b ? b.n : list[0].name, from = b ? brandPlace(b) : originText(list[0]);
    $("#detail-body").innerHTML = `
      <div class="d-head">
        <h2>${esc(name)}</h2><div class="en">${esc([b?.en, from].filter(Boolean).join(" · "))}</div>
        <button class="d-close" type="button" aria-label="닫기">✕</button>
      </div>
      <div class="d-body">
        ${b ? `<dl><dt>종류</dt><dd>${esc(b.type || "-")}</dd><dt>도수</dt><dd>${esc(b.abv || "아직 확인하지 못했어요")}</dd></dl>` : ""}
        ${list.length ? entryList(list) : `<p class="imp-safe">아직 아무도 기록하지 않았어요. 첫 기록을 남겨 보세요.</p>`}
        <div class="actions"><button class="btn green" type="button" id="d-add">이 술 기록하기</button></div>
      </div>`;
    const dlg = $("#detail");
    dlg.querySelector(".d-close").onclick = () => dlg.close();
    $("#d-add").onclick = () => { dlg.close(); startNote(name, b ? b.c : list[0].origin); };
    dlg.showModal();
  }
  document.addEventListener("click", e => {
    const c = e.target.closest("[data-group]");
    if (c) { openGroup(c.dataset.group); return; }
    const l = e.target.closest(".note [data-id]");
    if (l) openDetail(l.dataset.id);
  });

  // ── 상세 창 ──
  function openDetail(id) {
    const d = byId[id];
    if (!d) return;
    const mine = entriesOfDrink(d);
    $("#detail-body").innerHTML = `
      <div class="d-head">
        <h2>${esc(d.name)}</h2><div class="en">${esc(d.en)} · ${esc(d.country)}</div>
        <button class="d-close" type="button" aria-label="닫기">✕</button>
      </div>
      <div class="d-body">
        <dl>
          <dt>종류</dt><dd>${esc(catOf(d.cat).n)}</dd>
          <dt>도수</dt><dd>${esc(d.abv || "제품마다 달라요")}</dd>
          <dt>원료</dt><dd>${esc(d.base)}</dd>
          <dt>맛</dt><dd>${esc(d.taste)}</dd>
          <dt>안주</dt><dd>${esc(d.pair)}</dd>
        </dl>
        <div class="tags">${d.tags.map(x => `<span class="tag">${esc(x)}</span>`).join("")}</div>
        ${mine.length ? entryList(mine) : `<p class="imp-safe">아직 아무도 기록하지 않았어요. 첫 기록을 남겨 보세요.</p>`}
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
  }
  // 술 이름을 쓰면 도감과 브랜드 목록에서 찾아 술의 나라를 자동으로 보여줍니다.
  // 둘 다 없는 술이면 "술의 나라"를 직접 고르는 칸이 나옵니다.
  const brandLine = b => [brandPlace(b) + " 술", b.type, b.abv].filter(Boolean).join(" · ");
  // 도감 술의 나라 코드 ("스코틀랜드"처럼 다른 이름도 찾음). "페루·칠레"처럼 하나로 못 정하면 null
  const drinkOrigin = d => codeFromName(d.country) || codeFromName(d.country.split(" ")[0]);
  // 술 이름으로 정해지는 나라 코드 (브랜드 → 도감 순서). 못 정하면 null → 직접 고르기
  const autoOrigin = name => { const b = findBrand(name); if (b) return b.c; const d = findDrink(name); return d ? drinkOrigin(d) : null; };
  function renderHint() {
    const name = $("#f-name").value.trim();
    const d = findDrink(name), b = !d && findBrand(name);
    hint.textContent = d ? [d.country + " 술", d.abv, d.taste].filter(Boolean).join(" · ")
      : b ? brandLine(b)
      : name && suggest(name).length ? "아래 목록에서 고르면 나라가 자동으로 채워져요." : "";
    $("#origin-row").hidden = !name || !!autoOrigin(name);
  }

  // ── 술 이름 자동 완성 ──
  // 도감 술과 브랜드를 함께 찾습니다. 이름 앞부분이 맞으면 먼저, 중간에 들어 있어도 보여줍니다.
  const SUG_ITEMS = [
    ...D.map(d => ({ label: d.name, sub: [d.country, d.abv].filter(Boolean).join(" · "), keys: [d.name, d.en, ...(d.also || "").split("|")].map(keyOf).filter(Boolean) })),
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
  // country: 지도에서 고른 나라처럼 미리 채울 "술의 나라" (목록에 없는 술일 때만 보임)
  function resetForm(country) {
    form.rating = 0; form.tags = new Set();
    $("#note-form").reset();
    $("#f-origin").value = NAME[country] || "";
    renderForm();
  }
  function startNote(name = "", country) {
    resetForm(country);
    $("#f-name").value = name;
    renderForm();
    location.hash = "#notes";
    setTimeout(() => (name ? $("#f-stars") : $("#f-name")).focus(), 50);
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
  let sending = false;
  $("#note-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (sending) return;
    if (net.state === "nokey") { toast("공유 링크로 들어와야 기록을 올릴 수 있어요."); return; }
    const name = $("#f-name").value.trim();
    if (!name) return;
    if (!form.rating) { toast("별점을 골라 주세요."); $("#f-stars").focus(); return; }
    const d = findDrink(name), b = !d && findBrand(name);
    let origin = autoOrigin(name);
    if (!origin) {
      origin = codeFromName($("#f-origin").value);
      if (!origin) { toast("술을 만든 나라를 목록에서 골라 주세요."); $("#f-origin").focus(); return; }
    }
    const memo = $("#f-memo").value.trim();
    if (memo.length > 300) { toast("한 줄 평은 300자까지 쓸 수 있어요."); $("#f-memo").focus(); return; }
    const data = { p_name: (d ? d.name : b ? b.n : name).slice(0, 100), p_drink_id: d ? d.id : b ? b.id : null,
      p_origin: origin, p_rating: form.rating, p_tags: [...form.tags], p_memo: memo };
    sending = true; $("#f-save").disabled = true;
    try {
      await rpc("jl_add", data);
      toast(`${data.p_name} 기록을 도감에 올렸어요.`);
      resetForm();
      await loadEntries();
    } catch (err) {
      toast(err.code === "JL409" ? "같은 내용이 이미 올라가 있어요."
        : err.code === "JL429" ? "지금 기록이 너무 많이 올라오고 있어요. 1분 뒤에 다시 올려 주세요."
        : err.code === "JL403" ? "링크가 바뀌었어요. 새 공유 링크로 다시 들어와 주세요."
        : "올리지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.");
    } finally { sending = false; $("#f-save").disabled = false; }
  });

  // ── 모두의 기록 목록 ──
  // 기록 한 건 (이름·날짜 없이). 기록하기 탭과 지도 아래 목록에서 같이 씁니다. 누르면 그 술의 모든 기록이 나와요.
  function noteItem(n) {
    const d = noteDrink(n), br = noteBrand(n);
    const from = originText(n);
    const extra = br ? [br.type, br.abv].filter(Boolean).join(" · ") : d ? d.abv : "";
    const open = d ? `data-id="${esc(d.id)}"` : `data-group="${esc(groupKey(n))}"`;
    return `<li class="note">
      <div class="note-top"><h3><button class="link" type="button" ${open}>${esc(n.name)}</button></h3><span class="rate" aria-label="${n.rating}점">${stars(n.rating || 0)}</span></div>
      ${from || extra ? `<span class="when">${[from && esc(from) + " 술", extra && esc(extra)].filter(Boolean).join(" · ")}</span>` : ""}
      ${n.tags && n.tags.length ? `<div class="tags">${n.tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>` : ""}
      ${n.memo ? `<p>${esc(n.memo)}</p>` : ""}
    </li>`;
  }
  function stateMsg(empty) {
    return net.state === "nokey" ? "공유 링크로 들어와야 모두의 기록을 볼 수 있어요. 링크를 받은 친구에게 다시 부탁해 보세요."
      : net.state === "loading" ? "모두의 기록을 불러오는 중…"
      : net.state === "error" ? "기록을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요." : empty;
  }
  function renderNotes() {
    const q = $("#note-q").value.trim().toLowerCase();
    const list = notes
      .filter(n => !q || [n.name, originText(n), n.memo, ...(n.tags || [])].join(" ").toLowerCase().includes(q))
      .sort(byNewest);
    $("#note-count").textContent = notes.length ? `${notes.length}개` : "";
    $("#note-list").innerHTML = list.length ? list.slice(0, 200).map(n => noteItem(n)).join("")
      : `<li class="empty">${stateMsg(notes.length ? "검색에 맞는 기록이 없어요." : "아직 기록이 없어요. 왼쪽에서 첫 기록을 올려 보세요.")}</li>`;
  }
  $("#note-q").addEventListener("input", renderNotes);

  // ── 예전 개인 기록 알림 ──
  // 함께 쓰는 도감이 되기 전, 이 기기에만 저장하던 기록이 남아 있으면 홈에서 백업 받기·지우기를 권합니다.
  function renderOld() {
    const old = loadOld(), el = $("#old-notes");
    el.hidden = !old.length;
    if (!old.length) return;
    el.innerHTML = `<p><b>이 기기에 예전 개인 기록 ${old.length}개가 남아 있어요.</b> 이제 기록은 모두가 함께 보는 도감에 올라가요. 예전 기록은 파일로 받아 두거나 지울 수 있어요.</p>
      <div class="btns"><button class="btn green" type="button" data-old="save">파일로 받기</button><button class="btn ghost" type="button" data-old="del">이 기기에서 지우기</button></div>`;
  }
  $("#old-notes").addEventListener("click", e => {
    const a = e.target.closest("[data-old]")?.dataset.old;
    const old = loadOld();
    if (a === "save") {
      const blob = new Blob([JSON.stringify(old, null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `janlog-backup-${today()}.json`;
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      toast(`예전 기록 ${old.length}개를 파일로 받았어요.`);
    } else if (a === "del") {
      if (!confirm(`이 기기의 예전 개인 기록 ${old.length}개를 지울까요? 되돌릴 수 없어요. 도감에 올라간 기록은 그대로예요.`)) return;
      try { localStorage.removeItem(KEY); localStorage.removeItem("janlog.backup.v1"); } catch (err) { /* 없음 */ }
      renderOld();
      toast("예전 개인 기록을 지웠어요.");
    }
  });

  // ── 함께 채운 술 지도 ──
  // 모두가 기록한 술을 만든 나라를 칠합니다(기록의 drankIn = origin). 기록이 많은 나라일수록 진합니다.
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
  // 나라를 띄울 때 같이 움직일 조각들을 고릅니다 (본토 + 가까운 섬).
  // 키우지 않고 띄우기만 할 때(s = 1)는 나라 전체가, 키울 때는 본토에서 가까운 섬을 차례로 이어 붙인 만큼만 움직입니다.
  // 프랑스령 기아나나 날짜변경선 너머의 피지 섬처럼 먼 땅까지 키우면 엉뚱한 곳으로 날아가기 때문입니다.
  function liftShape(f, path, s, mapWidth) {
    const g = f.geometry;
    if (!g || g.type !== "MultiPolygon" || s === 1) return f;
    const near = mapWidth * 0.04; // 이만큼 안에 있으면 가까운 섬
    const main = mainland(f).coordinates;
    const proj = path.projection();
    const pts = new Map(g.coordinates.map(c => [c, c[0].map(proj)]));
    const isNear = (a, b) => pts.get(a).some(([x, y]) => pts.get(b).some(([u, v]) => Math.hypot(x - u, y - v) <= near));
    const picked = [main];
    const crossesEdge = c => { const xs = pts.get(c).map(p => p[0]); return Math.max(...xs) - Math.min(...xs) > mapWidth / 2; }; // 지도 양 끝에 걸친 조각
    let rest = g.coordinates.filter(c => c !== main && !crossesEdge(c));
    for (let i = 0; i < picked.length; i++) {
      const found = rest.filter(c => isNear(c, picked[i]));
      picked.push(...found);
      rest = rest.filter(c => !found.includes(c));
    }
    return { type: "MultiPolygon", coordinates: picked };
  }
  // 지도 하나를 그립니다. 홈의 큰 지도와 "지도" 탭이 같이 씁니다.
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
      const label = (NAME[f.id] || f.properties?.name || "") + (c ? ` ${c}개` : "");
      // 커지는 중심: 나라에서 가장 큰 땅덩어리의 무게중심 (프랑스령 기아나 같은 먼 땅, 날짜변경선을 넘는 러시아 때문에 중심이 바다로 가지 않게)
      const main = mainland(f);
      const [[x0, y0], [x1, y1]] = path.bounds(main);
      const [mx, my] = path.centroid(main).map(v => (isFinite(v) ? v : 0).toFixed(1));
      const core = `data-cx="${mx}" data-cy="${my}" data-size="${Math.max(x1 - x0, y1 - y0).toFixed(0)}"`;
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
    const shape = liftShape(f, path, s, svg.viewBox.baseVal.width);
    // 원래 나라는 그대로 두고, 본토와 가까운 섬을 복사해서 위에 띄워 키웁니다
    const lift = document.createElementNS("http://www.w3.org/2000/svg", "path");
    lift.setAttribute("class", p.getAttribute("class").replace(/\b(sel|hover)\b/g, "") + " lift");
    lift.setAttribute("d", path(shape));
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
    const cx = +p.dataset.cx, cy = +p.dataset.cy;
    const [[, top], [, bottom]] = path.bounds(shape);
    const lifted = cy - (cy - top) * s - 3; // 커진 뒤의 위쪽 끝
    const NS = "http://www.w3.org/2000/svg";
    const tip = document.createElementNS(NS, "g");
    tip.setAttribute("class", "tip");
    const rect = document.createElementNS(NS, "rect");
    const t = document.createElementNS(NS, "text");
    t.textContent = name + (c ? ` · ${c}개` : "");
    tip.append(rect, t);
    svg.append(tip);
    const tb = t.getBBox();
    const w = tb.width + 20, h = 26;
    const vb = svg.viewBox.baseVal;
    const x = Math.min(Math.max(cx - w / 2, 4), vb.width - w - 4);
    let y = lifted - h - 8;
    if (y < 4) y = cy + (bottom - cy) * s + 8; // 위에 자리가 없으면 아래로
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
    const kinds = new Set(notes.map(groupKey));
    $("#map-figs").innerHTML = `
      <div><dt>나라</dt><dd>${visited.length}곳</dd></div>
      <div><dt>술</dt><dd>${kinds.size}종</dd></div>
      <div><dt>기록</dt><dd>${notes.length}개</dd></div>`;
    $("#country-chips").innerHTML = visited.map(k =>
      `<button type="button" class="chip" data-key="${esc(k)}" aria-pressed="${mapState.sel === k}">${esc(NAME[k])}<span class="num">${g[k].length}</span></button>`).join("");

    const panel = $("#country-panel");
    if (!notes.length) {
      panel.innerHTML = `<p class="empty">${stateMsg("첫 기록을 올리면 그 술을 만든 나라가 지도에 금색으로 칠해져요.")}</p>
        ${net.state === "ok" ? `<div class="actions"><button class="btn green" type="button" data-start="">첫 기록 올리기</button></div>` : ""}`;
      return;
    }
    if (!mapState.sel) { panel.innerHTML = `<p class="empty">지도나 위의 나라를 눌러 그 나라 술의 기록을 보세요.</p>`; return; }
    const list = (g[mapState.sel] || []).slice().sort(byNewest);
    const kindsHere = new Set(list.map(groupKey)).size;
    panel.innerHTML = `<div class="cp-head"><h2>${esc(NAME[mapState.sel] || "")}</h2>
        <span>술 ${kindsHere}종 · 기록 ${list.length}개${list.length ? ` · 평균 ★${avgOf(list).toFixed(1)}` : ""}</span>
        <button class="btn ghost" type="button" data-start="${esc(mapState.sel)}">이 나라 술 기록하기</button></div>
      ${list.length ? `<ol class="note-list">${list.map(n => noteItem(n)).join("")}</ol>` : `<p class="empty">아직 이 나라 술 기록이 없어요.</p>`}`;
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
    const st = e.target.closest("[data-start]");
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
          <p class="must-sum"><b>${items.length}가지</b> 중 <b>${done}가지</b> 도감에 기록됐어요</p></div>
      </div>
      <ol class="must-list">${items.map(({ x, d, mine }, i) => {
        const best = mine.length ? Math.max(...mine.map(n => n.rating || 0)) : 0;
        return `<li class="must-item${mine.length ? " done" : ""}">
          <span class="must-no">${i + 1}</span>
          <div class="must-body">
            <h3>${esc(x.name)} <span class="local">${esc(x.local || "")}</span></h3>
            <p>${esc(x.what)}</p>
            <div class="must-meta"><span class="pill">${esc(d && x.abv !== "칵테일" ? d.abv : x.abv)}</span>${d ? `<span class="pill cat"><i class="cat-dot" style="background:${catOf(d.cat).c}"></i>${esc(catOf(d.cat).n)}</span>` : ""}${mine.length ? `<span class="pill got">기록 ${mine.length} · 최고 ★${best}</span>` : ""}</div>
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
  // 맨 위에 모두가 함께 채운 큰 지도, 아래에 옆으로 넘겨 보는 술 줄들이 있습니다.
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
  // 카드 하나: 도감 술(d), 기록 한 건(note), 또는 같은 술 묶음(grp = { name, list })
  function tile({ d, note, grp, rank }) {
    const first = grp ? grp.list[0] : note;
    const cat = d ? d.cat : noteDrink(first)?.cat;
    const color = cat ? catOf(cat).c : "#2c7356";
    const name = d ? d.name : grp ? grp.name : note.name;
    const sub = d ? [d.country, d.abv].filter(Boolean).join(" · ")
      : grp ? [originText(first), `기록 ${grp.list.length}개`].filter(Boolean).join(" · ")
      : [originText(note), note.memo].filter(Boolean).join(" · ");
    const t = d && triedInfo(d.id);
    const badge = note ? `<span class="t-badge">★${note.rating || 0}</span>`
      : grp ? (avgOf(grp.list) ? `<span class="t-badge">★${avgOf(grp.list).toFixed(1)}</span>` : "")
      : t ? `<span class="t-badge">기록 ${t.count}</span>` : "";
    const nd = first && (noteDrink(first) || D.find(x => keyOf(x.name) === keyOf(first.name)));
    const target = d ? `data-id="${esc(d.id)}"` : nd ? `data-id="${esc(nd.id)}"` : `data-group="${esc(groupKey(first))}"`;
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
    const kinds = new Set(notes.map(groupKey));
    const avg = avgOf(notes);
    const last = lastPlaced();
    // 술 목록 전체 수와 모두의 기록에 실제로 올라온 술 수 (둘 다 자동으로 셈)
    // 기본 도감 + 세계 술 (양쪽에 다 있는 술은 한 번만)
    const allDrinks = BR.length + D.filter(d => !BR.some(b => keyOf(b.n) === keyOf(d.name))).length;
    const allLands = new Set([...BR.map(b => b.c), ...D.map(drinkOrigin).filter(Boolean)]).size;
    const catalog = `<p class="spot-cat">등록된 술 <b>${allDrinks.toLocaleString("ko")}</b>종 · ${allLands}개국${net.state === "ok" ? ` · 기록된 술 <b>${kinds.size}</b>종` : ""}</p>`;
    const share = net.state === "ok" ? `<button class="btn glass" type="button" data-share>친구에게 링크 보내기</button>` : "";
    $("#spot-info").innerHTML = notes.length ? `
      <p class="kicker">함께 채우는 세계 술 지도</p>
      <h1>${visited.length}개 나라의 술 ${kinds.size}종</h1>
      ${last ? `<p class="spot-last">최근 · ${esc(last.name)} · ${esc(originText(last))} ★${last.rating || 0}</p>` : ""}
      <dl class="spot-figs">
        <div><dt>나라</dt><dd>${visited.length}</dd></div>
        <div><dt>술</dt><dd>${kinds.size}</dd></div>
        <div><dt>기록</dt><dd>${notes.length}</dd></div>
        <div><dt>평균 별점</dt><dd>★${avg.toFixed(1)}</dd></div>
      </dl>
      ${catalog}
      <div class="spot-btns"><button class="btn gold" type="button" data-start="">＋ 기록 올리기</button>${share}<a class="btn glass" href="#map">지도 자세히</a></div>`
      : `
      <p class="kicker">함께 채우는 세계 술 지도</p>
      <h1>${net.state === "nokey" ? "공유 링크로<br>들어와 주세요" : "마셔 본 술로<br>모두의 지도를 채워 보세요"}</h1>
      <p class="spot-last">${esc(stateMsg("기록을 올리면 그 술을 만든 나라가 금색으로 칠해져요. 이름은 남지 않아요."))}</p>
      ${catalog}
      <div class="spot-btns">${net.state === "nokey" ? "" : `<button class="btn gold" type="button" data-start="">＋ 첫 기록 올리기</button>`}${share}<a class="btn glass" href="#dogam">도감 둘러보기</a></div>`;
  }
  async function copyShare() {
    const link = shareLink();
    try { await navigator.clipboard.writeText(link); toast("링크를 복사했어요. 이 링크가 있는 사람은 누구나 들어올 수 있어요."); }
    catch (e) { prompt("이 링크를 복사해서 보내 주세요", link); }
  }
  document.addEventListener("click", e => { if (e.target.closest("[data-share]")) copyShare(); });

  // ── 세계 진행률 ──
  // 나라 목록(data/countries.js)의 190곳과 대륙 묶음 기준으로, 모두의 기록에 술이 있는 나라를 셉니다.
  const CONTS = (Array.isArray(window.CONTINENTS) ? window.CONTINENTS : []).map(([k, n, codes]) => ({ k, n, codes: codes.filter(c => NAME[c]) }));
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  function renderProgress() {
    const visited = new Set(notes.map(drankIn).filter(Boolean));
    const conts = CONTS.map(c => ({ ...c, got: c.codes.filter(code => visited.has(code)).length }));
    const total = CONTS.reduce((t, c) => t + c.codes.length, 0) || COUNTRY_LIST.length;
    const v = visited.size, p = pct(v, total);
    const done = MUST.filter(m => m.drinks.every(x => triedMust(x).length)).length;
    $("#prog").innerHTML = `
      <div class="prog-main">
        <h2 id="prog-h" class="kicker">함께 채운 세계 진행률</h2>
        <p class="prog-big"><b>${v}</b>곳 <span>/ ${total}곳 · ${p}%</span></p>
        <div class="bar" role="img" aria-label="${total}곳 중 ${v}곳, ${p}퍼센트"><i style="width:${v ? Math.max(p, 1) : 0}%"></i></div>
        <ul class="conts">${conts.map(c => `
          <li class="${c.got ? "on" : ""}"><span>${esc(c.n)}</span><b>${c.got}<small>/${c.codes.length}</small></b>
            <div class="bar sm"><i style="width:${c.got ? Math.max(pct(c.got, c.codes.length), 2) : 0}%"></i></div></li>`).join("")}
        </ul>
        <p class="prog-note">지도에 있는 나라·지역 ${total}곳 중 술 기록이 있는 곳 · 꼭 마셔볼 술을 모두 채운 나라 ${done}/${MUST.length}</p>
      </div>`;
  }

  function renderRows() {
    const recent = notes.slice().sort(byNewest).slice(0, 12);
    const groups = new Map();
    notes.forEach(n => { const k = groupKey(n); if (!groups.has(k)) groups.set(k, { name: findBrand(n.name)?.n || n.name, list: [] }); groups.get(k).list.push(n); });
    const popular = [...groups.values()].sort((a, b) => b.list.length - a.list.length || avgOf(b.list) - avgOf(a.list)).slice(0, 10);
    const best = [...groups.values()].filter(x => avgOf(x.list)).sort((a, b) => avgOf(b.list) - avgOf(a.list) || b.list.length - a.list.length).slice(0, 10);
    const trending = (window.TRENDING || []).map(id => byId[id]).filter(Boolean);
    // 아직 기록이 없는 나라. 누르면 그 나라의 꼭 마셔볼 술이 나와요.
    const visited = new Set(notes.map(drankIn).filter(Boolean));
    const nextTrip = MUST.filter(m => !visited.has(m.code)).slice(0, 14);
    $("#rows").innerHTML = [
      row("row-recent", "방금 올라온 기록", "모두의 기록 최신순 · 이름 없이 올라가요", recent.map(n => tile({ note: n }))),
      popular.length >= 3
        ? row("row-hot", "많이 기록된 술", "기록이 많은 순서", popular.map((grp, i) => tile({ grp, rank: i + 1 })))
        : row("row-hot", "지금 뜨는 술", "잔로그가 고른 요즘 주목받는 술이에요. 기록이 쌓이면 실제 순위로 바뀌어요.", trending.map((d, i) => tile({ d, rank: i + 1 }))),
      best.length >= 3 ? row("row-best", "별점 높은 술", "평균 별점 순서", best.map(grp => tile({ grp }))) : "",
      row("row-start", "처음이라면 이 술부터", "도감에서 고른 입문하기 좋은 술", STARTERS.map(id => byId[id]).filter(Boolean).map(d => tile({ d }))),
      row("row-trip", "아직 비어 있는 나라의 술", "기록이 없는 나라에서 꼭 마셔봐야 할 술", nextTrip.map(m => countryTile(m)))
    ].join("");
  }

  async function renderHome() {
    renderOld();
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
    if (t) { if (t.dataset.trip) showTrip(t.dataset.trip); else if (t.dataset.id) openDetail(t.dataset.id); return; } // data-group은 아래 공통 처리
    if (e.target.closest("[data-start]")) { startNote(); return; }
    const p = e.target.closest("#spot-svg path[data-iso]");
    if (p && NAME[p.dataset.iso]) { mapState.sel = p.dataset.iso; location.hash = "#map"; }
  });

  // ── 화면 전환 ──
  const VIEWS = ["home", "dogam", "map", "notes"];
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
    renderDogam(); renderNotes();
    if (!$("#view-map").hidden) renderMap();
    if (!$("#view-home").hidden) renderHome();
  }

  // ── 이벤트 연결 ──
  $("#q").addEventListener("input", e => { view.q = e.target.value; view.shown = PAGE; renderDogam(); });
  $("#cat-chips").addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if (b) { view.cat = b.dataset.cat; view.shown = PAGE; renderChips(); renderDogam(); } });
  $("#region-chips").addEventListener("click", e => { const b = e.target.closest("[data-region]"); if (b) { view.region = b.dataset.region; view.shown = PAGE; renderChips(); renderDogam(); } });
  $("#dogam-more").addEventListener("click", () => {
    const before = $("#dogam-grid").children.length;
    view.shown += PAGE; renderDogam();
    $("#dogam-grid").children[before]?.focus({ preventScroll: true }); // 키보드로 이어서 볼 수 있게
  });
  document.addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openDetail(c.dataset.id); });

  function pickBottle(g) {
    view.cat = g.dataset.cat; view.region = "all"; view.q = ""; view.shown = PAGE; $("#q").value = "";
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
  loadEntries();
}
