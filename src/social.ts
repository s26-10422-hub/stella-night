export const providers = ["youtube", "chzzk"] as const;
export type Provider = typeof providers[number];
export type StatState = "ready" | "stale" | "missing_key" | "unverified" | "unavailable" | "error" | "hidden" | "pending";
export type SocialStat = { memberId: number; provider: Provider; count: number | null; checkedAt: number | null; attemptedAt: number | null; state: StatState };
export type SocialResponse = { stats: SocialStat[]; services: Record<Provider, boolean>; refreshAfter: number; servedAt: number };
export type ChannelAccount = { youtube?: string; youtubeLabel?: string; chzzk?: string; x?: string; sources: string[] };
export const providerNames: Record<Provider, string> = { youtube: "유튜브", chzzk: "치지직" };
export const refreshInterval = 300_000;
// 링크는 2026-11-17에 각 공식 프로필의 소셜 링크에서 확인했어요.
// 강지는 본인 영상 설명, 칸나는 스텔라이브의 과거 공식 공지를 사용해요.
export const accounts: Record<number, ChannelAccount> = {
  0: { youtube: "@GANGZI1", chzzk: "b5ed5db484d04faf4d150aedd362f34b", x: "GANGZIIII", sources: ["https://www.youtube.com/watch?v=qNd9y5D9aU8", "https://www.youtube.com/@GANGZI1"] },
  1: { youtube: "@ayatsunoyuni", chzzk: "45e71a76e949e16a34764deb962f9d9f", x: "AyatsunoYuni", sources: ["https://stellive.me/yuni"] },
  2: { youtube: "UC0YQnenKBCu5sGb7H61n6HA", chzzk: "36ddb9bb4f17593b60f1b63cec86611d", x: "SakihaneHuya", sources: ["https://stellive.me/huya"] },
  3: { youtube: "@shirayukihina", chzzk: "b044e3a3b9259246bc92e863e7d3f3b8", x: "Shirayukihina_", sources: ["https://stellive.me/hina"] },
  4: { youtube: "@neneko_mashiro", chzzk: "4515b179f86b67b4981e16190817c580", x: "NenekoMashiro", sources: ["https://stellive.me/mashiro"] },
  5: { youtube: "@akanelize", chzzk: "4325b1d5bbc321fad3042306646e2e50", x: "AkaneLize", sources: ["https://stellive.me/lize"] },
  6: { youtube: "@arahashitabi", chzzk: "a6c4ddb09cdb160478996007bff35296", x: "ArahashiTabi", sources: ["https://stellive.me/tabi"] },
  7: { youtube: "UCYxLMfeX1CbMBll9MsGlzmw", chzzk: "64d76089fba26b180d9c9e48a32600d9", x: "TenkoShibuki", sources: ["https://stellive.me/shibuki"] },
  8: { youtube: "UCQmcltnre6aG9SkDRYZqFIg", chzzk: "516937b5f85cbf2249ce31b0ad046b0f", x: "AokumoRin", sources: ["https://stellive.me/rin"] },
  9: { youtube: "UCcA21_PzN1EhNe7xS4MJGsQ", chzzk: "4d812b586ff63f8a2946e64fa860bbf5", x: "HanakoNana_", sources: ["https://stellive.me/nana"] },
  10: { youtube: "UCj0c1jUr91dTetIQP2pFeLA", chzzk: "8fd39bb8de623317de90654718638b10", x: "YuzuhaRiko", sources: ["https://stellive.me/riko"] },
  11: { youtube: "@ShizukiToa", chzzk: "2299fad4bebb504b0978e1ec08b2f7d3", x: "Shizukitoa_", sources: ["https://stellive.me/toa"] },
  12: { youtube: "@coganerang", chzzk: "c657aa3592260a2b59669a72ec151936", x: "Coganerang", sources: ["https://stellive.me/rang"] },
  13: { youtube: "@HanayoHiyori", chzzk: "49d2c3cf8f0b2843d934ec15e82bb54c", x: "hanayohiyori", sources: ["https://stellive.me/hiyori"] },
  14: { youtube: "@TokinoMaryChannel", chzzk: "792acf9ca28b42918710327e14b06b68", x: "TokinoMary", sources: ["https://stellive.me/mary"] },
  15: { youtube: "@airikanna", youtubeLabel: "음악 채널 구독자", chzzk: "f722959d1b8e651bd56209b343932c01", sources: ["https://stellive.me/news/1854", "https://stellive.me/news/1275"] },
};
export function channelUrl(memberId: number, provider: Provider) {
  const value = accounts[memberId]?.[provider];
  if (!value) return null;
  if (provider === "youtube") return `https://www.youtube.com/${value.startsWith("@") ? value : `channel/${value}`}`;
  return `https://chzzk.naver.com/${value}`;
}
