// Slide text in both languages. Every number comes from data/deck.json.

export const TOPICS = {
  "Content Creation & Copywriting": { ko: "글쓰기·콘텐츠", en: "Writing & content" },
  "Education & Learning": { ko: "교육·학습", en: "Education" },
  "Software Development": { ko: "소프트웨어 개발", en: "Software development" },
  "Research & Intelligence": { ko: "리서치", en: "Research" },
  "Hobbies & Lifestyle": { ko: "취미·생활", en: "Hobbies & lifestyle" },
  "Business Process & Operations": { ko: "업무 운영", en: "Business operations" },
  "Document Processing & Extraction": { ko: "문서 처리", en: "Document processing" },
  "Data Analysis & Business Intelligence": { ko: "데이터 분석", en: "Data analysis" },
};

export const USES = {
  work: { ko: "업무", en: "Work" },
  coursework: { ko: "과제", en: "Coursework" },
  personal: { ko: "개인", en: "Personal" },
};

export const TYPES = {
  coursework: { ko: "공부형", en: "Study" },
  work: { ko: "업무형", en: "Work" },
  personal: { ko: "개인형", en: "Personal" },
};

const UI = {
  ko: {
    eyebrow: "데이터 분석 발표 · Anthropic Economic Index",
    deckTitle: "사람들은 AI를\n어디에 쓸까?",
    sub: "What do people use AI for?",
    presenter: "발표",
    student: "학번",
    plan: "발표 순서",
    code: "Colab 코드",
    lang: "English",
    start: "처음",
  },
  en: {
    eyebrow: "Data analysis presentation · Anthropic Economic Index",
    deckTitle: "What do people\nuse AI for?",
    sub: "사람들은 AI를 어디에 쓸까?",
    presenter: "Presenter",
    student: "Student ID",
    plan: "Outline",
    code: "Colab code",
    lang: "한국어",
    start: "Start",
  },
};

export function ui(lang) {
  return UI[lang];
}

const pct = (v) => Math.round(v);

