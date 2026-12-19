import { fail, ok, timedFetch } from "@/lib/fetcher";
import { fetchWithSharedCache } from "@/lib/sharedCache";
import type { CityNoticeItem, CityNoticeKind, NoticesPayload } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

/**
 * 함양군 공지 · 행사 · 모집 소식.
 *
 * 1) 네이버 뉴스 검색 API(`NAVER_CLIENT_ID`/`SECRET`)로 함양군 행사·모집·공고 기사를 조회하고,
 * 2) 키가 없거나 일시 오류인 경우 구글 뉴스 한국어 RSS 로 함양군 공지·행사 소식을 즉시 제공한다.
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0 Safari/537.36";

function stripHtml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function classify(title: string, desc: string): CityNoticeKind {
  const text = `${title} ${desc}`;
  if (/모집|채용|지원금|신청|접수|공모|장학|수강|강좌/.test(text)) return "recruit";
  if (/축제|행사|공연|전시|음악회|체험|박람회|마라톤|걷기/.test(text)) return "event";
  return "notice";
}

function safeIso(raw: string): string {
  const t = Date.parse(raw);
  return Number.isFinite(t) ? new Date(t).toISOString() : new Date().toISOString();
}

function extractXmlTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return m ? stripHtml(m[1]) : "";
}

async function fetchGoogleNoticesRss(): Promise<CityNoticeItem[]> {
  const query = "함양군 행사 OR 모집 OR 공고 OR 축제";
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`;
  const res = await timedFetch(
    url,
    { headers: { "User-Agent": "hamyanginside/1.0 (+https://hamyanginside.minary.studio)" } },
    8_000,
  );
  if (!res.ok) throw new Error(`Google RSS HTTP ${res.status}`);
  const xml = await res.text();
  const matches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const seen = new Set<string>();
  const out: CityNoticeItem[] = [];

  for (let i = 0; i < matches.length && out.length < 15; i++) {
    const raw = matches[i];
    const rawTitle = extractXmlTag(raw, "title");
    const link = extractXmlTag(raw, "link") || "https://www.hygn.go.kr";
    const pubDate = extractXmlTag(raw, "pubDate");
    const sourceTag = extractXmlTag(raw, "source");
    const rawDesc = extractXmlTag(raw, "description");
    if (!rawTitle) continue;

    let title = rawTitle;
    let source = sourceTag;
    const dashIdx = rawTitle.lastIndexOf(" - ");
    if (dashIdx > 6) {
      title = rawTitle.slice(0, dashIdx).trim();
      if (!source) source = rawTitle.slice(dashIdx + 3).trim();
    }
    const key = title.slice(0, 20);
    if (seen.has(key)) continue;
    seen.add(key);

    let host = source || "함양군 소식";
    if (!source) {
      try {
        host = new URL(link).hostname.replace(/^www\./, "");
      } catch {
        /* ignore */
      }
    }
    const redundant =
      !rawDesc ||
      rawDesc === rawTitle ||
      rawDesc === title ||
      rawDesc.startsWith(title);
    const desc = redundant ? "" : rawDesc;
    out.push({
      id: `rss:notice:${i}:${key}`,
      kind: classify(title, desc),
      title,
      summary: desc,
      period: "",
      place: "",
      fee: "",
      source: host,
      publishedAt: safeIso(pubDate),
      url: /^https?:\/\//i.test(link) ? link : "https://www.hygn.go.kr",
    });
  }
  return out;
}

interface NaverItem {
  title: string;
  originallink: string;
  link: string;
  description: string;
  pubDate: string;
}

const NCP_NEWS = "https://naverapihub.apigw.ntruss.com/search/v1/news";
const LEGACY_NEWS = "https://openapi.naver.com/v1/search/news.json";

async function fetchMunicipalNews(clientId: string, clientSecret: string): Promise<CityNoticeItem[]> {
  const query = "함양군 (모집 OR 행사 OR 공고 OR 지원 OR 개관 OR 축제)";
  const useNcp = clientSecret.length > 20 || clientId.length === 10;
  const url = useNcp
    ? `${NCP_NEWS}?query=${encodeURIComponent(query)}&display=18&sort=date&format=json`
    : `${LEGACY_NEWS}?query=${encodeURIComponent(query)}&display=18&sort=date`;
  const res = await timedFetch(
    url,
    {
      headers: useNcp
        ? {
            "X-NCP-APIGW-API-KEY-ID": clientId,
            "X-NCP-APIGW-API-KEY": clientSecret,
            "User-Agent": UA,
          }
        : {
            "X-Naver-Client-Id": clientId,
            "X-Naver-Client-Secret": clientSecret,
            "User-Agent": UA,
          },
    },
    8_000,
  );
  if (!res.ok) throw new Error(`네이버 뉴스 HTTP ${res.status}`);
  const json = (await res.json()) as { items?: NaverItem[] };
  const raw = json.items ?? [];

  const seen = new Set<string>();
  const out: CityNoticeItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    const it = raw[i];
    const title = stripHtml(it.title);
    const desc = stripHtml(it.description);
    if (!title || (!title.includes("함양") && !desc.includes("함양"))) continue;
    const key = title.slice(0, 20);
    if (seen.has(key)) continue;
    seen.add(key);

    const link = it.originallink || it.link || "https://www.hygn.go.kr";
    let host = "지역 보도";
    try {
      host = new URL(link).hostname.replace(/^www\./, "");
    } catch {
      /* ignore */
    }

    out.push({
      id: `nv:notice:${i}:${key}`,
      kind: classify(title, desc),
      title,
      summary: desc,
      period: "",
      place: "",
      fee: "",
      source: host,
      publishedAt: safeIso(it.pubDate),
      url: /^https?:\/\//i.test(link) ? link : "https://www.hygn.go.kr",
    });
  }
  return out.slice(0, 15);
}

const EMPTY = (): NoticesPayload => ({
  items: [],
  source: "google-rss",
  updatedAt: new Date().toISOString(),
});

export async function GET() {
  const naverId = process.env.NAVER_CLIENT_ID;
  const naverSecret = process.env.NAVER_CLIENT_SECRET;

  try {
    const cached = await fetchWithSharedCache<NoticesPayload>({
      key: "notices:hamyang:v1",
      ttlMs: 10 * 60_000,
      staleMaxMs: 6 * 3600_000,
      failCooldownMs: 60_000,
      fetcher: async () => {
        if (naverId && naverSecret) {
          try {
            const nvItems = await fetchMunicipalNews(naverId, naverSecret);
            if (nvItems.length > 0) {
              return {
                value: {
                  items: nvItems,
                  source: "naver",
                  updatedAt: new Date().toISOString(),
                },
              };
            }
          } catch (err) {
            console.warn("[notices:naver-fallback]", err instanceof Error ? err.message : err);
          }
        }

        const rssItems = await fetchGoogleNoticesRss();
        return {
          value: {
            items: rssItems,
            source: "google-rss",
            updatedAt: new Date().toISOString(),
          },
        };
      },
    });

    return ok(cached.value, cached.notice, cached.stale ? 60 : 300);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return fail(EMPTY(), `군정 공지·행사 조회 실패: ${message}`);
  }
}
