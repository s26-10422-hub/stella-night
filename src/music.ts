// 연결된 YouTube 제목의 곡명 부분을 사용. 임의 번역·가수·Cover 표기는 제외.
export type MusicTrack = { title: string; alternatives?: string[]; candidate?: boolean };
export type MusicCollection = { id: string; name: string; group: string; memberId?: number; tracks: MusicTrack[] };
const songs = (...titles: string[]): MusicTrack[] => titles.map(title => ({ title }));

export const musicCollections: MusicCollection[] = [
  { id: "stellive", name: "스텔라이브", group: "단체", tracks: songs("STAR TRAIL (스타트레일)", "Twinkle", "セカイ(SEKAI)") },
  { id: "everys", name: "애버리스", group: "1기", tracks: songs("팝핀 캔디☆피버! [Poppin' Candy☆Fever!]") },
  { id: "member-1", name: "아야츠노 유니", memberId: 1, group: "1기", tracks: songs("내꺼 하는 법", "베텔기우스", "굿바이 선언", "긍지높은 아이돌 誇り高きアイドル") },
  { id: "member-2", name: "사키하네 후야", memberId: 2, group: "1기", tracks: songs("별자리가 될 수 있다면 (星座になれたら)", "푸른 하늘의 랩소디 [青空のラプソディ]", "Booo!") },
  { id: "universe", name: "유니버스", group: "2기", tracks: songs("마음악보", "Universe", "Stars Align") },
  { id: "member-4", name: "네네코 마시로", memberId: 4, group: "2기", tracks: songs("봄꿈", "퀘스천 (Question)", "츄 다양성 (ちゅ、多様性)", "Pale") },
  { id: "member-5", name: "아카네 리제", memberId: 5, group: "2기", tracks: songs("Festa!", "Drowning", "출항 [抜錨(발묘)]", "선잠") },
  { id: "member-6", name: "아라하시 타비", memberId: 6, group: "2기", tracks: songs("여로", "낮에 뜨는 달", "Number one rockstar", "새봄의 노래 (Beginning)") },
  { id: "member-3", name: "시라유키 히나", memberId: 3, group: "2기", tracks: songs("하나(夏拏)", "낙향(都落ち)", "계절범죄", "Orange(オレンジ)") },
  { id: "cliche", name: "클리셰", group: "3기", tracks: songs("유성우", "Our Tales", "언노운 마더구스 (アンノウン・マザーグース)") },
  { id: "member-8", name: "아오쿠모 린", memberId: 8, group: "3기", tracks: songs("Maid My Way", "To. X", "물떼새(千鳥)", "STAY") },
  { id: "member-9", name: "하나코 나나", memberId: 9, group: "3기", tracks: songs("Hush Trap", "비행정 [飛行艇]", "Enemy", "RAIN") },
  { id: "member-7", name: "텐코 시부키", memberId: 7, group: "3기", tracks: songs("베리베리스트로베리 'Berry Verry Strawberry'", "여우비", "DAYBREAK FRONTLINE", "Leo (レオ)") },
  { id: "member-10", name: "유즈하 리코", memberId: 10, group: "3기", tracks: songs("악당주의보", "Henceforth", "목마름을 외치다 (カワキヲアメク)", "숨바꼭질 [かくれんぼ]") },
  { id: "abyss", name: "어비스", group: "4기", tracks: songs("별이 시작되는 곳 (Where Stars Begin)") },
  { id: "member-11", name: "시즈키 토아", memberId: 11, group: "4기", tracks: songs("제육감 [第六感]") },
  { id: "member-12", name: "코가네 랑", memberId: 12, group: "4기", tracks: songs("호랑풍류가") },
  { id: "member-13", name: "하나요 히요리", memberId: 13, group: "4기", tracks: songs("유령이 되고싶어 [ゆうれいになりたい]") },
  { id: "member-14", name: "토키노 메리", memberId: 14, group: "4기", tracks: songs("도쿄 테디베어 [東京テディベア]") },
  { id: "mystic", name: "구 미스틱", group: "졸업", tracks: songs("점묘의 노래 (点描の唄)") },
  { id: "member-15", name: "아이리 칸나", memberId: 15, group: "졸업", tracks: songs("最終花", "怪獣の花唄", "ERROR", "逆光") },
];