export function makeSlides(d, lang) {
  const ko = lang === "ko";
  const c = d.countries;
  const slides = [
    {
      id: "title",
      offRoute: true,
      stop: UI[lang].start,
    },
    {
      id: "data",
      stop: ko ? "데이터" : "Data",
      plan: ko ? "무엇을 측정했나" : "What was measured",
      value: d.rows.toLocaleString("en-US"),
      unit: ko ? "행" : "rows",
      caption: ko
        ? "AI 대화를 요약한 공개 데이터입니다. 한 행은 사람이 아니라 측정값 하나입니다."
        : "Open data that summarizes AI conversations. A row is one measurement, not one person.",
      figureTitle: ko ? "한 행을 읽는 방법" : "How to read one row",
      legend: ko
        ? "출처: Anthropic Economic Index (2026-06-26 공개, CC-BY). Claude 대화, 2026년 5월."
        : "Source: Anthropic Economic Index (released 2026-06-26, CC-BY). Claude conversations, May 2026.",
      code: "df = pd.read_csv(url)\ndf.shape   # (1636573, 10)\ndf.info()  # no empty cells",
    },
    {
      id: "world",
      stop: ko ? "세계" : "World",
      plan: ko ? "가장 많은 용도" : "The most common use",
      value: d.world.topics[0].pct.toFixed(1),
      unit: ko ? "% 글쓰기" : "% writing",
      caption: ko
        ? "세계에서 가장 많은 용도는 글쓰기입니다. 대화 4건 중 1건에 가깝습니다."
        : "Writing is the number one use worldwide: almost one conversation in four.",
      figureTitle: ko ? "세계: 무엇을 요청하나 (대화 비중 %)" : "World: what people ask for (% of conversations)",
      legend: ko ? "상위 6개 주제가 전체의 약 70%를 차지합니다." : "The top six topics cover about 70% of everything.",
      code: "world = topics.loc['GLOBAL'].sort_values(ascending=False)\nsns.barplot(x=top.values, y=top.index)",
    },
    {
      id: "countries",
      map: "coursework",
      stop: ko ? "국가" : "Countries",
      plan: ko ? "나라마다 다른 목적" : "Purpose differs by country",
      value: `${pct(c.JPN.coursework)}–${pct(c.TUN.coursework)}`,
      unit: ko ? "% 과제" : "% coursework",
      caption: ko
        ? "목적은 나라마다 다릅니다. 과제 비중은 일본 6%에서 튀니지 52%까지 벌어집니다."
        : "The purpose differs by country. Coursework runs from 6% in Japan to 52% in Tunisia.",
      figureTitle: ko ? "대화 중 과제의 비중 (%)" : "Share of conversations that are coursework (%)",
      legend: ko
        ? "색이 진할수록 과제 비중이 높습니다. 회색은 공개되지 않은 나라입니다."
        : "Darker means a higher coursework share. Gray countries are not published.",
      code: "px.choropleth(map_df, locations='geo_id',\n              color='coursework')",
    },
    {
      id: "types",
      map: "types",
      stop: ko ? "유형" : "Types",
      plan: ko ? "121개국을 세 유형으로" : "121 countries in three types",
      value: "3",
      unit: ko ? "가지 유형" : "types",
      caption: ko
        ? "K-means로 121개국을 묶었습니다. 적게 쓰는 나라는 공부, 많이 쓰는 나라는 개인 용도가 많습니다."
        : "K-means groups the 121 countries. Low-use countries study with it; high-use countries use it for personal life.",
      figureTitle: ko ? "용도로 나눈 세 가지 국가 유형" : "Three types of countries, by what AI is used for",
      legend: ko
        ? `실루엣 점수: k=2일 때 ${d.silhouette[2].toFixed(2)}, k=3일 때 ${d.silhouette[3].toFixed(2)}. 해석이 더 쉬운 k=3을 골랐습니다.`
        : `Silhouette score: ${d.silhouette[2].toFixed(2)} for k=2, ${d.silhouette[3].toFixed(2)} for k=3. We chose k=3 because it is easier to interpret.`,
      code: "X = use_c[['work', 'coursework', 'personal']]\nmodel = KMeans(n_clusters=3, random_state=0)\ngroups['cluster'] = model.fit_predict(X)",
    },
    {
      id: "korea",
      stop: ko ? "한국" : "Korea",
      plan: ko ? "많이 쓰고, 일에 쓴다" : "Heavy use, for work",
      value: String(d.korea.indexRank),
      unit: ko ? `위 / ${d.nCountries}개국` : `th of ${d.nCountries}`,
      caption: ko
        ? "한국은 인구에 비해 많이 쓰는 나라입니다. 글쓰기와 리서치가 세계보다 많고, 교육은 적습니다."
        : "Korea uses AI heavily for its population. More writing and research than the world, less education.",
      figureTitle: ko ? "무엇을 요청하나: 한국과 세계 (%)" : "What people ask for: Korea and the world (%)",
      legend: ko ? "순위는 121개국 중 한국의 위치입니다." : "Rank is Korea's position among the 121 countries.",
      code: "both = pd.DataFrame({'World': topics.loc['GLOBAL'],\n                     'Korea': topics.loc['KOR']})\nboth.plot.bar()",
    },
    {
      id: "regions",
      map: "korea",
      stop: ko ? "지역" : "Regions",
      plan: ko ? "수도권과 그 밖의 지역" : "Capital area and the rest",
      value: `${pct(d.capital.coursework)} → ${pct(d.rest.coursework)}`,
      unit: ko ? "% 과제" : "% coursework",
      caption: ko
        ? "같은 패턴이 한국 안에서도 보입니다. 수도권은 업무, 그 밖의 지역은 과제 비중이 높습니다."
        : "The same pattern appears inside Korea. The capital area works with it; the other regions study more.",
      figureTitle: ko ? "17개 시·도의 과제 비중 (%)" : "Coursework share in the 17 regions (%)",
      legend: ko
        ? "작은 지역은 대화 수가 적어서 2~3%p 차이는 큰 의미가 없습니다."
        : "Small regions have few conversations, so a gap of 2–3 points means little.",
      code: "kr.groupby('area')[['work', 'coursework']].mean()",
    },
    {
      id: "end",
      stop: ko ? "결론" : "Conclusion",
      plan: ko ? "질문에 대한 답" : "The answer",
      value: ko ? "적게 쓰는 곳은 공부,\n많이 쓰는 곳은 일과 생활" : "Where use is low, study.\nWhere it is high, work and life.",
      bookend: true,
      unit: "",
      caption: ko
        ? "가장 많은 용도는 어디서나 글쓰기입니다. 하지만 목적은 장소에 따라 달라집니다."
        : "Writing is the top use everywhere. But the purpose changes with the place.",
      figureTitle: ko ? "네 단계에서 본 답" : "The answer at four zoom levels",
      legend: "",
      code: "",
    },
  ];
  let n = 0;
  for (const s of slides) if (!s.offRoute) s.badge = String(++n).padStart(2, "0");
  return slides;
}
