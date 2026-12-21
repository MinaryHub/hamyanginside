#!/usr/bin/env python3
"""
함양 인사이드 1200×630 OG 미리보기 카드 생성기.
실제 WebGL 3D 렌더링 스크린샷(상림 가을 단풍·남계서원·거연정·광풍루·용추폭포·오도재 야경 등)을
크롭·합성해 public/og-image.png 및 public/og/*.png 25장을 생성한다.
"""

from __future__ import annotations

import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"
OG_DIR = PUBLIC_DIR / "og"
EVIDENCE_DIR = Path(
    os.environ.get(
        "HAMYANG_OG_EVIDENCE",
        "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
        "bc71eefc-b5d2-4e6a-9a96-ba97a7c051b4/browser_evidence/6495a03525e445f4b0f91aec9e69796b",
    )
)
FONT_PATH = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"

W, H = 1200, 630

# NotoSansCJK-Bold.ttc 내 인덱스 중 KR 폰트(보통 1) 탐색
def find_kr_font_index() -> int:
    for idx in range(6):
        try:
            f = ImageFont.truetype(FONT_PATH, 32, index=idx)
            name = " ".join(f.getname())
            if "KR" in name:
                return idx
        except OSError:
            continue
    return 0

KR_INDEX = find_kr_font_index()

def load_font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_PATH, size, index=KR_INDEX)

# 각 3D 스크린샷별 UI 패널/하단 카드 제외 클린 크롭 영역 (left, top, right, bottom)
# 1280×712 캡처(289/275/281): 하단 MapCard 상단이 y=432부터 시작 → bottom <= 422
# 1280×800 캡처(236/242/248/254/260): 하단 MapCard 상단이 y=520부터 시작 → bottom <= 498
SHOTS: dict[str, tuple[str, tuple[int, int, int, int]]] = {
    "sangnim_autumn": ("final_step_289.png", (650, 96, 1180, 422)),
    "sangnim_corridor": ("final_step_275.png", (630, 96, 1160, 422)),
    "namgye": ("final_step_281.png", (660, 128, 1070, 422)),
    "geoyeon": ("final_step_236.png", (640, 220, 1160, 498)),
    "gwangpung": ("final_step_242.png", (620, 195, 1160, 498)),
    "yongchu": ("final_step_248.png", (660, 200, 1160, 498)),
    "odojae_night": ("final_step_260.png", (650, 150, 1165, 502)),
    "odojae_day": ("final_step_254.png", (650, 160, 1165, 500)),
}

def load_cropped(shot_key: str, target_w: int, target_h: int) -> Image.Image:
    fname, box = SHOTS[shot_key]
    p = EVIDENCE_DIR / fname
    if p.exists():
        img = Image.open(p).convert("RGB").crop(box)
        iw, ih = img.size
        scale = max(target_w / iw, target_h / ih)
        nw, nh = int(iw * scale + 0.5), int(ih * scale + 0.5)
        img = img.resize((nw, nh), Image.Resampling.LANCZOS)
        ox = (nw - target_w) // 2
        oy = (nh - target_h) // 2
        return img.crop((ox, oy, ox + target_w, oy + target_h))
    # 폴백: 산 능선 그라데이션 카드
    fb = Image.new("RGB", (target_w, target_h), (18, 48, 56))
    d = ImageDraw.Draw(fb)
    for y in range(target_h):
        t = y / max(1, target_h - 1)
        d.line([(0, y), (target_w, y)], fill=(int(15 + 22 * t), int(48 + 44 * t), int(58 + 38 * t)))
    d.polygon(
        [(0, target_h), (int(target_w * 0.28), int(target_h * 0.44)), (int(target_w * 0.62), target_h)],
        fill=(24, 92, 82),
    )
    d.polygon(
        [(int(target_w * 0.35), target_h), (int(target_w * 0.72), int(target_h * 0.36)), (target_w, target_h)],
        fill=(14, 72, 68),
    )
    return fb

