"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Accessibility,
  ArrowLeft,
  Baby,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  DoorOpen,
  Footprints,
  Info,
  LocateFixed,
  MapPin,
  Navigation,
  ScanLine,
  Search,
  ShieldCheck,
  Store,
  Toilet,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  buildIndoorSteps,
  categories,
  checkpoints,
  dataset,
  destinations,
  outdoorSteps,
  searchDestinations,
  type Destination,
  type PoiCategory,
} from "@/src/data/mieMapData";
import { FallbackFloorMap } from "@/src/features/indoor/FallbackFloorMap";
import { IndoorScene } from "@/src/features/indoor/IndoorScene";
import { OutdoorMap } from "@/src/features/outdoor/OutdoorMap";

type AppState =
  | "location-primer"
  | "outdoor-browse"
  | "destination-search"
  | "destination-detail"
  | "route-preview"
  | "outdoor-guidance"
  | "camera-primer"
  | "qr-scanner"
  | "manual-checkpoint"
  | "checkpoint-confirmed"
  | "indoor-transition"
  | "indoor-guidance"
  | "floor-confirmation"
  | "arrival"
  | "qr-error";

type PositionStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "low-accuracy"
  | "denied"
  | "skipped";

type QrPurpose = "entrance" | "floor-change" | "correction";

type StoredSession = {
  datasetVersion: string;
  screen: AppState;
  destinationId: string | null;
  confirmedCheckpointId: string | null;
  confirmedAt: string | null;
  currentIndoorStep: number;
};

type MieMapAppProps = {
  checkpointToken?: string;
};

const validStates: AppState[] = [
  "location-primer",
  "outdoor-browse",
  "destination-search",
  "destination-detail",
  "route-preview",
  "outdoor-guidance",
  "camera-primer",
  "qr-scanner",
  "manual-checkpoint",
  "checkpoint-confirmed",
  "indoor-transition",
  "indoor-guidance",
  "floor-confirmation",
  "arrival",
  "qr-error",
];

const demoCheckpointTokens: Record<string, string> = {
  "demo-entrance-a-1f": "entrance-a-1f",
  "demo-elevator-hall-2f": "elevator-hall-2f",
};

function isAppState(value: unknown): value is AppState {
  return typeof value === "string" && validStates.includes(value as AppState);
}

function formatConfirmedTime(value: string | null): string {
  if (!value) {
    return "読み取り直後";
  }

  return new Intl.DateTimeFormat("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function CategoryIcon({
  category,
  size = 19,
}: {
  category: PoiCategory;
  size?: number;
}) {
  const iconProps = { size, "aria-hidden": true };
  if (category === "baby") {
    return <Baby {...iconProps} />;
  }
  if (category === "toilet") {
    return <Toilet {...iconProps} />;
  }
  if (category === "entrance") {
    return <DoorOpen {...iconProps} />;
  }
  if (category === "information") {
    return <Info {...iconProps} />;
  }
  return <Store {...iconProps} />;
}

function BrandMark() {
  return (
    <div className="brand" aria-label="みえマプ">
      <span className="brand__mark" aria-hidden="true">
        <span />
      </span>
      <span className="brand__name">みえマプ</span>
    </div>
  );
}

function BottomSheet({
  children,
  size = "medium",
  label,
}: {
  children: ReactNode;
  size?: "compact" | "medium" | "full";
  label: string;
}) {
  return (
    <section
      className={`bottom-sheet bottom-sheet--${size}`}
      aria-label={label}
    >
      <div className="sheet-handle" aria-hidden="true" />
      {children}
    </section>
  );
}

function SafetyNotice() {
  return (
    <details className="safety-notice">
      <summary>
        <ShieldCheck size={16} aria-hidden="true" />
        固定データの注意
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <p>
        設備の運休・通路閉鎖は反映されません。現地の表示と係員の案内を優先してください。緊急時の避難には使用しないでください。
      </p>
    </details>
  );
}

type BarcodeDetectorResult = {
  rawValue?: string;
};

type BarcodeDetectorInstance = {
  detect(source: HTMLVideoElement): Promise<BarcodeDetectorResult[]>;
};

type BarcodeDetectorConstructor = new (options: {
  formats: string[];
}) => BarcodeDetectorInstance;

