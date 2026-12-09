import { TOPICS, USES, TYPES } from "./slides.js";

export const COLORS = { coursework: "#D97757", work: "#2F6FBF", personal: "#00A884" };
const RAMP = ["#F5DFD2", "#ECB79D", "#D97757", "#AE4E2C", "#742C15"];
const NO_DATA = "#E6E2D6";
const USE_ORDER = ["work", "personal", "coursework"];

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const topic = (name, lang) => TOPICS[name]?.[lang] ?? name;

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

function ramp(value, min, max) {
  const x = Math.min(1, Math.max(0, (value - min) / (max - min))) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(x));
  return mix(RAMP[i], RAMP[i + 1], x - i);
}

function bars(rows, max) {
  return `<ul class="comparison">${rows
    .map(
      (r) => `<li class="${r.cls || ""}" data-tip="${esc(r.label)}: ${r.text}">
        <span>${esc(r.label)}</span>
        <span class="track"><i style="width:${(100 * r.value) / max}%"></i></span>
        <strong>${r.text}</strong></li>`
    )
    .join("")}</ul>`;
}

function stack(use, lang, title) {
  const seg = USE_ORDER.map(
    (k) => `<i class="u-${k}" style="flex:${use[k]}" data-tip="${USES[k][lang]}: ${use[k].toFixed(1)}%">${Math.round(use[k])}</i>`
  ).join("");
  return `<div class="stack">${title ? `<h3>${esc(title)}</h3>` : ""}<div class="stack-bar">${seg}</div></div>`;
}

function useKey(lang) {
  return `<ul class="use-key">${USE_ORDER.map((k) => `<li class="u-${k}">${USES[k][lang]}</li>`).join("")}</ul>`;
}

export function figureHtml(id, d, lang) {
  const ko = lang === "ko";
  if (id === "data") {
    const k = d.korea;
    return `<div class="row-read">
        <dl class="row-fields">
          <div><dt>date_start</dt><dd>2026-05-01</dd></div>
          <div><dt>geo_id</dt><dd>KOR</dd></div>
          <div><dt>category_name</dt><dd>overall</dd></div>
          <div><dt>metric_id</dt><dd>use_case_work_pct</dd></div>
          <div class="focus"><dt>value</dt><dd>${k.work.toFixed(2)}</dd></div>
        </dl>
        <p class="row-sentence">${
          ko
            ? `2026년 5월, 한국에서 대화의 <b>${k.work.toFixed(2)}%</b>가 업무용이었습니다.`
            : `In May 2026, <b>${k.work.toFixed(2)}%</b> of conversations in Korea were for work.`
        }</p>
      </div>
      <div class="fact-tiles">
        <div class="fact-tile"><p class="fact-value">${d.nCountries}</p><h3>${ko ? "개 국가" : "countries"}</h3></div>
        <div class="fact-tile"><p class="fact-value">${d.nRegions}</p><h3>${ko ? "개 지역" : "regions"}</h3></div>
        <div class="fact-tile"><p class="fact-value">${d.nMetrics}</p><h3>${ko ? "개 지표" : "metrics"}</h3></div>
      </div>`;
  }
  if (id === "world") {
    const rows = d.world.topics.slice(0, 6).map((t, i) => ({
      label: topic(t.name, lang),
      value: t.pct,
      text: t.pct.toFixed(1),
      cls: i === 0 ? "hot" : "",
    }));
    return bars(rows, 26);
  }
  if (id === "korea") {
    const rows = d.korea.topics
      .slice(0, 5)
      .map((t) => {
        const up = t.korea > t.world;
        return `<li data-tip="${esc(topic(t.name, lang))}: ${ko ? "한국" : "Korea"} ${t.korea}%, ${ko ? "세계" : "world"} ${t.world}%">
          <span class="pair-label">${esc(topic(t.name, lang))}</span>
          <span class="pair-bars">
            <span class="pair-row kor"><i style="width:${(100 * t.korea) / 30}%"></i><b>${t.korea.toFixed(1)}</b></span>
            <span class="pair-row wld"><i style="width:${(100 * t.world) / 30}%"></i><b>${t.world.toFixed(1)}</b></span>
          </span>
          <span class="rank ${up ? "up" : "down"}">${ko ? `${t.rank}위` : `#${t.rank}`}</span></li>`;
      })
      .join("");
    return `<ul class="pairs">${rows}</ul>
      <ul class="pair-key"><li class="kor">${ko ? "한국" : "Korea"}</li><li class="wld">${ko ? "세계" : "World"}</li></ul>`;
  }
  if (id === "end") {
    const c = d.countries;
    const cards = [
      [ko ? "세계" : "World", `${d.world.topics[0].pct.toFixed(1)}%`, ko ? "글쓰기가 1위입니다" : "Writing is number one"],
      [
        ko ? "국가" : "Countries",
        `${Math.round(c.JPN.coursework)}–${Math.round(c.TUN.coursework)}%`,
        ko ? "과제 비중이 크게 다릅니다" : "Coursework share varies widely",
      ],
      [ko ? "한국" : "Korea", ko ? `${d.korea.indexRank}위` : `#${d.korea.indexRank}`, ko ? "많이 쓰고, 일에 씁니다" : "Heavy use, for work"],
      [
        ko ? "지역" : "Regions",
        `${Math.round(d.capital.coursework)} → ${Math.round(d.rest.coursework)}%`,
        ko ? "수도권 밖은 과제가 많습니다" : "More coursework outside the capital",
      ],
    ];
    return `<div class="answer-grid">${cards
      .map(([level, value, line], i) => `<div class="answer-card"><span class="answer-step">${i + 1}</span><h3>${level}</h3><p class="answer-value">${value}</p><p>${line}</p></div>`)
      .join("")}</div>`;
  }
  return "";
}

