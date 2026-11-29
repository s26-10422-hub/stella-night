// 2026-11-24: 추천곡 59개 YouTube 영상 제목·채널·공개 상태 재대조. 기존 영상 연결은 유지.
export type MusicVideo = { id: string; source: string };
const official = (id: string, page: number): MusicVideo => ({ id, source: `https://stellive.me/music/${page}` });
// 공식 채널 영상 제목·채널명도 YouTube에서 교차 확인.
const channel = (id: string): MusicVideo => ({ id, source: "https://vvave.live/c/2" });
export const musicVideos: Record<string, Record<string, MusicVideo>> = {
  stellive: { "STAR TRAIL (스타트레일)": official("v094-E3Pmtk", 11838), Twinkle: channel("he2W_4xY5Zo"), "セカイ(SEKAI)": official("hGzklPRul4w", 9953) },
  everys: { "팝핀 캔디☆피버! [Poppin' Candy☆Fever!]": official("NYN7FHVktsk", 8764) },
  "member-1": { "내꺼 하는 법": official("pkypi5nXSYM", 482), "베텔기우스": official("YJJbVAPTZLg", 434), "굿바이 선언": official("ZokeGI54Kqo", 451), "긍지높은 아이돌 誇り高きアイドル": official("UKzvG2SP5wg", 432) },
  "member-2": { "별자리가 될 수 있다면 (星座になれたら)": official("eeIMg68ug9Y", 7406), "푸른 하늘의 랩소디 [青空のラプソディ]": official("Xo1Q-RPAk2c", 11513), "Booo!": official("VITNdv2ZywY", 12874) },
  universe: { "마음악보": official("yiprl7-dU04", 12267), Universe: official("CbuiRlGeA-g", 5946), "Stars Align": official("Jt6UCd7JhAA", 2105) },
  "member-4": { "봄꿈": official("_8uoathMY0A", 3344), "퀘스천 (Question)": official("Y3McmrSFy1E", 474), "츄 다양성 (ちゅ、多様性)": official("0nVQggWAzyE", 1568), Pale: { id: "pnU-h63twZM", source: "https://www.youtube.com/watch?v=pnU-h63twZM" } },
  "member-5": { "Festa!": official("3_0Ut2tlxLM", 3246), Drowning: official("CyOAmEihVHs", 2735), "출항 [抜錨(발묘)]": official("R_B4tmy2DVA", 8958), "선잠": official("t6EzltrzGNo", 1709), Surges: official("q2uHl6EJh-k", 7454) },
  "member-6": { "여로": official("G5tTozKJRD4", 3740), "낮에 뜨는 달": official("5j8voUwxzmU", 500), "Number one rockstar": official("e2Jn_8JWtNw", 9322), "새봄의 노래 (Beginning)": official("x534cEGwAEA", 5981) },
  "member-3": { "하나(夏拏)": official("rQaluJS-Tc0", 3152), "낙향(都落ち)": official("gBWIv6NvLcU", 473), "계절범죄": official("7idkUwtf-0I", 9952), "Orange(オレンジ)": official("DzSb5b8ehdg", 5306) },
  cliche: { "유성우": official("XR81lQrRceg", 11841), "Our Tales": official("GN-rdF8tEpU", 3006), "언노운 마더구스 (アンノウン・マザーグース)": official("xqaLEv-Vff4", 5638) },
  "member-8": { "Maid My Way": official("ZYSQLv_L26Y", 12882), "To. X": official("ItUC9TPcb08", 4245), "물떼새(千鳥)": official("y1nUYj_D1Es", 12436), STAY: official("KSCTkOn5Niw", 8497) },
  "member-9": { "Hush Trap": official("jvZRK7W7S9Y", 12881), "비행정 [飛行艇]": official("YC-QnlIEbJU", 4130), Enemy: official("8vQfO5tT85k", 6332), RAIN: official("aurVmylo4_Y", 9587), "논블레스 오블리주": official("YXIz7U42pgk", 13630) },
  "member-7": { "베리베리스트로베리 'Berry Verry Strawberry'": official("nsZmnwC9ukE", 12879), "여우비": official("sWZoIawG0tA", 2890), "DAYBREAK FRONTLINE": official("I8hFyN32Ysk", 9950), "Leo (レオ)": official("G5A-UDCxUiI", 3261) },
  "member-10": { "악당주의보": official("P_oxx3_VpIY", 12876), Henceforth: official("apj5_-osMd4", 5902), "목마름을 외치다 (カワキヲアメク)": official("eYaX9aDtlmA", 8766), "숨바꼭질 [かくれんぼ]": official("fLLX2R-RwVE", 11514) },
  abyss: { "별이 시작되는 곳 (Where Stars Begin)": channel("EKEts5IShas") },
  "member-11": { "제육감 [第六感]": official("MZNKiadMo3U", 14554) },
  "member-12": { "호랑풍류가": official("iAoU1UGPoXc", 14555) },
  "member-13": { "유령이 되고싶어 [ゆうれいになりたい]": official("ouKcRBeyKbk", 14692) },
  "member-14": { "도쿄 테디베어 [東京テディベア]": official("rKQptWhAvO0", 14693) },
  mystic: { "점묘의 노래 (点描の唄)": official("QDIdN_eBvl0", 3644) },
  "member-15": { "最終花": official("ajDAmJYPQ-U", 498), "怪獣の花唄": official("of5l0st1kA8", 1375), "ERROR": official("eNlXPUp9WBw", 440), "逆光": official("q-QjjmJjU_8", 2440) },
};
