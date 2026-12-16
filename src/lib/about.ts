// src/lib/about.ts  (server-safe, walang "use client")
import {
  milestones as dMilestones,
  specs as dSpecs,
  values as dValues,
  places as dPlaces,
  landline as dLandline,
  mobile as dMobile,
  centers as dCenters,
  vision as dVision,
  mission as dMission,
} from "@/components/about/content"; // <- ayusin ang path kung iba

/* ---------- types ---------- */

type Pair = [string, string];
type Pin = [number, number];

type ApiPage = {
  settings: {
    hero_title?: string | null;
    hero_copy?: string | null;
    hero_image?: string | null;
    hero_image_alt?: string | null;
    vision?: string | null;
    mission?: string | null;
    general_email?: string | null;
  };
  milestones: { tag: string; title: string; copy: string }[];
  specs: { value: string; label: string }[];
  values: { name: string; caption: string; description: string }[];
  places: {
    tag: string;
    title: string;
    address: string;
    note: string | null;
  }[];
  phones: {
    type: "landline" | "mobile";
    label: string | null;
    number: string;
  }[];
  contacts: { label: string; email: string }[];
  centers: {
    group: string;
    name: string;
    address: string;
    pin_x: number | string | null;
    pin_y: number | string | null;
  }[];
};

export type AboutData = {
  hero: { title: string; copy: string; image: string; imageAlt: string };
  milestones: { tag: string; title: string; copy: string }[];
  specs: Pair[];
  vision: string;
  mission: string;
  values: Pair[];
  descriptions: Record<string, string>;
  places: { tag: string; title: string; lines: string[]; note: string }[];
  landline: string[];
  mobile: string[];
  email: string;
  contacts: { label: string; email: string }[];
  centers: { group: string; items: Pair[] }[];
  pins: (Pin | null)[];
};

/* ---------- config ---------- */

export const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

/* ---------- defaults (ginagamit kapag walang data / nag-error ang API) ---------- */

const DEFAULT_HERO: AboutData["hero"] = {
  title: "A closer look at the people, purpose, and progress behind Quanta.",
  copy: "We're committed to delivering quality products and exceptional service that stand out — trusted by customers, partners, and communities alike.",
  image: "/images/our-group/OPS-4.png",
  imageAlt: "Quanta Paper technicians operating a converting line",
};

const DEFAULT_DESCRIPTIONS: Record<string, string> = {
  "Passion for Excellence":
    "We continuously improve our processes, embrace innovation, and strive to deliver quality in everything we do.",
  Integrity:
    "We uphold honesty, transparency, and accountability, ensuring that we do what is right in every decision and action.",
  "Care for Others":
    "We treat everyone with respect and compassion, fostering a safe, supportive, and inclusive environment for all.",
  Teamwork:
    "We collaborate, share ideas, and support one another, combining our strengths to achieve common goals and greater results.",
  "Customer Focus":
    "We understand our customers' needs and deliver reliable products, consistent quality, and responsive service that build lasting trust.",
  "Love for Mother Earth":
    "We promote responsible resource use, reduce waste, and adopt sustainable practices to help protect the environment for future generations.",
  Resourcefulness:
    "We think creatively, adapt to challenges, and maximize available resources to develop practical, efficient, and innovative solutions.",
};

const DEFAULT_PINS: Pin[] = [
  [69.9, 42.5],
  [48.0, 52.4],
  [64.9, 54.1],
  [56.3, 57.3],
  [75.9, 65.7],
  [79.1, 74.9],
];

const DEFAULT_CONTACTS = [
  { label: "Consumer Sales", email: "salesadmin@quantapaper.com" },
  {
    label: "Institutional Sales",
    email: "quanta.institutionals@quantapaper.com",
  },
  { label: "Credit & Collection", email: "cnc@quantapaper.com" },
  { label: "Human Resources", email: "human.resources@quantapaper.com" },
];

