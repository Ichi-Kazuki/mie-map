export type PoiCategory =
  | "spot"
  | "baby"
  | "toilet"
  | "entrance"
  | "information";

export type Destination = {
  id: string;
  name: string;
  reading: string;
  aliases: string[];
  floor: "1F" | "2F";
  category: PoiCategory;
  categoryLabel: string;
  description: string;
  feature: string;
};

export type GuidanceStep = {
  id: string;
  title: string;
  detail: string;
  floor: "1F" | "2F";
  distanceM?: number;
  kind: "walk" | "turn" | "elevator" | "arrival";
};

export type Checkpoint = {
  id: string;
  name: string;
  floor: "1F" | "2F";
  feature: string;
};

export const dataset = {
  version: "2026.07.1-demo",
  verifiedAt: "2026年7月29日",
  status: "draft" as const,
};

export const categories: Array<{
  id: "all" | PoiCategory;
  label: string;
}> = [
  { id: "all", label: "すべて" },
  { id: "baby", label: "授乳・おむつ" },
  { id: "toilet", label: "トイレ" },
  { id: "entrance", label: "出入口" },
  { id: "information", label: "案内所" },
  { id: "spot", label: "店舗・施設" },
];

export const destinations: Destination[] = [
  {
    id: "nursing-room-2f",
    name: "授乳室・おむつ交換スペース",
    reading: "じゅにゅうしつ おむつこうかんすぺーす",
    aliases: ["ベビールーム", "授乳", "おむつ"],
    floor: "2F",
    category: "baby",
    categoryLabel: "授乳・おむつ",
    description:
      "授乳とおむつ交換に利用できる個室スペースです。エレベーターを使う経路で案内します。",
    feature: "ガラス棟2階、エレベーターホールの近く",
  },
  {
    id: "accessible-toilet-2f",
    name: "バリアフリートイレ",
    reading: "ばりあふりーといれ",
    aliases: ["多目的トイレ", "車椅子トイレ", "だれでもトイレ"],
    floor: "2F",
    category: "toilet",
    categoryLabel: "バリアフリートイレ",
    description:
      "ベビーカーのまま入りやすい広さを想定したトイレです。",
    feature: "2F北側通路、案内サインの先",
  },
  {
    id: "information-1f",
    name: "ガラス棟 案内所",
    reading: "がらすとう あんないじょ",
    aliases: ["インフォメーション", "受付", "総合案内"],
    floor: "1F",
    category: "information",
    categoryLabel: "案内所",
    description:
      "施設案内を確認できるカウンターです。入口Aから同じ階を移動します。",
    feature: "1F中央、吹き抜け側",
  },
  {
    id: "barrier-free-entrance-a",
    name: "バリアフリー入口 A",
    reading: "ばりあふりーいりぐち えー",
    aliases: ["入口", "エントランス", "ガラス棟入口"],
    floor: "1F",
    category: "entrance",
    categoryLabel: "出入口",
    description:
      "地上広場から段差なく入れる想定の入口です。入口QRの設置地点です。",
    feature: "1F南側、地上広場に面した入口",
  },
  {
    id: "glass-lounge-2f",
    name: "ガラス棟ラウンジ（デモ）",
    reading: "がらすとうらうんじ",
    aliases: ["休憩", "ラウンジ", "ベンチ"],
    floor: "2F",
    category: "spot",
    categoryLabel: "店舗・施設",
    description:
      "MVPの検索・経路表示を確認するためのデモ目的地です。",
    feature: "2F東側、ガラス壁沿い",
  },
];

export const checkpoints: Checkpoint[] = [
  {
    id: "entrance-a-1f",
    name: "バリアフリー入口 A",
    floor: "1F",
    feature: "地上広場側の自動ドアを入ってすぐ",
  },
  {
    id: "elevator-hall-1f",
    name: "1F エレベーターホール",
    floor: "1F",
    feature: "ガラス壁側の2基のエレベーター前",
  },
  {
    id: "elevator-hall-2f",
    name: "2F エレベーターホール",
    floor: "2F",
    feature: "エレベーターを降りた正面",
  },
];

export const outdoorSteps: GuidanceStep[] = [
  {
    id: "outdoor-1",
    title: "地上広場へ向かいます",
    detail: "歩道を約120m、そのまま進んでください。",
    floor: "1F",
    distanceM: 120,
    kind: "walk",
  },
  {
    id: "outdoor-2",
    title: "次の角を右へ",
    detail: "横断歩道を渡り、ガラス棟に沿って進みます。",
    floor: "1F",
    distanceM: 55,
    kind: "turn",
  },
  {
    id: "outdoor-3",
    title: "右側の入口 A へ",
    detail: "段差のない自動ドアがバリアフリー入口です。",
    floor: "1F",
    distanceM: 20,
    kind: "arrival",
  },
];

export function buildIndoorSteps(destination: Destination): GuidanceStep[] {
  if (destination.floor === "1F") {
    return [
      {
        id: "indoor-1",
        title: "入口から通路を直進",
        detail: "床のオレンジ色の経路に沿って進みます。",
        floor: "1F",
        distanceM: 38,
        kind: "walk",
      },
      {
        id: "indoor-2",
        title: "吹き抜けの手前を左へ",
        detail: `${destination.name}の案内サインを確認してください。`,
        floor: "1F",
        distanceM: 18,
        kind: "turn",
      },
      {
        id: "indoor-3",
        title: `${destination.name}に到着`,
        detail: "周囲を確認し、到着したら案内を完了してください。",
        floor: "1F",
        kind: "arrival",
      },
    ];
  }

  return [
    {
      id: "indoor-1",
      title: "入口から通路を直進",
      detail: "床のオレンジ色の経路に沿って進みます。",
      floor: "1F",
      distanceM: 42,
      kind: "walk",
    },
    {
      id: "indoor-2",
      title: "左側のエレベーターへ",
      detail: "階段とエスカレーターは使いません。",
      floor: "1F",
      distanceM: 24,
      kind: "turn",
    },
    {
      id: "indoor-3",
      title: "エレベーターで2階へ",
      detail: "2階に着いたら、ホールのQRで地点を確認します。",
      floor: "1F",
      kind: "elevator",
    },
    {
      id: "indoor-4",
      title: "エレベーターを出て右へ",
      detail: `${destination.name}のサインまで進みます。`,
      floor: "2F",
      distanceM: 31,
      kind: "turn",
    },
    {
      id: "indoor-5",
      title: `${destination.name}に到着`,
      detail: "周囲を確認し、到着したら案内を完了してください。",
      floor: "2F",
      kind: "arrival",
    },
  ];
}

export function normalizeSearchTerm(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[\u3041-\u3096]/g, (character) =>
      String.fromCharCode(character.charCodeAt(0) + 0x60),
    );
}

export function searchDestinations(
  query: string,
  category: "all" | PoiCategory,
): Destination[] {
  const normalizedQuery = normalizeSearchTerm(query);

  return destinations.filter((destination) => {
    const matchesCategory =
      category === "all" || destination.category === category;
    const searchable = [
      destination.name,
      destination.reading,
      ...destination.aliases,
    ]
      .map(normalizeSearchTerm)
      .join(" ");

    return (
      matchesCategory &&
      (normalizedQuery.length === 0 || searchable.includes(normalizedQuery))
    );
  });
}
