"use client";

import { Accessibility, ArrowUp, DoorOpen, PanelsTopLeft } from "lucide-react";

type FallbackFloorMapProps = {
  floor: "1F" | "2F";
  destinationName: string;
};

export function FallbackFloorMap({
  floor,
  destinationName,
}: FallbackFloorMapProps) {
  return (
    <section className="fallback-floor" aria-label={`${floor}の簡易2Dフロア図`}>
      <div className="fallback-floor__status">
        <PanelsTopLeft size={17} aria-hidden="true" />
        軽量2D表示
      </div>
      <div className="floor-plan" aria-hidden="true">
        <span className="floor-plan__room floor-plan__room--one" />
        <span className="floor-plan__room floor-plan__room--two" />
        <span className="floor-plan__room floor-plan__room--three" />
        <span className="floor-plan__route" />
        <span className="floor-plan__start">
          <DoorOpen size={18} />
        </span>
        <span className="floor-plan__elevator">
          <Accessibility size={18} />
        </span>
        <span className="floor-plan__arrow">
          <ArrowUp size={18} />
        </span>
        <span className="floor-plan__destination" />
      </div>
      <div className="floor-plan__legend">
        <span>
          <i className="legend-dot legend-dot--start" />
          確認地点
        </span>
        <span>
          <i className="legend-line" />
          段差なし経路
        </span>
        <span>
          <i className="legend-dot legend-dot--destination" />
          {destinationName}
        </span>
      </div>
    </section>
  );
}
