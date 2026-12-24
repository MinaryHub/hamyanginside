"use client";

import Icon, { LAYER_ICON } from "@/components/Icon";
import {
  CAMERA_PRESETS,
  MOOD_SPECS,
  PUBLIC_LAYERS,
  resolveLightingMood,
  resolveQuality,
  type CameraPreset,
  type LightingMood,
  type MapEngineMode,
  type PublicLayerId,
  type PublicLayerState,
  type QualityTier,
} from "@/lib/map3d";
import {
  SEASON_META,
  resolveHamyangSeason,
  type HamyangSeason,
} from "@/lib/scenery";

import { FLOOR_HEIGHT_BUCKETS } from "@/lib/buildings3d";

export interface LayerCounts {
  traffic?: number;
  transit?: number;
  medical?: number;
  ev?: number;
  factories?: number;
  civic?: number;
}

const QUALITY_OPTIONS: { id: QualityTier; label: string }[] = [
  { id: "auto", label: "자동" },
  { id: "high", label: "고화질" },
  { id: "medium", label: "표준" },
  { id: "low", label: "절전" },
];

const MOOD_OPTIONS: { id: LightingMood; label: string }[] = [
  { id: "auto", label: "자동" },
  { id: "day", label: "낮" },
  { id: "sunset", label: "노을" },
  { id: "night", label: "야경" },
  { id: "twin", label: "트윈" },
];

const SEASON_OPTIONS: { id: HamyangSeason; label: string }[] = [
  { id: "auto", label: "자동" },
  { id: "spring", label: "봄" },
  { id: "summer", label: "여름" },
  { id: "autumn", label: "가을" },
  { id: "winter", label: "겨울" },
];

const EXTRA_LAYER_IDS: PublicLayerId[] = [
  "buildings",
  "terrain",
  "jirisanSansam",
  "futureVision",
  "weatherFx",
  "dong3d",
  "factories",
];

/**
 * 지도 표시 설정 팝오버.
 *
 * 3D/2D 전환 · 3D 표현 레이어 · 계절 풍광 · 함양 풍광 시점 · 평균 층 높이 · 조명 · 화질 등 지도 설정을 모았다.
 */