function QrScanner({
  onConfirmed,
  onManual,
}: {
  onConfirmed: () => void;
  onManual: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<
    "idle" | "requesting" | "live" | "denied"
  >("idle");
  const [canDetect, setCanDetect] = useState(true);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  useEffect(() => {
    if (cameraState !== "live" || !videoRef.current) {
      return;
    }

    const detectorConstructor = (
      window as Window & {
        BarcodeDetector?: BarcodeDetectorConstructor;
      }
    ).BarcodeDetector;
    if (!detectorConstructor) {
      return;
    }

    const detector = new detectorConstructor({ formats: ["qr_code"] });
    let detecting = false;
    const interval = window.setInterval(async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || detecting) {
        return;
      }

      detecting = true;
      try {
        const results = await detector.detect(video);
        const checkpointUrl = results.find((result) =>
          result.rawValue?.includes("/c/"),
        );
        if (checkpointUrl) {
          stopCamera();
          onConfirmed();
        }
      } catch {
        setCanDetect(false);
      } finally {
        detecting = false;
      }
    }, 700);

    return () => window.clearInterval(interval);
  }, [cameraState, onConfirmed, stopCamera]);

  const startCamera = async () => {
    setCameraState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCanDetect(
        Boolean(
          (
            window as Window & {
              BarcodeDetector?: BarcodeDetectorConstructor;
            }
          ).BarcodeDetector,
        ),
      );
      setCameraState("live");
    } catch {
      setCameraState("denied");
    }
  };

  return (
    <div className="qr-scanner">
      <div
        className={`scanner-viewport scanner-viewport--${cameraState}`}
        aria-label="QRコード読み取り枠"
      >
        <video ref={videoRef} autoPlay muted playsInline aria-hidden="true" />
        <span className="scanner-corner scanner-corner--tl" />
        <span className="scanner-corner scanner-corner--tr" />
        <span className="scanner-corner scanner-corner--bl" />
        <span className="scanner-corner scanner-corner--br" />
        {cameraState !== "live" && (
          <div className="scanner-placeholder">
            <ScanLine size={38} aria-hidden="true" />
            <span>入口・エレベーターホールのQR</span>
          </div>
        )}
      </div>

      {cameraState === "idle" && (
        <button className="primary-button" type="button" onClick={startCamera}>
          <Camera size={20} aria-hidden="true" />
          カメラを許可して読み取る
        </button>
      )}
      {cameraState === "requesting" && (
        <button className="primary-button" type="button" disabled>
          カメラを準備しています
        </button>
      )}
      {cameraState === "live" && (
        <p className="scanner-status" role="status">
          <span className="status-pulse" />
          QRコードを枠の中央に合わせてください
        </p>
      )}
      {cameraState === "denied" && (
        <div className="inline-alert inline-alert--error" role="alert">
          <CircleAlert size={19} aria-hidden="true" />
          <p>
            カメラを利用できません。ブラウザ設定を確認するか、地点を手動で選んでください。
          </p>
        </div>
      )}
      {!canDetect && cameraState === "live" && (
        <div className="inline-alert">
          <Info size={19} aria-hidden="true" />
          <p>この端末では自動認識を利用できません。手動選択を利用できます。</p>
        </div>
      )}

      <button className="secondary-button" type="button" onClick={onManual}>
        QRを使わず地点を選ぶ
      </button>
      <button className="text-button text-button--demo" type="button" onClick={onConfirmed}>
        デモ用QRを読み取ったことにする
      </button>
      <p className="privacy-copy">
        カメラ映像はQR判定にだけ使用し、保存・送信しません。
      </p>
    </div>
  );
}