// Ito ang nag-aayos ng TypeScript error: string[][] -> [string, string][]
const defaultSpecs = dSpecs as unknown as Pair[];
const defaultValues = dValues as unknown as Pair[];
const defaultCenters = dCenters as unknown as AboutData["centers"];

/* ---------- helpers ---------- */

/** "about/abc.jpg" -> "http://localhost:8000/storage/about/abc.jpg" */
function storageUrl(path?: string | null, fallback = ""): string {
  if (!path) return fallback;
  if (/^https?:\/\//.test(path) || path.startsWith("/")) return path;
  return `${API_ORIGIN}/storage/${path}`;
}

const phoneText = (p: { label: string | null; number: string }) =>
  p.label ? `${p.label}: ${p.number}` : p.number;

function nonEmpty<T>(a: T[] | undefined | null): T[] | null {
  return a && a.length > 0 ? a : null;
}

/* ---------- main ---------- */

export async function getAbout(): Promise<AboutData> {
  let raw: Partial<ApiPage> = {};

  try {
    const res = await fetch(`${API_ORIGIN}/api/v1/about`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 30 }, // bagong data pagkalipas ng max 30 seconds
    });
    if (res.ok) raw = (await res.json()).data ?? {};
  } catch {
    /* gagamitin ang defaults */
  }

  const s = raw.settings ?? {};

  const apiMilestones = nonEmpty(raw.milestones);
  const apiSpecs = nonEmpty(raw.specs);
  const apiValues = nonEmpty(raw.values);
  const apiPlaces = nonEmpty(raw.places);
  const apiPhones = nonEmpty(raw.phones);
  const apiContacts = nonEmpty(raw.contacts);
  const apiCenters = nonEmpty(raw.centers);

  /* centers: igrupo ayon sa group; ang numero ay sunod sa pagkakalista */
  let centers: AboutData["centers"] = defaultCenters;
  let pins: AboutData["pins"] = DEFAULT_PINS;

  if (apiCenters) {
    const groups = new Map<string, ApiPage["centers"]>();
    for (const c of apiCenters) {
      groups.set(c.group, [...(groups.get(c.group) ?? []), c]);
    }

    centers = [...groups].map(([group, rows]) => ({
      group,
      items: rows.map((c): Pair => [c.name, c.address]),
    }));

    pins = [...groups.values()]
      .flat()
      .map((c): Pin | null =>
        c.pin_x != null && c.pin_y != null
          ? [Number(c.pin_x), Number(c.pin_y)]
          : null,
      );
  }

  return {
    hero: {
      title: s.hero_title || DEFAULT_HERO.title,
      copy: s.hero_copy || DEFAULT_HERO.copy,
      image: storageUrl(s.hero_image, DEFAULT_HERO.image),
      imageAlt: s.hero_image_alt || DEFAULT_HERO.imageAlt,
    },

    milestones: apiMilestones ?? dMilestones,

    specs: apiSpecs
      ? apiSpecs.map((x): Pair => [x.value, x.label])
      : defaultSpecs,

    vision: s.vision || dVision,
    mission: s.mission || dMission,

    values: apiValues
      ? apiValues.slice(0, 7).map((v): Pair => [v.name, v.caption])
      : defaultValues,

    descriptions: apiValues
      ? Object.fromEntries(apiValues.map((v) => [v.name, v.description]))
      : DEFAULT_DESCRIPTIONS,

    places: apiPlaces
      ? apiPlaces.map((p) => ({
          tag: p.tag,
          title: p.title,
          lines: p.address
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean),
          note: p.note ?? "",
        }))
      : dPlaces,

    landline: apiPhones
      ? apiPhones.filter((p) => p.type === "landline").map(phoneText)
      : dLandline,

    mobile: apiPhones
      ? apiPhones.filter((p) => p.type === "mobile").map(phoneText)
      : dMobile,

    email: s.general_email || "wecare@quantapaper.com",
    contacts: apiContacts ?? DEFAULT_CONTACTS,

    centers,
    pins,
  };
}
