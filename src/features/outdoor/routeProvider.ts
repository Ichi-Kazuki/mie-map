export type OutdoorRoute = {
  geometry: GeoJSON.LineString;
  distanceM: number;
  durationS: number;
  entranceName: string;
};

export interface OutdoorRouteProvider {
  getPreviewRoute(): Promise<OutdoorRoute>;
}

const demoRoute: OutdoorRoute = {
  geometry: {
    type: "LineString",
    coordinates: [
      [139.76265, 35.67465],
      [139.76302, 35.67505],
      [139.76355, 35.67548],
      [139.76408, 35.67584],
      [139.76456, 35.67628],
      [139.7649, 35.67661],
    ],
  },
  distanceM: 195,
  durationS: 240,
  entranceName: "バリアフリー入口 A",
};

export const outdoorRouteProvider: OutdoorRouteProvider = {
  async getPreviewRoute(): Promise<OutdoorRoute> {
    return demoRoute;
  },
};

export function getDemoOutdoorRoute(): OutdoorRoute {
  return demoRoute;
}
