// 기본 정보는 사용자가 제공한 「스텔라이브 멤버 도감」(2026-11-17) 기준이에요.
// 종족과 정확한 오시마크는 이후 사용자가 채팅으로 제공한 표를 우선해요.
// 외부 출처를 별도로 검증한 결과가 아니며, HEX 값은 화면 연출용이에요.
export type Member = {
  id: number;
  name: string;
  group: string;
  unit: string;
  color: string;
  birthday: string;
  intro: string;
  story: string;
  species: string;
  speciesNote?: string;
  height?: string;
  age?: string;
  fan?: string;
  marks?: string;
  marksLabel?: string;
  palette?: string;
  debut?: string;
  graduation?: string;
  official?: string;
  note?: string;
  page: number;
};

export const groups = ["모든 별", "대표", "1기", "2기", "3기", "4기", "졸업"];
export const sourceLabel = "제공된 멤버 도감 · 2026년 11월 17일 기준";
export function matchesGroup(member: Member, group: string) {
  return group === "모든 별" ? member.group !== "졸업" : member.group === group;
}

export const members: Member[] = [
  {
    id: 0, name: "강지", group: "대표", unit: "스텔라이브 대표", color: "#c6b2ff", birthday: "11월 15일",
    intro: "스텔라이브 대표 · 스트리머", species: "인간", speciesNote: "소속 멤버의 세계관과 별개", marks: "미확인",
    story: "스텔라이브의 대표이다. 기수별 세계관을 가진 캐릭터 멤버와 구분하여 소개하였다.",
    note: "오시마크 미확인 · 별의 색상은 화면 연출용", page: 3,
  },
  {
    id: 1, name: "아야츠노 유니", group: "1기", unit: "Everys", color: "#c9dafa", birthday: "5월 21일",
    intro: "봉인에서 깨어난 혼혈 유니콘", species: "혼혈 유니콘",
    story: "인간 문화에 녹아드는 혼혈 유니콘이다. 순수함과 타락 사이의 선택을 맡았다.",
    height: "150cm", age: "4살", fan: "아르냥", marks: "☪️🤍", marksLabel: "별과 초승달 · 흰 하트", palette: "흰색 · 하늘색 · 라일락", debut: "2023년 1월 8일", official: "https://stellive.me/yuni", page: 5,
  },
  {
    id: 2, name: "사키하네 후야", group: "1기", unit: "Everys", color: "#be9bf5", birthday: "7월 7일",
    intro: "한때 별이었던 마룡", species: "용(마룡)",
    story: "한때 별이었던 마룡이다. Everys의 편입 멤버로 합류하였다.",
    height: "162.8cm (굽 포함)", age: "2,000살 이상", fan: "바쿠", marks: "💜🐲", marksLabel: "보라 하트 · 용 얼굴", palette: "보라 · 검정 · 금색", debut: "2025년 9월 20일 (편입)", official: "https://stellive.me/huya", page: 6,
  },
  {
    id: 3, name: "시라유키 히나", group: "2기", unit: "Universe", color: "#e1b7c6", birthday: "1월 5일",
    intro: "다시 아이돌의 꿈을 만난 소녀", species: "인간",
    story: "아이돌을 꿈꿨으나 한차례 꿈을 포기한 소녀이다. 친구의 제보로 노래 영상이 알려지면서 아이돌 프로덕션에 합류하였다.",
    height: "156cm", age: "18살", fan: "해둥이", marks: "🎀❄️", marksLabel: "리본 · 눈송이", palette: "검정 · 아이보리 · 버건디", debut: "2023년 6월 10일", official: "https://stellive.me/hina", page: 8,
  },
  {
    id: 4, name: "네네코 마시로", group: "2기", unit: "Universe", color: "#d9dce6", birthday: "2월 22일",
    intro: "동료를 찾아 지구에 온 고양이", species: "고양이",
    story: "임무를 받고 지구로 내려온 고양이이다. 동료를 찾는 탐지기를 잃고 헤매던 중 스텔라이브를 발견하였다.",
    height: "160cm", age: "2살", fan: "마로", marks: "🧇🥛", marksLabel: "와플 · 우유", palette: "검정 · 은회색 · 빨강", debut: "2023년 6월 10일", official: "https://stellive.me/mashiro", page: 9,
  },
  {
    id: 5, name: "아카네 리제", group: "2기", unit: "Universe", color: "#ef8d9f", birthday: "10월 1일",
    intro: "아이돌을 동경하는 혼혈 뱀파이어", species: "혼혈 뱀파이어",
    story: "흡혈보다 음악을 더 좋아하는 혼혈 뱀파이어이다. 그 탓에 성에서 멸시받고 쫓겨났다.",
    height: "165cm", age: "700살", fan: "피엔나", marks: "🍷🩸", marksLabel: "와인 · 핏방울", palette: "검정 · 빨강", debut: "2023년 6월 11일", official: "https://stellive.me/lize", page: 10,
  },
  {
    id: 6, name: "아라하시 타비", group: "2기", unit: "Universe", color: "#97d6f2", birthday: "9월 7일",
    intro: "하늘 도시의 보물을 좇는 길 잃은 사냥꾼", species: "이세계인",
    story: "유명한 보물사냥꾼을 꿈꾸었다. 하늘 도시의 보물을 훔쳐 달아나다 길을 잃고 영역 밖으로 떨어졌다.",
    height: "150cm", age: "16살", fan: "뿡댕이", marks: "🧭🌊", marksLabel: "나침반 · 파도", palette: "하늘색 · 흰색 · 은회색", official: "https://stellive.me/tabi", page: 11,
  },
  {
    id: 7, name: "텐코 시부키", group: "3기", unit: "Cliché", color: "#c8b3f3", birthday: "3월 21일",
    intro: "게임에 빠진 천 년의 여우신", species: "여우신",
    story: "천 년 넘게 같은 일상을 보내던 여우신이다. 주인 잃은 게임기를 계기로 게임에 빠졌으며 스텔라이브를 만나게 되었다.",
    height: "157cm", age: "1,000살 · 설정 표기 10살", fan: "이나리", marks: "⛩️🕹️", marksLabel: "신사 · 조이스틱", palette: "라일락 · 흰색 · 빨강", debut: "2024년 5월 18일", official: "https://stellive.me/shibuki", page: 13,
  },
  {
    id: 8, name: "아오쿠모 린", group: "3기", unit: "Cliché", color: "#89b5f8", birthday: "5월 3일",
    intro: "팬을 진심으로 모시는 아이돌 지망생", species: "인간",
    story: "메이드 콘셉트 지하 아이돌 활동이 해체된 뒤, 팬을 진심으로 모시는 아이돌로 성공하고자 스텔라이브에 합류하였다.",
    height: "160cm", age: "영원한 17살", fan: "쿠리미", marks: "☁️🛼", marksLabel: "구름 · 롤러스케이트", palette: "파랑 · 흰색 · 검정", debut: "2024년 5월 18일", official: "https://stellive.me/rin", page: 14,
  },
  {
    id: 9, name: "하나코 나나", group: "3기", unit: "Cliché", color: "#f2a4d0", birthday: "8월 7일",
    intro: "정체를 숨긴 전 비밀요원", species: "인간",
    story: "에이전트 컴퍼니 소속의 전 비밀요원이다. 임무 실패 뒤 정체를 숨기고 스텔라이브에 합류하였다.",
    height: "142cm", age: "불명", fan: "페토", marks: "🐰🔫", marksLabel: "토끼 · 물총", palette: "분홍 · 검정", debut: "2024년 5월 19일", official: "https://stellive.me/nana", page: 15,
  },
  {
    id: 10, name: "유즈하 리코", group: "3기", unit: "Cliché", color: "#9ce2ca", birthday: "4월 13일",
    intro: "다시 사람들을 구하려는 이세계 용사", species: "이세계인(용사)",
    story: "마왕을 물리친 용사이다. 자신을 기억해 주는 이가 없어 힘을 잃어감을 알게 되었다. 다시 사람들을 구하고자 스텔라이브에 합류하였다.",
    height: "158cm", age: "18살", fan: "치코", marks: "🍀⚔️", marksLabel: "네잎클로버 · 교차한 검", palette: "민트 · 흰색 · 은색", official: "https://stellive.me/riko", page: 16,
  },
  {
    id: 11, name: "시즈키 토아", group: "4기", unit: "ABYSS", color: "#ec9ccb", birthday: "11월 22일",
    intro: "퇴마 가문 출신 갸루 엑소시스트", species: "인간(퇴마사)",
    story: "봉인 사건 뒤 낮에는 학생, 밤에는 퇴마사로 살아갔다. 이후 아이돌 세계와 만나게 되었다.",
    height: "157cm", age: "19살", fan: "부마", marks: "🪦🩷", marksLabel: "비석 · 분홍 하트", palette: "검정 · 분홍 · 보라", debut: "2026년 10월 17일", official: "https://stellive.me/toa", page: 18,
  },
  {
    id: 12, name: "코가네 랑", group: "4기", unit: "ABYSS", color: "#b4b9c5", birthday: "8월 22일",
    intro: "산의 결계를 지키던 영물 호랑이", species: "영물 호랑이",
    story: "산의 결계를 지키던 영물 호랑이이다. 결계가 무너진 뒤 현대 세상에 적응하였다.",
    height: "145cm", age: "500살", fan: "호치", marks: "🐯⚠️", marksLabel: "호랑이 · 주의", palette: "은회색 · 금갈색 · 검정", debut: "2026년 10월 17일", official: "https://stellive.me/rang", page: 19,
  },
  {
    id: 13, name: "하나요 히요리", group: "4기", unit: "ABYSS", color: "#edc4e4", birthday: "3월 31일",
    intro: "잊힌 기억을 찾아 나선 놀이공원 지박령", species: "지박령",
    story: "버려진 놀이공원에 남겨진 지박령이다. 노랫소리에 이끌려 자신의 흔적과 남겨진 이유를 찾아 나섰다.",
    height: "161cm", age: "1,300살", fan: "도리", marks: "👻🌸", marksLabel: "유령 · 벚꽃", palette: "흰색 · 분홍 · 라일락", debut: "2026년 10월 18일", official: "https://stellive.me/hiyori", page: 20,
  },
  {
    id: 14, name: "토키노 메리", group: "4기", unit: "ABYSS", color: "#f2cb62", birthday: "6월 13일",
    intro: "정해진 운명을 거부한 저주인형", species: "저주인형",
    story: "꿈속에서 불운을 전하도록 만들어진 저주인형이다. 운명을 거부해 숨어 지냈으며, 노래로 저주 외의 감정도 전할 수 있음을 깨달았다.",
    height: "159cm", age: "300살", fan: "단추", marks: "🪡🧸", marksLabel: "실 꿰인 바늘 · 곰인형", palette: "노랑 · 아이보리 · 검정", debut: "2026년 10월 18일", official: "https://stellive.me/mary", page: 21,
  },
  {
    id: 15, name: "아이리 칸나", group: "졸업", unit: "구 1기 Mystic", color: "#bac2d3", birthday: "12월 2일",
    intro: "밤하늘에 남겨진 별의 기록", species: "용",
    story: "구 1기 Mystic 소속으로 활동한 용 캐릭터이다. 현역 멤버와 구분하여 졸업 멤버의 기록으로 정리하였다.",
    height: "155cm", fan: "비늘이", marks: "🐉💎", marksLabel: "용 · 보석", debut: "2023년 1월 7일", graduation: "2024년 12월 2일",
    note: "자료 내 대표 색감 미기재 · 별의 색상은 화면 연출용", page: 22,
  },
];