export function miniHtml(id, d, lang, maps) {
  const ko = lang === "ko";
  const c = d.countries;
  if (id === "data") {
    return `<div class="question-box"><h3>${ko ? "질문" : "Question"}</h3>
      <p>${ko ? "사람들은 AI를 <em>어디에</em> 쓸까?" : "<em>What</em> do people use AI for?"}</p>
      <p class="levels">${(ko ? ["세계", "국가", "한국", "지역"] : ["World", "Countries", "Korea", "Regions"]).join(" → ")}</p></div>`;
  }
  if (id === "world") {
    return stack(d.world.use, lang, ko ? "무엇을 위해 쓰나 (%)" : "What it is for (%)") + useKey(lang);
  }
  if (id === "countries") {
    const order = Object.keys(c).sort((a, b) => c[b].coursework - c[a].coursework);
    const pick = [...order.slice(0, 3), ...order.slice(-3)];
    const name = (iso) => maps.world[iso]?.[lang] ?? iso;
    return `<table><tr><th>${ko ? "국가" : "Country"}</th><th>${ko ? "과제 %" : "Coursework %"}</th></tr>${pick
      .map((iso, i) => `<tr class="${i < 3 ? "hot" : "cool"}"><td>${name(iso)}</td><td>${c[iso].coursework.toFixed(1)}</td></tr>${i === 2 ? '<tr class="gap"><td>⋮</td><td></td></tr>' : ""}`)
      .join("")}</table>`;
  }
  if (id === "types") {
    return `<table class="type-table"><tr><th>${ko ? "유형" : "Type"}</th><th>${ko ? "국가 수" : "Countries"}</th><th>${ko ? "사용 지수" : "Usage index"}</th></tr>${[
      "coursework",
      "work",
      "personal",
    ]
      .map((t) => `<tr><td><i class="swatch u-${t}"></i>${TYPES[t][lang]}</td><td>${d.types[t].n}</td><td>${d.types[t].index.toFixed(1)}</td></tr>`)
      .join("")}</table>
      <p class="sample">${ko ? "사용 지수 1.0 = 인구에 비례한 사용량. 한국은 <b>업무형</b>입니다." : "Usage index 1.0 = use in proportion to population. Korea is a <b>Work</b> country."}</p>`;
  }
  if (id === "korea") {
    return stack(d.korea, lang, ko ? "한국 (%)" : "Korea (%)") + stack(d.world.use, lang, ko ? "세계 (%)" : "World (%)") + useKey(lang);
  }
  if (id === "regions") {
    const rows = [
      { label: ko ? "수도권" : "Capital area", value: d.capital.coursework, text: d.capital.coursework.toFixed(1), cls: "cool" },
      { label: ko ? "그 밖의 지역" : "Rest of Korea", value: d.rest.coursework, text: d.rest.coursework.toFixed(1), cls: "hot" },
    ];
    const work = [
      { label: ko ? "수도권" : "Capital area", value: d.capital.work, text: d.capital.work.toFixed(1), cls: "work" },
      { label: ko ? "그 밖의 지역" : "Rest of Korea", value: d.rest.work, text: d.rest.work.toFixed(1), cls: "work dim" },
    ];
    return `<h3>${ko ? "과제 비중 (%)" : "Coursework (%)"}</h3>${bars(rows, 60)}<h3 class="second">${ko ? "업무 비중 (%)" : "Work (%)"}</h3>${bars(work, 60)}`;
  }
  if (id === "end") {
    return `<h3>${ko ? "한계" : "Limits"}</h3><ul class="takeaways">
      <li>${ko ? "한 가지 AI 제품(Claude)의 사용자만 보여 줍니다." : "One AI product (Claude) only."}</li>
      <li>${ko ? "한 달(2026년 5월)의 자료입니다." : "One month (May 2026)."}</li>
      <li>${ko ? "상관관계이며, 원인은 알 수 없습니다." : "Correlation, not cause."}</li>
    </ul>
    <p class="links"><a class="link" href="./ai_usage_breakdown.ipynb" download>${ko ? "Colab 노트북" : "Colab notebook"}</a>
    <a class="link" href="https://huggingface.co/datasets/Anthropic/EconomicIndex">${ko ? "데이터 출처" : "Dataset"}</a></p>`;
  }
  return "";
}