export function MieMapApp({ checkpointToken }: MieMapAppProps) {
  const directCheckpointId = checkpointToken
    ? demoCheckpointTokens[checkpointToken] ?? null
    : null;
  const [screen, setScreen] = useState<AppState>(() => {
    if (!checkpointToken) {
      return "location-primer";
    }
    return directCheckpointId ? "checkpoint-confirmed" : "qr-error";
  });
  const [positionStatus, setPositionStatus] =
    useState<PositionStatus>("idle");
  const [userPosition, setUserPosition] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [trackingPaused, setTrackingPaused] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | PoiCategory>("all");
  const [selectedDestinationId, setSelectedDestinationId] = useState<
    string | null
  >(null);
  const [outdoorStepIndex, setOutdoorStepIndex] = useState(0);
  const [currentIndoorStep, setCurrentIndoorStep] = useState(0);
  const [confirmedCheckpointId, setConfirmedCheckpointId] = useState<
    string | null
  >(directCheckpointId);
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null);
  const [qrPurpose, setQrPurpose] = useState<QrPurpose>("entrance");
  const [useFloorFallback, setUseFloorFallback] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [restored, setRestored] = useState(false);

  const selectedDestination =
    destinations.find(
      (destination) => destination.id === selectedDestinationId,
    ) ?? null;
  const confirmedCheckpoint =
    checkpoints.find(
      (checkpoint) => checkpoint.id === confirmedCheckpointId,
    ) ?? null;
  const results = useMemo(
    () => searchDestinations(query, category),
    [query, category],
  );
  const indoorSteps = useMemo(
    () => (selectedDestination ? buildIndoorSteps(selectedDestination) : []),
    [selectedDestination],
  );
  const currentIndoorGuidance = indoorSteps[currentIndoorStep] ?? null;
  const indoorFloor =
    currentIndoorGuidance?.floor ?? confirmedCheckpoint?.floor ?? "1F";

  const transition = useCallback((next: AppState) => {
    if (typeof window !== "undefined") {
      window.history.pushState({ mieMapState: next }, "");
    }
    setScreen(next);
  }, []);

  useEffect(() => {
    if (checkpointToken || restored) {
      return;
    }

    const restoreTimer = window.setTimeout(() => {
      const saved = window.sessionStorage.getItem("mie-map-session");
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as StoredSession;
          if (
            parsed.datasetVersion === dataset.version &&
            isAppState(parsed.screen) &&
            parsed.screen !== "arrival"
          ) {
            setScreen(parsed.screen);
            setSelectedDestinationId(parsed.destinationId);
            setConfirmedCheckpointId(parsed.confirmedCheckpointId);
            setConfirmedAt(parsed.confirmedAt);
            setCurrentIndoorStep(parsed.currentIndoorStep);
          }
        } catch {
          window.sessionStorage.removeItem("mie-map-session");
        }
      }
      setRestored(true);
    }, 0);

    return () => window.clearTimeout(restoreTimer);
  }, [checkpointToken, restored]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.history.replaceState({ mieMapState: screen }, "");
    const handlePopState = (event: PopStateEvent) => {
      const next = (event.state as { mieMapState?: unknown } | null)
        ?.mieMapState;
      if (isAppState(next)) {
        setScreen(next);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [screen]);

  useEffect(() => {
    if (!restored && !checkpointToken) {
      return;
    }
    const session: StoredSession = {
      datasetVersion: dataset.version,
      screen,
      destinationId: selectedDestinationId,
      confirmedCheckpointId,
      confirmedAt,
      currentIndoorStep,
    };
    window.sessionStorage.setItem("mie-map-session", JSON.stringify(session));
  }, [
    checkpointToken,
    confirmedAt,
    confirmedCheckpointId,
    currentIndoorStep,
    restored,
    screen,
    selectedDestinationId,
  ]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js");
    }
  }, []);

  const requestLocation = () => {
    setPositionStatus("requesting");
    if (!navigator.geolocation) {
      setPositionStatus("denied");
      transition("outdoor-browse");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextPosition = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        setUserPosition(nextPosition);
        setPositionStatus(
          nextPosition.accuracy > 50 ? "low-accuracy" : "granted",
        );
        transition("outdoor-browse");
      },
      () => {
        setPositionStatus("denied");
        transition("outdoor-browse");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      },
    );
  };

  const skipLocation = () => {
    setPositionStatus("skipped");
    transition("outdoor-browse");
  };

  const selectDestination = (destination: Destination) => {
    setSelectedDestinationId(destination.id);
    transition("destination-detail");
  };

  const startGuidance = () => {
    setOutdoorStepIndex(0);
    setCurrentIndoorStep(0);
    if (confirmedCheckpointId) {
      transition("indoor-guidance");
      return;
    }
    if (positionStatus === "granted") {
      transition("outdoor-guidance");
      return;
    }
    setQrPurpose("entrance");
    transition("camera-primer");
  };

  const confirmQr = useCallback(() => {
    const now = new Date().toISOString();
    if (qrPurpose === "floor-change") {
      setConfirmedCheckpointId("elevator-hall-2f");
      setConfirmedAt(now);
      setCurrentIndoorStep((index) => index + 1);
      transition("indoor-guidance");
      return;
    }
    if (qrPurpose === "correction") {
      const checkpointId =
        indoorFloor === "2F" ? "elevator-hall-2f" : "elevator-hall-1f";
      setConfirmedCheckpointId(checkpointId);
      setConfirmedAt(now);
      transition("indoor-guidance");
      return;
    }
    setConfirmedCheckpointId("entrance-a-1f");
    setConfirmedAt(now);
    transition("indoor-transition");
  }, [indoorFloor, qrPurpose, transition]);

  const confirmManualCheckpoint = (checkpointId: string) => {
    setConfirmedCheckpointId(checkpointId);
    setConfirmedAt(new Date().toISOString());
    if (qrPurpose === "floor-change") {
      setCurrentIndoorStep((index) => index + 1);
      transition("indoor-guidance");
    } else if (qrPurpose === "correction") {
      transition("indoor-guidance");
    } else {
      transition("indoor-transition");
    }
  };

  const nextIndoorStep = () => {
    if (!currentIndoorGuidance) {
      return;
    }
    if (currentIndoorGuidance.kind === "arrival") {
      transition("arrival");
      return;
    }
    if (currentIndoorGuidance.kind === "elevator") {
      setQrPurpose("floor-change");
      transition("floor-confirmation");
      return;
    }
    setCurrentIndoorStep((index) =>
      Math.min(index + 1, indoorSteps.length - 1),
    );
  };

  const resetApp = () => {
    window.sessionStorage.removeItem("mie-map-session");
    setSelectedDestinationId(null);
    setConfirmedCheckpointId(null);
    setConfirmedAt(null);
    setCurrentIndoorStep(0);
    setOutdoorStepIndex(0);
    setQuery("");
    setCategory("all");
    setUseFloorFallback(false);
    transition("outdoor-browse");
  };

  const goBack = () => {
    if (screen === "destination-search") {
      transition(
        confirmedCheckpointId ? "checkpoint-confirmed" : "outdoor-browse",
      );
      return;
    }
    if (screen === "destination-detail") {
      transition("destination-search");
      return;
    }
    if (screen === "route-preview") {
      transition("destination-detail");
      return;
    }
    if (screen === "camera-primer") {
      transition(
        positionStatus === "granted"
          ? "outdoor-guidance"
          : "route-preview",
      );
      return;
    }
    if (screen === "qr-scanner" || screen === "manual-checkpoint") {
      transition(
        qrPurpose === "floor-change" ? "floor-confirmation" : "camera-primer",
      );
      return;
    }
    if (
      screen === "indoor-guidance" ||
      screen === "floor-confirmation" ||
      screen === "arrival"
    ) {
      setShowExitConfirm(true);
      return;
    }
    window.history.back();
  };

  const isIndoorContext =
    Boolean(confirmedCheckpointId) &&
    [
      "checkpoint-confirmed",
      "destination-search",
      "destination-detail",
      "route-preview",
      "indoor-transition",
      "indoor-guidance",
      "floor-confirmation",
      "arrival",
    ].includes(screen);
  const showOutdoorRoute = [
    "route-preview",
    "outdoor-guidance",
    "camera-primer",
    "qr-scanner",
  ].includes(screen);
  const showBackButton = !["location-primer", "outdoor-browse"].includes(screen);

  const handleMapMoved = useCallback(() => setTrackingPaused(true), []);
  const handleReturnToLocation = useCallback(
    () => setTrackingPaused(false),
    [],
  );
  const handleIndoorFallback = useCallback(
    () => setUseFloorFallback(true),
    [],
  );

  return (
    <main className="site-shell">
      <div className="app-frame">
        <header className="app-header">
          <div className="app-header__left">
            {showBackButton ? (
              <button
                className="icon-button"
                type="button"
                onClick={goBack}
                aria-label="前の画面へ戻る"
              >
                <ArrowLeft size={22} aria-hidden="true" />
              </button>
            ) : (
              <BrandMark />
            )}
          </div>
          {showBackButton && <BrandMark />}
          <span className="demo-badge">MVP デモ</span>
        </header>

        <div className="demo-ribbon" role="note">
          検証用プロトタイプです。現地移動には使用できません。
        </div>

        <div className="map-layer">
          {isIndoorContext ? (
            useFloorFallback ? (
              <FallbackFloorMap
                floor={indoorFloor}
                destinationName={
                  selectedDestination?.name ?? "目的地を選択してください"
                }
              />
            ) : (
              <IndoorScene
                floor={indoorFloor}
                destinationName={
                  selectedDestination?.name ?? "目的地を選択してください"
                }
                onFallback={handleIndoorFallback}
              />
            )
          ) : (
            <OutdoorMap
              showRoute={showOutdoorRoute}
              userPosition={userPosition}
              trackingPaused={trackingPaused}
              onMapMoved={handleMapMoved}
              onReturnToLocation={handleReturnToLocation}
            />
          )}
        </div>

        {screen === "location-primer" && (
          <BottomSheet label="位置情報の利用について" size="medium">
            <div className="sheet-heading">
              <span className="heading-icon">
                <LocateFixed size={22} aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">屋外案内を始める前に</p>
                <h1>現在地を使いますか？</h1>
              </div>
            </div>
            <p className="sheet-lead">
              現在地から段差のない入口まで、徒歩経路を案内するために使用します。
            </p>
            <ul className="trust-list">
              <li>
                <Check size={17} aria-hidden="true" />
                位置情報は画面表示と経路計算だけに使用
              </li>
              <li>
                <Check size={17} aria-hidden="true" />
                みえマプには保存しません
              </li>
              <li>
                <Check size={17} aria-hidden="true" />
                許可しなくても目的地検索は使えます
              </li>
            </ul>
            <button
              className="primary-button"
              type="button"
              onClick={requestLocation}
              disabled={positionStatus === "requesting"}
            >
              <LocateFixed size={20} aria-hidden="true" />
              {positionStatus === "requesting"
                ? "現在地を確認しています"
                : "現在地を使う"}
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={skipLocation}
            >
              入口QRから始める
            </button>
          </BottomSheet>
        )}

        {screen === "outdoor-browse" && (
          <BottomSheet label="目的地を探す" size="compact">
            {(positionStatus === "denied" ||
              positionStatus === "skipped") && (
              <div className="compact-alert">
                <Info size={17} aria-hidden="true" />
                屋外位置は未設定です。入口QRから屋内案内を始められます。
              </div>
            )}
            {positionStatus === "low-accuracy" && (
              <div className="compact-alert compact-alert--warning">
                <CircleAlert size={17} aria-hidden="true" />
                現在地の精度が低いため、自動案内は開始しません。
              </div>
            )}
            <button
              className="search-launcher"
              type="button"
              onClick={() => transition("destination-search")}
            >
              <Search size={21} aria-hidden="true" />
              <span>東京国際フォーラム内を検索</span>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <div className="facility-meta">
              <span>
                <MapPin size={16} aria-hidden="true" />
                東京国際フォーラム ガラス棟
              </span>
              <span className="data-status">データ {dataset.version}</span>
            </div>
          </BottomSheet>
        )}

        {screen === "destination-search" && (
          <BottomSheet label="目的地検索" size="full">
            <div className="sheet-title-row">
              <div>
                <p className="eyebrow">東京国際フォーラム ガラス棟</p>
                <h1>どこへ行きますか？</h1>
              </div>
              <button
                className="icon-button icon-button--muted"
                type="button"
                onClick={goBack}
                aria-label="検索を閉じる"
              >
                <X size={21} aria-hidden="true" />
              </button>
            </div>
            {confirmedCheckpoint && (
              <div className="confirmed-strip">
                <MapPin size={17} aria-hidden="true" />
                最終確認: {confirmedCheckpoint.name}・{confirmedCheckpoint.floor}
              </div>
            )}
            <label className="search-field">
              <Search size={20} aria-hidden="true" />
              <span className="sr-only">目的地を検索</span>
              <input
                type="search"
                placeholder="例：授乳室、トイレ、案内所"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="検索語を消去"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </label>
            <div className="category-list" aria-label="目的地カテゴリ">
              {categories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={category === item.id ? "is-selected" : ""}
                  aria-pressed={category === item.id}
                  onClick={() => setCategory(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="result-heading">
              <strong>{results.length}件</strong>
              <span>検索語は保存・送信されません</span>
            </div>
            <div className="search-results">
              {results.length > 0 ? (
                results.map((destination) => (
                  <button
                    key={destination.id}
                    className="destination-row"
                    type="button"
                    onClick={() => selectDestination(destination)}
                  >
                    <span
                      className={`category-icon category-icon--${destination.category}`}
                    >
                      <CategoryIcon category={destination.category} />
                    </span>
                    <span className="destination-row__copy">
                      <strong>{destination.name}</strong>
                      <span>
                        {destination.floor} ・ {destination.categoryLabel}
                      </span>
                    </span>
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                ))
              ) : (
                <div className="empty-state">
                  <Search size={28} aria-hidden="true" />
                  <h2>見つかりませんでした</h2>
                  <p>
                    「授乳室」「多目的トイレ」など、短い言葉で試してください。
                  </p>
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setCategory("all");
                    }}
                  >
                    すべての目的地を見る
                  </button>
                </div>
              )}
            </div>
          </BottomSheet>
        )}

        {screen === "destination-detail" && selectedDestination && (
          <BottomSheet label="目的地の詳細" size="medium">
            <div
              className={`poi-visual poi-visual--${selectedDestination.category}`}
              aria-hidden="true"
            >
              <CategoryIcon category={selectedDestination.category} size={34} />
              <span>{selectedDestination.floor}</span>
            </div>
            <div className="poi-heading">
              <span>{selectedDestination.categoryLabel}</span>
              <h1>{selectedDestination.name}</h1>
              <p>
                <MapPin size={16} aria-hidden="true" />
                {selectedDestination.floor} ・ {selectedDestination.feature}
              </p>
            </div>
            <p className="poi-description">{selectedDestination.description}</p>
            <button
              className="primary-button"
              type="button"
              onClick={() => transition("route-preview")}
            >
              <Navigation size={20} aria-hidden="true" />
              ここへ行く
            </button>
          </BottomSheet>
        )}

        {screen === "route-preview" && selectedDestination && (
          <BottomSheet label="経路プレビュー" size="medium">
            <p className="eyebrow">段差のない経路・MVPデモ</p>
            <h1 className="route-title">{selectedDestination.name}まで</h1>
            <div className="route-stats">
              <div>
                <span>
                  <Clock3 size={17} aria-hidden="true" />
                  所要時間
                </span>
                <strong>約7分</strong>
              </div>
              <div>
                <span>
                  <Footprints size={17} aria-hidden="true" />
                  距離
                </span>
                <strong>約250m</strong>
              </div>
              <div>
                <span>
                  <Accessibility size={17} aria-hidden="true" />
                  階移動
                </span>
                <strong>{selectedDestination.floor === "2F" ? "1回" : "なし"}</strong>
              </div>
            </div>
            <div className="route-summary">
              <div className="route-summary__segment">
                <span className="segment-icon">2D</span>
                <p>
                  <strong>屋外</strong>
                  バリアフリー入口 A へ
                </p>
              </div>
              <span className="route-summary__connector" />
              <div className="route-summary__segment">
                <span className="segment-icon segment-icon--indoor">3D</span>
                <p>
                  <strong>屋内</strong>
                  {selectedDestination.floor === "2F"
                    ? "エレベーターで2階へ"
                    : "1階を段差なく移動"}
                </p>
              </div>
            </div>
            <div className="inline-alert inline-alert--warning">
              <CircleAlert size={19} aria-hidden="true" />
              <p>
                この公開版は検証用デモです。現地での経路・設備状態は保証していません。
              </p>
            </div>
            <p className="verified-copy">
              デモデータ更新: {dataset.verifiedAt}
            </p>
            <button className="primary-button" type="button" onClick={startGuidance}>
              <Navigation size={20} aria-hidden="true" />
              {confirmedCheckpointId
                ? "屋内デモ案内を開始"
                : positionStatus === "granted"
                  ? "デモ案内を開始"
                  : "入口QRから始める"}
            </button>
            <SafetyNotice />
          </BottomSheet>
        )}

        {screen === "outdoor-guidance" && selectedDestination && (
          <BottomSheet label="屋外案内" size="compact">
            <div className="guidance-kicker">
              <span className="mode-chip">屋外 2D</span>
              <span>
                {outdoorStepIndex + 1} / {outdoorSteps.length}
              </span>
            </div>
            <div className="current-instruction" aria-live="polite">
              <Navigation size={28} aria-hidden="true" />
              <div>
                <h1>{outdoorSteps[outdoorStepIndex].title}</h1>
                <p>{outdoorSteps[outdoorStepIndex].detail}</p>
              </div>
            </div>
            <div className="guidance-actions">
              {outdoorStepIndex > 0 && (
                <button
                  className="small-secondary-button"
                  type="button"
                  onClick={() =>
                    setOutdoorStepIndex((index) => Math.max(0, index - 1))
                  }
                >
                  戻る
                </button>
              )}
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  if (outdoorStepIndex === outdoorSteps.length - 1) {
                    setQrPurpose("entrance");
                    transition("camera-primer");
                  } else {
                    setOutdoorStepIndex((index) => index + 1);
                  }
                }}
              >
                {outdoorStepIndex === outdoorSteps.length - 1
                  ? "入口に着いた"
                  : "次へ"}
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
            <SafetyNotice />
          </BottomSheet>
        )}

        {screen === "camera-primer" && (
          <BottomSheet label="カメラの利用について" size="medium">
            <div className="sheet-heading">
              <span className="heading-icon heading-icon--orange">
                <Camera size={22} aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">
                  {qrPurpose === "correction"
                    ? "確認地点を更新"
                    : "屋内案内へ切り替え"}
                </p>
                <h1>QRコードを読み取ります</h1>
              </div>
            </div>
            <p className="sheet-lead">
              {qrPurpose === "correction"
                ? "近くの入口またはエレベーターホールのQRで、今いる地点を確認します。"
                : "入口のQRで、屋内案内の出発地点を確認します。リアルタイム追跡ではありません。"}
            </p>
            <ul className="trust-list">
              <li>
                <Check size={17} aria-hidden="true" />
                カメラ映像は端末内のQR判定だけに使用
              </li>
              <li>
                <Check size={17} aria-hidden="true" />
                映像も読み取り履歴も保存しません
              </li>
            </ul>
            <button
              className="primary-button"
              type="button"
              onClick={() => transition("qr-scanner")}
            >
              <ScanLine size={20} aria-hidden="true" />
              QRを読み取る
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => transition("manual-checkpoint")}
            >
              地点を手動で選ぶ
            </button>
          </BottomSheet>
        )}

        {screen === "qr-scanner" && (
          <BottomSheet label="QRコードを読み取る" size="full">
            <div className="sheet-title-row">
              <div>
                <p className="eyebrow">確認地点</p>
                <h1>QRを枠に合わせてください</h1>
              </div>
              <button
                className="icon-button icon-button--muted"
                type="button"
                onClick={goBack}
                aria-label="QR読み取りを閉じる"
              >
                <X size={21} aria-hidden="true" />
              </button>
            </div>
            <QrScanner
              onConfirmed={confirmQr}
              onManual={() => transition("manual-checkpoint")}
            />
          </BottomSheet>
        )}

        {screen === "manual-checkpoint" && (
          <BottomSheet label="確認地点を手動で選ぶ" size="full">
            <div className="sheet-title-row">
              <div>
                <p className="eyebrow">QRを使わない方法</p>
                <h1>今いる場所を選んでください</h1>
              </div>
              <button
                className="icon-button icon-button--muted"
                type="button"
                onClick={goBack}
                aria-label="地点選択を閉じる"
              >
                <X size={21} aria-hidden="true" />
              </button>
            </div>
            <p className="sheet-lead">
              名称と目印を確認してから「ここにいます」を押してください。
            </p>
            <div className="checkpoint-list">
              {checkpoints
                .filter((checkpoint) => {
                  if (qrPurpose === "floor-change") {
                    return checkpoint.floor === "2F";
                  }
                  if (qrPurpose === "entrance") {
                    return checkpoint.id === "entrance-a-1f";
                  }
                  return true;
                })
                .map((checkpoint) => (
                  <article className="checkpoint-card" key={checkpoint.id}>
                    <span className="checkpoint-card__icon">
                      <MapPin size={21} aria-hidden="true" />
                    </span>
                    <div>
                      <span>{checkpoint.floor}</span>
                      <h2>{checkpoint.name}</h2>
                      <p>{checkpoint.feature}</p>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => confirmManualCheckpoint(checkpoint.id)}
                      >
                        ここにいます
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          </BottomSheet>
        )}

        {screen === "checkpoint-confirmed" && confirmedCheckpoint && (
          <BottomSheet label="確認地点を確認" size="medium">
            <div className="checkpoint-success">
              <span className="checkpoint-success__icon">
                <Check size={26} aria-hidden="true" />
              </span>
              <p className="eyebrow">チェックポイントを確認しました</p>
              <h1>{confirmedCheckpoint.name}</h1>
              <p>
                {confirmedCheckpoint.floor} ・ {confirmedCheckpoint.feature}
              </p>
            </div>
            <div className="confirmed-definition">
              <Info size={18} aria-hidden="true" />
              <p>
                これはリアルタイム現在地ではなく、QRで最後に確認した地点です。
              </p>
            </div>
            <button
              className="primary-button"
              type="button"
              onClick={() => transition("destination-search")}
            >
              <Search size={20} aria-hidden="true" />
              目的地を選ぶ
            </button>
            <p className="verified-copy">データ版 {dataset.version}</p>
          </BottomSheet>
        )}

        {screen === "indoor-transition" &&
          selectedDestination &&
          confirmedCheckpoint && (
            <BottomSheet label="屋内案内への切り替え" size="medium">
              <div className="transition-visual" aria-hidden="true">
                <span>2D</span>
                <span className="transition-line">
                  <ChevronRight size={20} />
                </span>
                <span className="transition-visual__active">3D</span>
              </div>
              <p className="eyebrow">屋内案内へ切り替えます</p>
              <h1 className="route-title">{confirmedCheckpoint.name}から</h1>
              <div className="transition-detail">
                <div>
                  <span>確認地点</span>
                  <strong>
                    {confirmedCheckpoint.floor} {confirmedCheckpoint.name}
                  </strong>
                </div>
                <div>
                  <span>目的地</span>
                  <strong>
                    {selectedDestination.floor} {selectedDestination.name}
                  </strong>
                </div>
              </div>
              <button
                className="primary-button"
                type="button"
                onClick={() => transition("indoor-guidance")}
              >
                屋内デモ案内を見る
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </BottomSheet>
          )}

        {screen === "indoor-guidance" &&
          selectedDestination &&
          currentIndoorGuidance &&
          confirmedCheckpoint && (
            <BottomSheet label="屋内案内" size="compact">
              <div className="guidance-kicker">
                <span className="mode-chip mode-chip--indoor">
                  屋内 {useFloorFallback ? "2D" : "3D"}・{indoorFloor}
                </span>
                <span>
                  {currentIndoorStep + 1} / {indoorSteps.length}
                </span>
              </div>
              <div className="confirmed-location">
                <MapPin size={16} aria-hidden="true" />
                最終確認: {confirmedCheckpoint.name}・
                {formatConfirmedTime(confirmedAt)}
              </div>
              <div className="current-instruction" aria-live="polite">
                {currentIndoorGuidance.kind === "elevator" ? (
                  <Accessibility size={29} aria-hidden="true" />
                ) : (
                  <Navigation size={29} aria-hidden="true" />
                )}
                <div>
                  <h1>{currentIndoorGuidance.title}</h1>
                  <p>{currentIndoorGuidance.detail}</p>
                </div>
              </div>
              <div className="guidance-actions">
                {currentIndoorStep > 0 && (
                  <button
                    className="small-secondary-button"
                    type="button"
                    onClick={() =>
                      setCurrentIndoorStep((index) => Math.max(0, index - 1))
                    }
                  >
                    戻る
                  </button>
                )}
                <button
                  className="primary-button"
                  type="button"
                  onClick={nextIndoorStep}
                >
                  {currentIndoorGuidance.kind === "arrival"
                    ? "到着しました"
                    : currentIndoorGuidance.kind === "elevator"
                      ? "2階に着いた"
                      : "次へ"}
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
              <div className="guidance-links">
                <button
                  type="button"
                  onClick={() => {
                    setQrPurpose("correction");
                    transition("camera-primer");
                  }}
                >
                  地点を確認し直す
                </button>
                <button type="button" onClick={() => setShowExitConfirm(true)}>
                  案内を終了
                </button>
              </div>
              <details className="step-list">
                <summary>全手順を見る</summary>
                <ol>
                  {indoorSteps.map((step, index) => (
                    <li
                      key={step.id}
                      aria-current={
                        index === currentIndoorStep ? "step" : undefined
                      }
                    >
                      <span>{index + 1}</span>
                      <div>
                        <strong>{step.title}</strong>
                        <small>{step.floor}</small>
                      </div>
                    </li>
                  ))}
                </ol>
              </details>
              <SafetyNotice />
            </BottomSheet>
          )}

        {screen === "floor-confirmation" && (
          <BottomSheet label="到着階の確認" size="medium">
            <div className="floor-change-icon" aria-hidden="true">
              <span>1F</span>
              <ChevronRight size={22} />
              <span>2F</span>
            </div>
            <p className="eyebrow">階を移動しました</p>
            <h1 className="route-title">2階の地点を確認してください</h1>
            <p className="sheet-lead">
              エレベーターを降りた正面のQRを読み取るまで、次の区間は始まりません。
            </p>
            <button
              className="primary-button"
              type="button"
              onClick={() => transition("qr-scanner")}
            >
              <ScanLine size={20} aria-hidden="true" />
              2階のQRを読み取る
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={() => transition("manual-checkpoint")}
            >
              地点を手動で選ぶ
            </button>
            <SafetyNotice />
          </BottomSheet>
        )}

        {screen === "arrival" && selectedDestination && (
          <BottomSheet label="目的地に到着" size="medium">
            <div className="arrival-mark" aria-hidden="true">
              <Check size={35} />
            </div>
            <p className="eyebrow">デモ案内が完了しました</p>
            <h1 className="arrival-title">{selectedDestination.name}</h1>
            <p className="arrival-location">
              <MapPin size={18} aria-hidden="true" />
              {selectedDestination.floor} ・ {selectedDestination.feature}
            </p>
            <button className="primary-button" type="button" onClick={resetApp}>
              マップに戻る
            </button>
            <SafetyNotice />
          </BottomSheet>
        )}

        {screen === "qr-error" && (
          <BottomSheet label="QRコードエラー" size="medium">
            <div className="error-mark" aria-hidden="true">
              <CircleAlert size={30} />
            </div>
            <p className="eyebrow eyebrow--error">QRを確認できませんでした</p>
            <h1 className="route-title">このチェックポイントは使えません</h1>
            <p className="sheet-lead">
              QRが古いか、デモ用データに含まれていません。入口のQRをもう一度読み取ってください。
            </p>
            <Link className="primary-button" href="/c/demo-entrance-a-1f">
              デモ用入口QRを開く
            </Link>
            <Link className="secondary-button" href="/">
              屋外マップへ戻る
            </Link>
          </BottomSheet>
        )}

        {showExitConfirm && (
          <div className="dialog-scrim" role="presentation">
            <section
              className="confirm-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="exit-dialog-title"
            >
              <span className="confirm-dialog__icon">
                <CircleAlert size={22} aria-hidden="true" />
              </span>
              <h2 id="exit-dialog-title">案内を終了しますか？</h2>
              <p>
                目的地と確認地点は破棄されます。ブラウザの「戻る」だけでは案内を終了しません。
              </p>
              <button
                className="danger-button"
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  resetApp();
                }}
              >
                案内を終了
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => setShowExitConfirm(false)}
              >
                案内を続ける
              </button>
            </section>
          </div>
        )}
      </div>
      <aside className="desktop-context" aria-hidden="true">
        <span className="desktop-context__eyebrow">MIE MAP / MVP</span>
        <h2>屋外から屋内まで、迷わずつなぐ。</h2>
        <p>
          ベビーカーでの移動に必要な情報だけを、片手で確認できる施設ナビゲーション。
        </p>
        <div className="desktop-context__legend">
          <span>
            <i className="legend-line" />
            段差のない経路
          </span>
          <span>
            <i className="legend-dot legend-dot--start" />
            最後に確認した地点
          </span>
        </div>
      </aside>
    </main>
  );
}