def rounded_paste(base: Image.Image, patch: Image.Image, xy: tuple[int, int], radius: int = 24, border_rgba=(255, 255, 255, 65)) -> None:
    w, h = patch.size
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w, h), radius=radius, fill=255)
    # 부드러운 그림자
    shadow = Image.new("RGBA", (w + 28, h + 28), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((14, 18, w + 14, h + 18), radius=radius, fill=(4, 10, 18, 130))
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))
    base.paste(shadow, (xy[0] - 14, xy[1] - 14), shadow)
    base.paste(patch, xy, mask)
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    ImageDraw.Draw(overlay).rounded_rectangle((xy[0], xy[1], xy[0] + w, xy[1] + h), radius=radius, outline=border_rgba, width=2)
    base.alpha_composite(overlay)

def make_bg(dark_warm: bool = False) -> Image.Image:
    base = Image.new("RGBA", (W, H), (10, 27, 36, 255))
    d = ImageDraw.Draw(base)
    c0 = (9, 28, 36) if not dark_warm else (16, 22, 38)
    c1 = (17, 56, 58) if not dark_warm else (32, 46, 72)
    for y in range(H):
        t = y / (H - 1)
        r = int(c0[0] + (c1[0] - c0[0]) * t)
        g = int(c0[1] + (c1[1] - c0[1]) * t)
        b = int(c0[2] + (c1[2] - c0[2]) * t)
        d.line([(0, y), (W, y)], fill=(r, g, b, 255))
    # 미세 도트 격자
    dot_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dot_layer)
    for y in range(28, H, 36):
        for x in range(28, 620, 36):
            dd.ellipse((x - 1, y - 1, x + 1, y + 1), fill=(255, 255, 255, 16))
    base.alpha_composite(dot_layer)
    # 은은한 지리산 빛 글로우
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((70, -140, 620, 360), fill=(20, 184, 166, 36))
    gd.ellipse((680, 240, 1340, 760), fill=(245, 158, 11, 28))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    base.alpha_composite(glow)
    return base