const WORLD_LABELS = {
  coursework: { TUN: [0, -14], IDN: [8, 26], JPN: [34, 4], USA: [0, 6], KOR: [-26, -10], BRA: [0, 4], IND: [0, 6], AUS: [0, 4], DZA: [-46, 6] },
  types: { KOR: [-22, -10], USA: [0, 6], JPN: [34, 4], IDN: [8, 26], BRA: [0, 4], IND: [0, 6], TUN: [0, -14] },
};

const REGION_OFFSETS = {
  "KR-11": [-6, -16], "KR-28": [-44, 2], "KR-41": [34, 26], "KR-50": [-6, -24], "KR-30": [12, 22], "KR-29": [-34, 4],
  "KR-27": [-2, 4], "KR-31": [34, 0], "KR-26": [30, 14], "KR-49": [0, 22], "KR-44": [-40, 14], "KR-43": [18, -18],
};

export function buildMaps(maps) {
  const world = Object.entries(maps.world)
    .map(([iso, g]) => `<path data-iso="${iso}" d="${g.d}"/>`)
    .join("");
  const korea = Object.entries(maps.korea)
    .map(([iso, g]) => `<path data-iso="${iso}" d="${g.d}"/>`)
    .join("");
  const [cx, cy] = maps.world.KOR.c;
  return `<svg class="world" viewBox="0 0 1000 425" preserveAspectRatio="xMidYMid meet">
      <g class="zoomer" style="transform-origin: ${cx}px ${cy}px; --zoom: translate(${500 - cx}px, ${212 - cy}px) scale(10)">
        <g class="land">${world}</g><g class="labels"></g>
      </g></svg>
    <svg class="korea" viewBox="40 -6 470 586" preserveAspectRatio="xMidYMid meet">
      <g class="land">${korea}</g><g class="labels"></g></svg>
    <div class="map-key"></div>`;
}

export function paintMaps(root, mode, d, maps, lang) {
  const ko = lang === "ko";
  const c = d.countries;
  if (mode !== "korea") {
    const labels = [];
    root.querySelectorAll(".world .land path").forEach((p) => {
      const iso = p.dataset.iso;
      const row = c[iso];
      const name = maps.world[iso][lang];
      p.classList.toggle("focus", iso === "KOR");
      if (!row || mode === "plain") {
        p.style.fill = mode === "plain" && iso === "KOR" ? COLORS.coursework : NO_DATA;
        p.dataset.tip = row ? name : `${name}: ${ko ? "자료 없음" : "not published"}`;
      } else if (mode === "coursework") {
        p.style.fill = ramp(row.coursework, 5, 52);
        p.dataset.tip = `${name}: ${ko ? "과제" : "coursework"} ${row.coursework.toFixed(1)}%`;
      } else {
        p.style.fill = COLORS[row.type];
        p.dataset.tip = `${name}: ${TYPES[row.type][lang]} · ${ko ? "사용 지수" : "usage index"} ${row.index.toFixed(2)}`;
      }
    });
    for (const [iso, [dx, dy]] of Object.entries(WORLD_LABELS[mode] || {})) {
      const [x, y] = maps.world[iso].c;
      const text = mode === "coursework" ? `${maps.world[iso][lang]} ${Math.round(c[iso].coursework)}%` : maps.world[iso][lang];
      labels.push(`<text class="${iso === "KOR" ? "focus" : ""}" x="${x + dx}" y="${y + dy}">${esc(text)}</text>`);
    }
    root.querySelector(".world .labels").innerHTML = labels.join("");
  }
  if (mode === "korea") {
    const labels = [];
    root.querySelectorAll(".korea .land path").forEach((p) => {
      const iso = p.dataset.iso;
      const r = d.regions[iso];
      p.style.fill = ramp(r.coursework, 12, 26);
      p.dataset.tip = `${r[lang]}: ${ko ? "과제" : "coursework"} ${r.coursework.toFixed(1)}% · ${ko ? "업무" : "work"} ${r.work.toFixed(1)}%`;
      const [x, y] = maps.korea[iso].c;
      const [dx, dy] = REGION_OFFSETS[iso] || [0, 0];
      const outside = dx || dy;
      labels.push(
        `<text class="${outside ? "out" : r.coursework > 19 ? "in dark" : "in"}" x="${x + dx}" y="${y + dy}">${esc(r[lang])} <tspan>${Math.round(r.coursework)}</tspan></text>`
      );
    });
    root.querySelector(".korea .labels").innerHTML = labels.join("");
  }
  const key = root.querySelector(".map-key");
  if (mode === "types") {
    key.innerHTML = ["coursework", "work", "personal"].map((t) => `<span><i class="swatch u-${t}"></i>${TYPES[t][lang]}</span>`).join("");
  } else if (mode === "coursework" || mode === "korea") {
    const [lo, hi] = mode === "korea" ? [12, 26] : [5, 52];
    key.innerHTML = `<span>${lo}%</span><i class="scale"></i><span>${hi}%</span>`;
  } else key.innerHTML = "";
}