export default function LayerControl3D({
  open,
  onClose,
  layers,
  onToggleLayer,
  mood,
  onChangeMood,
  season = "auto",
  onChangeSeason,
  onSelectCameraPreset,
  quality,
  onChangeQuality,
  mapEngine,
  onChangeMapEngine,
  avgFloorHeightM = null,
  onChangeAvgFloorHeight,
  sunShadows = true,
  onToggleSunShadows,
  sunTimeMin = null,
  onChangeSunTimeMin,
  onOpenSunBar,
}: {
  open: boolean;
  onClose: () => void;
  layers?: PublicLayerState;
  onToggleLayer?: (id: PublicLayerId) => void;
  mood: LightingMood;
  onChangeMood: (m: LightingMood) => void;
  season?: HamyangSeason;
  onChangeSeason?: (s: HamyangSeason) => void;
  onSelectCameraPreset?: (preset: CameraPreset) => void;
  quality: QualityTier;
  onChangeQuality: (q: QualityTier) => void;
  mapEngine: MapEngineMode;
  onChangeMapEngine: (next: MapEngineMode) => void;
  avgFloorHeightM?: number | null;
  onChangeAvgFloorHeight?: (next: number | null) => void;
  sunShadows?: boolean;
  onToggleSunShadows?: () => void;
  sunTimeMin?: number | null;
  onChangeSunTimeMin?: (min: number | null) => void;
  onOpenSunBar?: () => void;
}) {
  if (!open) return null;

  const resolvedQuality = resolveQuality(quality);
  const resolvedMood = resolveLightingMood(mood);
  const resolvedSeason = resolveHamyangSeason(season);
  const extraLayers = EXTRA_LAYER_IDS.map((id) => PUBLIC_LAYERS.find((l) => l.id === id)!).filter(
    Boolean,
  );

  return (
    <section
      aria-label="지도 설정"
      className="glass pop-in absolute right-2.5 top-[calc(58px+env(safe-area-inset-top,0px))] z-40 w-[min(300px,calc(100vw-20px))] overflow-hidden rounded-[var(--radius-xl)] sm:right-3 sm:top-[64px]"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
        <h2 className="text-[13.5px] font-extrabold text-[var(--text)]">지도 설정</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="설정 닫기"
          className="press grid h-8 w-8 place-items-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
        >
          <Icon name="close" size={15} />
        </button>
      </div>

      <div className="thin-scroll max-h-[min(65dvh,440px)] space-y-3.5 overflow-y-auto overscroll-contain p-3.5">
        {/* 1. 3D / 2D 지도 모드 */}
        <div>
          <span className="mb-1.5 block text-[11px] font-bold text-[var(--text-faint)]">
            지도 보기
          </span>
          <div className="grid grid-cols-2 gap-1 rounded-[var(--radius)] bg-[var(--surface-2)] p-1">
            {(
              [
                { id: "3d", label: "3D 입체" },
                { id: "2d", label: "2D 평면" },
              ] as const
            ).map((opt) => {
              const active = mapEngine === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeMapEngine(opt.id)}
                  className={`press rounded-lg py-1.5 text-[12px] font-bold transition ${
                    active
                      ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. 3D 전용 표현 설정 */}
        {mapEngine === "3d" && (
          <>
            {layers && onToggleLayer && (
              <div>
                <span className="mb-1.5 block text-[11px] font-bold text-[var(--text-faint)]">
                  3D 표현
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {extraLayers.map((l) => {
                    const on = layers[l.id];
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => onToggleLayer(l.id)}
                        aria-pressed={on}
                        className={`press flex items-center gap-2 rounded-[var(--radius)] border px-2.5 py-2 text-left text-[12px] font-bold transition ${
                          on
                            ? "brand-fill"
                            : "border-[var(--border)] bg-[var(--surface-2)]/70 text-[var(--text)] hover:border-[var(--text-faint)]"
                        }`}
                      >
                        <Icon name={LAYER_ICON[l.id]} size={14} className="shrink-0" />
                        <span className="truncate">{l.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {onChangeAvgFloorHeight && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--text-faint)]">
                    평균 층 높이 (창문 수)
                  </span>
                  <span className="tnum text-[11px] font-semibold text-[var(--text-muted)]">
                    {avgFloorHeightM == null ? "자동(용도·층수)" : `${avgFloorHeightM.toFixed(1)}m/층`}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1 rounded-[var(--radius)] bg-[var(--surface-2)] p-1">
                  <button
                    type="button"
                    aria-pressed={avgFloorHeightM == null}
                    onClick={() => onChangeAvgFloorHeight(null)}
                    className={`press rounded-lg py-1.5 text-[11px] font-bold transition ${
                      avgFloorHeightM == null
                        ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                        : "text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    자동
                  </button>
                  {FLOOR_HEIGHT_BUCKETS.map((bh) => {
                    const active = avgFloorHeightM === bh;
                    return (
                      <button
                        key={bh}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeAvgFloorHeight(bh)}
                        className={`press tnum rounded-lg py-1.5 text-[10.5px] font-bold transition ${
                          active
                            ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                            : "text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {bh.toFixed(1)}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-[var(--text-faint)]">
                  건물 높이 ÷ 평균 층 높이로 외벽 창문 줄 수와 추정 개수를 반영합니다.
                </p>
              </div>
            )}

            {(onToggleSunShadows || onOpenSunBar) && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--text-faint)]">
                    태양 그림자
                  </span>
                  <span className="tnum text-[11px] font-semibold text-[var(--text-muted)]">
                    {sunTimeMin == null
                      ? "실시간"
                      : `${String(Math.floor(sunTimeMin / 60)).padStart(2, "0")}:${String(sunTimeMin % 60).padStart(2, "0")}`}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  {onToggleSunShadows && (
                    <button
                      type="button"
                      aria-pressed={sunShadows}
                      onClick={onToggleSunShadows}
                      className={`press flex flex-1 items-center justify-center gap-1.5 rounded-[var(--radius)] border px-2 py-2 text-[11.5px] font-bold transition ${
                        sunShadows
                          ? "brand-fill"
                          : "border-[var(--border)] bg-[var(--surface-2)]/70 text-[var(--text)]"
                      }`}
                    >
                      <Icon name="sun" size={13.5} />
                      <span>{sunShadows ? "그림자 켜짐" : "그림자 꺼짐"}</span>
                    </button>
                  )}
                  {onOpenSunBar && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSunBar();
                        onClose();
                      }}
                      className="press flex flex-1 items-center justify-center gap-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-2)]/70 px-2 py-2 text-[11.5px] font-bold text-[var(--text)] hover:border-[var(--brand)]/45"
                    >
                      <span>시간 조절 →</span>
                    </button>
                  )}
                </div>
                {onChangeSunTimeMin && (
                  <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-[var(--radius)] bg-[var(--surface-2)] p-1">
                    {(
                      [
                        { label: "실시간", val: null },
                        { label: "09:00", val: 540 },
                        { label: "12:30", val: 750 },
                        { label: "16:00", val: 960 },
                      ] as const
                    ).map((pt) => {
                      const active =
                        pt.val == null
                          ? sunTimeMin == null
                          : sunTimeMin != null && Math.abs(sunTimeMin - pt.val) <= 3;
                      return (
                        <button
                          key={pt.label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangeSunTimeMin(pt.val)}
                          className={`press tnum rounded-lg py-1 text-[10.5px] font-bold transition ${
                            active
                              ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                              : "text-[var(--text-muted)] hover:text-[var(--text)]"
                          }`}
                        >
                          {pt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {onChangeSeason && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--text-faint)]">계절 풍광</span>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {SEASON_META[resolvedSeason].emoji}{" "}
                    {season === "auto"
                      ? `자동(${SEASON_META[resolvedSeason].shortLabel})`
                      : SEASON_META[resolvedSeason].label}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1 rounded-[var(--radius)] bg-[var(--surface-2)] p-1">
                  {SEASON_OPTIONS.map((opt) => {
                    const active = season === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeSeason(opt.id)}
                        className={`press rounded-lg py-1.5 text-[11.5px] font-bold transition ${
                          active
                            ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                            : "text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-[var(--text-faint)]">
                  {SEASON_META[resolvedSeason].subtitle}
                </p>
              </div>
            )}

            {onSelectCameraPreset && (
              <div>
                <span className="mb-1.5 block text-[11px] font-bold text-[var(--text-faint)]">
                  함양 풍광 시점
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectCameraPreset(preset)}
                      className="press flex items-center gap-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-2)]/70 px-2.5 py-1.5 text-left text-[11.5px] font-bold text-[var(--text)] hover:border-[var(--brand)]/45"
                    >
                      <span className="shrink-0 text-[12.5px]" aria-hidden>
                        {preset.emoji}
                      </span>
                      <span className="truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold text-[var(--text-faint)]">조명</span>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {mood === "auto"
                    ? `자동(${MOOD_SPECS[resolvedMood].label})`
                    : MOOD_SPECS[resolvedMood].label}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1 rounded-[var(--radius)] bg-[var(--surface-2)] p-1">
                {MOOD_OPTIONS.map((opt) => {
                  const active = mood === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeMood(opt.id)}
                      className={`press rounded-lg py-1.5 text-[11.5px] font-bold transition ${
                        active
                          ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold text-[var(--text-faint)]">화질</span>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {quality === "auto" ? `자동(${resolvedQuality.label})` : resolvedQuality.label}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-[var(--radius)] bg-[var(--surface-2)] p-1">
                {QUALITY_OPTIONS.map((opt) => {
                  const active = quality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeQuality(opt.id)}
                      className={`press rounded-lg py-1.5 text-[11.5px] font-bold transition ${
                        active
                          ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