def draw_pill(base: Image.Image, xy: tuple[int, int], text: str, font, bg_rgba, fg_rgba, pad_x=16, pad_y=8, border_rgba=None) -> int:
    overlay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    bbox = d.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    pw, ph = tw + pad_x * 2, th + pad_y * 2 + 2
    x, y = xy
    d.rounded_rectangle((x, y, x + pw, y + ph), radius=ph // 2, fill=bg_rgba, outline=border_rgba, width=1 if border_rgba else 0)
    d.text((x + pad_x, y + pad_y - bbox[1]), text, font=font, fill=fg_rgba)
    base.alpha_composite(overlay)
    return pw

def wrap_korean(d: ImageDraw.ImageDraw, text: str, font, max_w: int, max_lines: int = 3) -> list[str]:
    words = text.split(" ")
    lines: list[str] = []
    cur = ""
    for w in words:
        cand = w if not cur else f"{cur} {w}"
        if d.textbbox((0, 0), cand, font=font)[2] <= max_w:
            cur = cand
        else:
            if cur:
                lines.append(cur)
                if len(lines) >= max_lines:
                    break
                cur = w
            else:
                lines.append(w)
                cur = ""
                if len(lines) >= max_lines:
                    break
    if cur and len(lines) < max_lines:
        lines.append(cur)
    return lines

def build_main_og() -> None:
    canvas = make_bg()

    # 우측 3컷 3D 쇼케이스 (상림 가을 단풍 + 남계서원 + 지리산제일문 야경)
    main_shot = load_cropped("sangnim_autumn", 520, 315)
    rounded_paste(canvas, main_shot, (630, 56), radius=24)
    sub1 = load_cropped("namgye", 252, 180)
    rounded_paste(canvas, sub1, (630, 392), radius=18)
    sub2 = load_cropped("odojae_night", 252, 180)
    rounded_paste(canvas, sub2, (898, 392), radius=18)

    # 좌측 타이포그래피
    f_badge = load_font(18)
    f_title = load_font(70)
    f_sub = load_font(25)
    f_chip = load_font(18)
    f_foot = load_font(18)

    draw_pill(canvas, (64, 72), "HAMYANG INSIDE · 3D MAP PORTAL", f_badge, (20, 184, 166, 62), (153, 246, 228, 255), border_rgba=(94, 234, 212, 110))
    d = ImageDraw.Draw(canvas)
    d.text((62, 134), "함양 인사이드", font=f_title, fill=(255, 255, 255, 255))
    d.text((64, 228), "경상남도 함양군 3D 공공데이터 지도", font=f_sub, fill=(203, 228, 224, 255))
    d.text((64, 266), "지리산 · 산양삼 · 함양 8경 · 선비문화", font=f_sub, fill=(253, 224, 71, 245))

    # 2x2 하이라이트 배지
    chips = [
        ("함양 8경 정밀 3D", (15, 118, 110, 195)),
        ("지리산 · 산양삼", (180, 83, 9, 200)),
        ("사계절 천년숲", (21, 128, 61, 195)),
        ("실시간 버스 · 날씨 · 5일장", (3, 105, 161, 195)),
    ]
    cx, cy = 64, 344
    for i, (label, bg) in enumerate(chips):
        if i == 2:
            cx, cy = 64, 404
        w = draw_pill(canvas, (cx, cy), label, f_chip, bg, (255, 255, 255, 255), pad_x=18, pad_y=10, border_rgba=(255, 255, 255, 55))
        cx += w + 12

    d = ImageDraw.Draw(canvas)
    d.line([(64, 512), (566, 512)], fill=(255, 255, 255, 50), width=2)
    d.text((64, 534), "로그인 없이 바로 보기  ·  hamyanginside.minary.studio", font=f_foot, fill=(196, 222, 220, 245))

    # 이미지 캡션 태그
    f_cap = load_font(15)
    draw_pill(canvas, (648, 72), "상림공원 가을 단풍 3D", f_cap, (10, 20, 28, 195), (255, 255, 255, 255), pad_x=12, pad_y=6)
    draw_pill(canvas, (644, 530), "남계서원", f_cap, (10, 20, 28, 195), (255, 255, 255, 255), pad_x=10, pad_y=5)
    draw_pill(canvas, (912, 530), "오도재 지리산제일문 야경", f_cap, (10, 20, 28, 195), (253, 230, 138, 255), pad_x=10, pad_y=5)

    canvas.convert("RGB").save(PUBLIC_DIR / "og-image.png", "PNG", optimize=True)

def build_spot_og(
    out_name: str,
    eyebrow: str,
    title: str,
    subtitle: str,
    badge_text: str,
    shot_key: str,
    dark_warm: bool = False,
) -> None:
    canvas = make_bg(dark_warm=dark_warm)
    shot = load_cropped(shot_key, 540, 466)
    rounded_paste(canvas, shot, (604, 82), radius=26)

    f_eye = load_font(18)
    f_title = load_font(50)
    f_sub = load_font(22)
    f_badge = load_font(18)
    f_foot = load_font(18)

    draw_pill(canvas, (64, 80), eyebrow, f_eye, (20, 184, 166, 62), (153, 246, 228, 255), border_rgba=(94, 234, 212, 110))

    d = ImageDraw.Draw(canvas)
    y = 152
    for line in wrap_korean(d, title, f_title, 500, max_lines=2):
        d.text((62, y), line, font=f_title, fill=(255, 255, 255, 255))
        y += 64

    y += 18
    for line in wrap_korean(d, subtitle, f_sub, 495, max_lines=3):
        d.text((64, y), line, font=f_sub, fill=(214, 231, 228, 245))
        y += 35

    draw_pill(canvas, (64, 422), badge_text, f_badge, (180, 83, 9, 200), (255, 251, 235, 255), pad_x=18, pad_y=10, border_rgba=(253, 230, 138, 120))
    d = ImageDraw.Draw(canvas)
    d.line([(64, 512), (546, 512)], fill=(255, 255, 255, 50), width=2)
    d.text((64, 534), "함양 인사이드  ·  hamyanginside.minary.studio", font=f_foot, fill=(196, 222, 220, 245))

    canvas.convert("RGB").save(OG_DIR / out_name, "PNG", optimize=True)

def build_area_og(slug: str, name: str, pop: str, area: str, dens: str, highlight: str, shot_key: str) -> None:
    canvas = make_bg()
    shot = load_cropped(shot_key, 480, 466)
    rounded_paste(canvas, shot, (664, 82), radius=26)

    f_eye = load_font(18)
    f_title = load_font(60)
    f_k = load_font(15)
    f_v = load_font(26)
    f_sub = load_font(21)
    f_foot = load_font(18)

    draw_pill(canvas, (64, 78), "경상남도 함양군 1읍·10면 생활 안내", f_eye, (14, 165, 233, 66), (186, 230, 253, 255), border_rgba=(125, 211, 252, 110))
    d = ImageDraw.Draw(canvas)
    d.text((62, 144), f"함양군 {name}", font=f_title, fill=(255, 255, 255, 255))

    # KPI 3박스 (RGBA 오버레이 합성으로 반투명 다크 글래스 효과 적용)
    kpi_layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    kd = ImageDraw.Draw(kpi_layer)
    kpis = [("인구(2025.12)", pop), ("면적", area), ("인구밀도", dens)]
    kx = 64
    for k, v in kpis:
        bw = 180
        kd.rounded_rectangle((kx, 258, kx + bw, 356), radius=16, fill=(255, 255, 255, 26), outline=(255, 255, 255, 72), width=1)
        kd.text((kx + 18, 276), k, font=f_k, fill=(198, 226, 222, 245))
        kd.text((kx + 18, 306), v, font=f_v, fill=(253, 224, 71, 255))
        kx += bw + 14
    canvas.alpha_composite(kpi_layer)

    d = ImageDraw.Draw(canvas)
    y = 392
    for line in wrap_korean(d, highlight, f_sub, 560, max_lines=2):
        d.text((64, y), line, font=f_sub, fill=(224, 238, 235, 245))
        y += 32

    d.line([(64, 512), (610, 512)], fill=(255, 255, 255, 50), width=2)
    d.text((64, 534), "함양 인사이드  ·  hamyanginside.minary.studio", font=f_foot, fill=(196, 222, 220, 245))

    canvas.convert("RGB").save(OG_DIR / f"area-{slug}.png", "PNG", optimize=True)

def main() -> None:
    OG_DIR.mkdir(parents=True, exist_ok=True)
    build_main_og()

    # 3개 허브 카드
    build_spot_og(
        "guide.png",
        "함양 여행 · 생활 가이드",
        "함양 8경 · 11개 읍면 한눈에",
        "정밀 3D 건축·경관 투어 10곳, 1읍 10면 인구·시설, 둘레길 6코스, 산양삼·5일장 총정리",
        "총 24개 지역 안내 페이지",
        "sangnim_corridor",
    )
    build_spot_og(
        "trails.png",
        "함양 트레일 · 둘레길",
        "선비문화탐방로 · 지리산 둘레길",
        "화림동 정자길 6.2km, 둘레길 3·4·5코스, 칠선계곡~천왕봉, 지안재~오도재 6개 코스",
        "칠선계곡 탐방예약제 안내 포함",
        "geoyeon",
    )
    build_spot_og(
        "agriculture.png",
        "함양 농업 · 임업 가이드",
        "함양 산양삼 · 양파 · 5일장",
        "해발 500~950m 산양삼 특구 207임가(556.4ha), 농기계임대·APC·정기 5일장 안내",
        "함양 2·7일 · 안의 5·10일 · 서상 4·9일",
        "sangnim_autumn",
    )

    # 10개 함양 8경 명소 카드
    tours = [
        ("sangnim", "함양읍 · 해발 185m", "상림공원", "함화루 2층 누각 · 사운정 팔각정 · 연꽃지 · 사계절 1.6km 천년숲", "연꽃(7~8월) · 단풍(10~11월)", "sangnim_autumn", False),
        ("namgye", "수동면 · 유네스코 세계유산", "남계서원", "홍살문 · 풍영루 · 동·서재 · 애련지 · 명성당 · 사당 4단 전학후묘", "정밀 3D 건축·숲 모델", "namgye", False),
        ("gaepyeong", "지곡면 · 국가민속문화유산", "개평한옥마을", "일두 정여창 고택 · 솟을대문 · 사랑채 누마루 · ㄷ자 안채 · 돌담길", "일두 고택 정밀 3D", "namgye", False),
        ("geoyeonjeong", "서하면 · 명승 제86호", "화림동 거연정 · 군자정", "화강암 반석 · 곡선 무지개다리 · 겹처마 팔작 누각과 계곡수", "선비문화탐방로 1구간 기점", "geoyeon", False),
        ("nongwoljeong", "안의면 · 화림동 팔담팔정", "동호정 · 농월정", "월연암 너럭바위 · 달담소 · 4칸 겹처마 팔작 농월정과 동호정", "선비문화탐방로 핵심 코스", "geoyeon", False),
        ("gwangpungnu", "안의면 · 해발 245m", "안의 광풍루", "정면 5칸 2층 누각 · 18주 붉은 기둥 · 단청 겹처마 · 남강천 돌다리", "선비문화탐방로 종점", "gwangpung", False),
        ("yongchu", "안의면 · 국가 명승", "용추폭포 · 용추계곡", "15m 기암절벽 · 2단 애니메이션 폭포 · 에메랄드 소 · 용추사 일주문", "기백산 심진동 명승", "yongchu", False),
        ("chilseon", "마천면 · 지리산 국립공원", "지리산 칠선계곡 (추성)", "3D 출렁다리 현수교 · 계류 폭포 · 추성 탐방안내소", "5~6월·9~10월 탐방예약제", "yongchu", False),
        ("daebongsan", "서하면 · 해발 720m", "대봉산 휴양밸리", "산삼주제관 곡선 루버 캐노피 · 3.93km 모노레일 · 정상 360° 스카이워크", "실시간 3D 모노레일 운행", "sangnim_corridor", False),
        ("odojae", "휴천면 · 해발 773m", "지안재 · 오도재", "관통 홍예문 석성 · 여장 성가퀴 · 5칸 단청 누각 지리산제일문", "낮·야경 청사초롱 발광 3D", "odojae_night", True),
    ]
    for slug, eye, title, sub, badge, shot, dark_warm in tours:
        build_spot_og(f"tour-{slug}.png", eye, title, sub, badge, shot, dark_warm=dark_warm)

    # 11개 읍·면 카드
    areas = [
        ("hamyang", "함양읍", "16,843명", "69.35km²", "243명/km²", "상림공원 · 지리산함양시장(2·7일장) · 군청 · 농업기술센터", "sangnim_autumn"),
        ("macheon", "마천면", "1,958명", "107.52km²", "18명/km²", "지리산 칠선계곡 · 둘레길 3·4코스 · 마천농협 APC", "yongchu"),
        ("hyucheon", "휴천면", "1,416명", "61.91km²", "23명/km²", "지안재 · 오도재 지리산제일문 · 남부권 농기계임대", "odojae_day"),
        ("yurim", "유림면", "1,523명", "29.54km²", "52명/km²", "지리산 둘레길 5코스 · 엄천강변 청정 마을", "geoyeon"),
        ("sudong", "수동면", "2,141명", "49.09km²", "44명/km²", "유네스코 남계서원 · 수동 사과 · 수동농협 APC", "namgye"),
        ("jigok", "지곡면", "1,912명", "41.97km²", "46명/km²", "개평한옥마을(일두 정여창 고택) · 전통 돌담 골목", "namgye"),
        ("anui", "안의면", "3,959명", "99.15km²", "40명/km²", "안의 광풍루 · 농월정 · 용추폭포 · 안의시장(5·10일장)", "gwangpung"),
        ("seoha", "서하면", "1,296명", "71.96km²", "18명/km²", "화림동 거연정·군자정 · 대봉산 휴양밸리 · 모노레일", "geoyeon"),
        ("seosang", "서상면", "1,645명", "90.13km²", "18명/km²", "남덕유산·육십령 산양삼 휴양림 · 서상시장(4·9일장)", "sangnim_corridor"),
        ("baekjeon", "백전면", "1,557명", "55.91km²", "28명/km²", "백운산 오미자 · 백전 산양삼 벨트 · 백전한우특화사업장", "sangnim_corridor"),
        ("byeonggok", "병곡면", "1,222명", "48.35km²", "25명/km²", "대봉산·병곡 산양삼 특구 · 산삼휴양밸리 연계", "sangnim_corridor"),
    ]
    for slug, name, pop, area, dens, hl, shot in areas:
        build_area_og(slug, name, pop, area, dens, hl, shot)

    print(f"Generated OG images successfully (KR font index={KR_INDEX}):")
    print(f"  main: {PUBLIC_DIR / 'og-image.png'}")
    print(f"  dir:  {len(list(OG_DIR.glob('*.png')))} files in {OG_DIR}")

if __name__ == "__main__":
    main()
