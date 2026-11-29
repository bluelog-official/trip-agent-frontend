import { API_BASE_URL, staticGuideCards } from "./guideCards";
import { isEnglishLanguage } from "./localeCopy";

export const GLOBE_PERIODS = ["1w", "2w", "1m", "1y", "all"];

const PERIOD_BASE = {
  "1w": 1,
  "2w": 0.9,
  "1m": 0.76,
  "1y": 0.62,
  all: 0.5,
};

export function destinationSlug(destination) {
  const text = String(destination || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (text === "da nang" || text === "danang") return "danang";
  return text.replace(/ +/g, "_");
}

export function cityHeading(slug, cards = []) {
  const match = cards.find((card) => destinationSlug(card?.destination) === slug);
  if (match?.destination) return match.destination;
  return String(slug || "")
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function globeCityLabel(city, language) {
  if (!city) return "";
  if (!isEnglishLanguage(language) && city.city_ko) return city.city_ko;
  return city.city || city.slug || "";
}

export function pinScale(period, recency, isTop, cityCount) {
  const base = PERIOD_BASE[period] ?? PERIOD_BASE.all;
  const density = cityCount > 18 ? 0.78 : cityCount > 12 ? 0.88 : 1;
  const recent = 0.8 + 0.3 * (Number(recency) || 0);
  const topBoost = isTop ? 1.16 : 1;
  return Math.round(base * density * recent * topBoost * 100) / 100;
}

export function trendValue(city) {
  if (!city || city.trending_new || city.trending_percent == null) return "";
  const value = Number(city.trending_percent);
  if (!Number.isFinite(value)) return "";
  return `${value > 0 ? "+" : ""}${value}%`;
}

export function normalizeGlobeCity(raw) {
  if (!raw || typeof raw !== "object") return null;
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  const published = Number(raw.published_count);
  const slug = String(raw.slug || "").trim().toLowerCase();
  if (!slug || !Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(published)) return null;
  const trending = raw.trending_percent == null ? null : Number(raw.trending_percent);
  return {
    city: String(raw.city || slug),
    city_ko: String(raw.city_ko || ""),
    slug,
    lat,
    lng,
    published_count: published,
    rank: Number(raw.rank) || 0,
    is_top: Boolean(raw.is_top),
    quality_score: Number(raw.quality_score) || 0,
    trending_percent: Number.isFinite(trending) ? trending : null,
    trending_new: Boolean(raw.trending_new),
    keywords: Array.isArray(raw.keywords) ? raw.keywords.map((item) => String(item || "").trim()).filter(Boolean) : [],
    latest_at: String(raw.latest_at || ""),
    recency: Number.isFinite(Number(raw.recency)) ? Number(raw.recency) : 1,
    vote_count: Number(raw.vote_count) || 0,
    article_id: String(raw.article_id || ""),
    country: String(raw.country || ""),
    flag: String(raw.flag || ""),
    thumbnail: String(raw.thumbnail || ""),
  };
}

const CITY_PLACES = {
  amsterdam: [52.3676, 4.9041, "암스테르담", "Netherlands", "NL"],
  athens: [37.9838, 23.7275, "아테네", "Greece", "GR"],
  bali: [-8.4095, 115.1889, "발리", "Indonesia", "ID"],
  bangkok: [13.7563, 100.5018, "방콕", "Thailand", "TH"],
  barcelona: [41.3874, 2.1686, "바르셀로나", "Spain", "ES"],
  berlin: [52.52, 13.405, "베를린", "Germany", "DE"],
  "buenos aires": [-34.6037, -58.3816, "부에노스아이레스", "Argentina", "AR"],
  busan: [35.1796, 129.0756, "부산", "South Korea", "KR"],
  "chiang mai": [18.7883, 98.9853, "치앙마이", "Thailand", "TH"],
  "da nang": [16.0544, 108.2022, "다낭", "Vietnam", "VN"],
  danang: [16.0544, 108.2022, "다낭", "Vietnam", "VN"],
  dubrovnik: [42.6507, 18.0944, "두브로브니크", "Croatia", "HR"],
  florence: [43.7696, 11.2558, "피렌체", "Italy", "IT"],
  hanoi: [21.0278, 105.8342, "하노이", "Vietnam", "VN"],
  "hong kong": [22.3193, 114.1694, "홍콩", "Hong Kong", "HK"],
  istanbul: [41.0082, 28.9784, "이스탄불", "Turkey", "TR"],
  kyoto: [35.0116, 135.7681, "교토", "Japan", "JP"],
  lisbon: [38.7223, -9.1393, "리스본", "Portugal", "PT"],
  london: [51.5074, -0.1278, "런던", "United Kingdom", "GB"],
  "los angeles": [34.0522, -118.2437, "로스앤젤레스", "United States", "US"],
  madrid: [40.4168, -3.7038, "마드리드", "Spain", "ES"],
  "mexico city": [19.4326, -99.1332, "멕시코시티", "Mexico", "MX"],
  "new york": [40.7128, -74.006, "뉴욕", "United States", "US"],
  osaka: [34.6937, 135.5023, "오사카", "Japan", "JP"],
  paris: [48.8566, 2.3522, "파리", "France", "FR"],
  prague: [50.0755, 14.4378, "프라하", "Czechia", "CZ"],
  rome: [41.9028, 12.4964, "로마", "Italy", "IT"],
  "san francisco": [37.7749, -122.4194, "샌프란시스코", "United States", "US"],
  seoul: [37.5665, 126.978, "서울", "South Korea", "KR"],
  singapore: [1.3521, 103.8198, "싱가포르", "Singapore", "SG"],
  sydney: [-33.8688, 151.2093, "시드니", "Australia", "AU"],
  taipei: [25.033, 121.5654, "타이베이", "Taiwan", "TW"],
  tokyo: [35.6762, 139.6503, "도쿄", "Japan", "JP"],
  vancouver: [49.2827, -123.1207, "밴쿠버", "Canada", "CA"],
  vienna: [48.2082, 16.3738, "빈", "Austria", "AT"],
};

function flagEmoji(code) {
  const cc = String(code || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return "";
  return String.fromCodePoint(...[...cc].map((char) => 127397 + char.charCodeAt(0)));
}

export function citiesFromGuideCards(cards = staticGuideCards()) {
  const buckets = new Map();
  for (const card of cards) {
    const slug = destinationSlug(card?.destination);
    const place = CITY_PLACES[slug.replace(/_/g, " ")];
    if (!slug || !place) continue;
    const current = buckets.get(slug) || {
      city: card.destination,
      city_ko: place[2],
      slug,
      lat: place[0],
      lng: place[1],
      published_count: 0,
      quality_score: 0,
      vote_count: 0,
      article_id: card.id || "",
      country: place[3],
      flag: flagEmoji(place[4]),
      thumbnail: card.image || "",
      keywords: [],
      latest_at: "",
      recency: 1,
      trending_percent: null,
      trending_new: false,
    };
    current.published_count += 1;
    current.quality_score = Math.max(current.quality_score, Number(card.score) || 0);
    if (!current.thumbnail && card.image) current.thumbnail = card.image;
    if (!current.article_id && card.id) current.article_id = card.id;
    buckets.set(slug, current);
  }
  return [...buckets.values()]
    .sort((a, b) => b.published_count - a.published_count || a.city.localeCompare(b.city))
    .map((city, index) => normalizeGlobeCity({ ...city, rank: index + 1, is_top: index < 5 }))
    .filter(Boolean);
}

export async function fetchGlobeCities(period = "all") {
  const key = GLOBE_PERIODS.includes(period) ? period : "all";
  try {
    const res = await fetch(`${API_BASE_URL}/globe/cities?period=${encodeURIComponent(key)}`);
    if (res.ok) {
      const data = await res.json();
      const cities = Array.isArray(data?.cities) ? data.cities.map(normalizeGlobeCity).filter(Boolean) : [];
      if (cities.length) return { period: String(data?.period || key), cities };
    }
  } catch (err) {
    console.error("지도 도시 로드 실패:", err);
  }
  return { period: key, cities: citiesFromGuideCards() };
}
