import type { DistributionItem, TrendPoint } from "@/lib/api/adminUsers";
import { shiftIsoDateString } from "@/lib/api/adminUsers";
import type {
  AIContentLength,
  AIContentTone,
  AIContentType,
  AdminAIGeneratedFields,
} from "@/lib/api/adminAI";
import type { Destination } from "@/lib/api/destinations";

export interface DemoUserRecord {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  firstLoginAt: string;
  lastLoginAt: string;
  lastActiveAt: string;
  totalSessions: number;
  totalConversations: number;
  totalChatMessages: number;
  savedDestinationCount: number;
  savedItineraryCount: number;
  latestDeviceType: "Desktop" | "Mobile" | "Tablet";
  personaTag: string;
}

export interface DemoLoginSessionRecord {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  loginAt: string;
  logoutAt: string | null;
  lastActiveAt: string;
  loginMethod: "Google OAuth" | "Email OTP" | "Passkey";
  deviceType: "Desktop" | "Mobile" | "Tablet";
  browser: "Chrome" | "Safari" | "Firefox" | "Edge";
  operatingSystem: "Windows 11" | "macOS" | "Android" | "iOS" | "Ubuntu Linux";
}

export interface DemoActivityEvent {
  id: string;
  title: string;
  detail: string;
  category: "destination" | "ai" | "system";
  timestampLabel: string;
}

export interface DemoImagePreset {
  label: string;
  path: string;
}

export const DEMO_IMAGE_PRESETS: DemoImagePreset[] = [
  { label: "Munnar Tea Gardens", path: "/munnar2.jpg" },
  { label: "Alleppey Backwaters", path: "/alappuzha.jpg" },
  { label: "Wayanad Rainforest", path: "/destinations/wayanad.jpg" },
  { label: "Kovalam Lighthouse Coast", path: "/destinations/kovalam.jpg" },
  { label: "Eravikulam Highlands", path: "/destinations/eravikulam.jpg" },
  { label: "Kumarakom Lakefront", path: "/destinations/kumarakom.jpg" },
  { label: "Bekal Historic Fort", path: "/destinations/bekal-fort.jpg" },
  { label: "Vagamon Pine Meadows", path: "/destinations/vagamon.jpg" },
  { label: "Athirappilly Waterfalls", path: "/athira.jpg" },
  { label: "Fort Kochi Heritage", path: "/fortKochi-kerala.jpg" },
];

export const KERALA_DISTRICTS: string[] = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
];

export const DEMO_TODAY_IST = "2026-12-04";
export const DEMO_ANCHOR_MS = Date.parse("2026-12-04T04:30:00.000Z");

function hoursAgoIso(hoursAgo: number): string {
  return new Date(DEMO_ANCHOR_MS - hoursAgo * 3_600_000).toISOString();
}

function daysAgoIso(daysAgo: number, hourUtc = 6, minuteUtc = 15): string {
  const dt = new Date(DEMO_ANCHOR_MS - daysAgo * 86_400_000);
  dt.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return dt.toISOString();
}

export function createInitialDemoDestinations(): Destination[] {
  return [
    {
      id: 101,
      name: "Munnar Tea Highlands",
      slug: "munnar-tea-highlands",
      district: "Idukki",
      category: "Hill Stations",
      latitude: 10.0889,
      longitude: 77.0595,
      image: "/munnar2.jpg",
      cardDescription:
        "Misty Western Ghats slopes blanketed in emerald tea estates, cool spice breezes, and rare shola valleys.",
      description:
        "Rising across the Kannan Devan hills of Idukki, Munnar blends emerald tea plantations, winding ridge roads, and high-altitude shola forests. Visitors explore mist-draped viewpoints at Top Station, tour heritage tea factories, and watch Nilgiri tahr graze along the grasslands of Eravikulam.",
      introduction:
        "A serene sanctuary at 1,600 metres offering crisp mountain air and panoramic estate trails.",
      highlights: [
        "Sunrise viewpoints above cascading valleys at Top Station",
        "Guided estate walks and orthodox tea tasting sessions",
        "Eravikulam National Park Nilgiri tahr habitat",
        "Calm turquoise reservoirs around Mattupetty and Kundala",
      ],
      experiences:
        "Start early at Top Station before valley clouds roll in, follow guided plantation trails near Devikulam, and pair your afternoon with a visit to the Tata Tea Museum and Echo Point.",
      bestTime: "September to March",
      duration: "2 to 3 Days",
      gettingThere:
        "Approx. 110 km from Cochin International Airport via Neriamangalam and Adimali.",
      stay: "Colonial tea bungalows, hillside eco-cottages, and boutique valley resorts.",
      itinerary: [
        "Day 1: Tea museum tour, Mattupetty Dam boating, and sunset at Pothamedu Viewpoint.",
        "Day 2: Morning trek at Eravikulam National Park followed by Top Station ridge drive.",
        "Day 3: Kundala Lake kayaking and spice garden stopover on the return descent.",
      ],
      tips: "Pack a light fleece for early mornings, book Eravikulam park entry slots ahead of weekends, and keep buffer time for misty ghat curves.",
      createdAt: daysAgoIso(45),
      updatedAt: hoursAgoIso(6),
    },
    {
      id: 102,
      name: "Alleppey Backwater Canals",
      slug: "alleppey-backwater-canals",
      district: "Alappuzha",
      category: "Backwaters",
      latitude: 9.4981,
      longitude: 76.3388,
      image: "/alappuzha.jpg",
      cardDescription:
        "Palm-fringed lagoons, traditional wooden kettuvallams, and peaceful below-sea-level paddy hamlets.",
      description:
        "Alleppey forms the heart of Kerala's interconnected backwater network, where Vembanad Lake meets narrow village canals lined with coconut groves and emerald paddy fields. Morning shikara rides reveal toddy tappers, waterside shrines, and spice-rich Kerala lunches served fresh on deck.",
      introduction:
        "Slow waterborne life drifting past emerald Kuttanad bunds and tranquil sunset lagoons.",
      highlights: [
        "Overnight traditional wooden houseboat cruises on Vembanad",
        "Dawn shikara canoe rides through narrow village canals",
        "Below-sea-level paddy fields of Kuttanad",
        "Fresh Karimeen pollichathu served aboard coastal boats",
      ],
      experiences:
        "Charter an eco-certified houseboat for an afternoon cruise, switch to a smaller shikara canoe at sunrise to enter quiet interior waterways, and stroll Alappuzha beach pier at dusk.",
      bestTime: "November to February",
      duration: "1 to 2 Days",
      gettingThere:
        "Well connected by NH-66 and Alappuzha Railway Station; 82 km south of Cochin Airport.",
      stay: "Waterfront heritage homestays, lagoon resorts, and moored houseboats.",
      itinerary: [
        "Day 1: Midday houseboat boarding, Punnamada canal cruise, and sunset deck dining.",
        "Day 2: Early morning shikara canoe ride through Kuttanad hamlets and Alleppey pier visit.",
      ],
      tips: "Choose smaller non-motorised canoes for dawn birdwatching, confirm eco-waste practices on boats, and carry reef-safe sun protection.",
      createdAt: daysAgoIso(40),
      updatedAt: hoursAgoIso(18),
    },
    {
      id: 103,
      name: "Wayanad Rainforest Reserve",
      slug: "wayanad-rainforest-reserve",
      district: "Wayanad",
      category: "Wildlife",
      latitude: 11.6854,
      longitude: 76.132,
      image: "/destinations/wayanad.jpg",
      cardDescription:
        "Ancient mountain caves, misty coffee estates, and Nilgiri Biosphere wildlife corridors.",
      description:
        "Set high in the northern Western Ghats, Wayanad weaves together prehistoric rock engravings at Edakkal Caves, dense bamboo corridors near Muthanga, and fragrant pepper and coffee estates overlooking Banasura Sagar Dam.",
      introduction:
        "Highland wilderness pairing biodiversity corridors with granite peaks and spice plantations.",
      highlights: [
        "Neolithic rock carvings inside Edakkal Caves",
        "Chembra Peak ridge trail above misty coffee slopes",
        "Muthanga forest safari along the Nilgiri Biosphere fringe",
        "Banasura Sagar earth dam islands and reservoir views",
      ],
      experiences:
        "Climb the granite steps to Edakkal Caves early in the morning, spend a half-day exploring Vythiri spice estates, and join a guided forest department jeep safari at dusk.",
      bestTime: "October to May",
      duration: "2 to 3 Days",
      gettingThere:
        "Approx. 85 km uphill from Kozhikode via the scenic Thamarassery Ghat hairpins.",
      stay: "Treehouse retreats, coffee plantation villas, and forest-edge eco lodges.",
      itinerary: [
        "Day 1: Morning trek to Edakkal Caves and afternoon Banasura Sagar boat tour.",
        "Day 2: Dawn jeep safari in Muthanga followed by Soochipara Waterfall walk.",
      ],
      tips: "Check forest safari ticket windows by 6:30 AM and avoid single-use plastics inside protected biosphere zones.",
      createdAt: daysAgoIso(38),
      updatedAt: daysAgoIso(1),
    },
    {
      id: 104,
      name: "Kovalam Lighthouse Coast",
      slug: "kovalam-lighthouse-coast",
      district: "Thiruvananthapuram",
      category: "Beaches",
      latitude: 8.4004,
      longitude: 76.9787,
      image: "/destinations/kovalam.jpg",
      cardDescription:
        "Twin crescent bays watched over by a red-and-white coastal lighthouse and cliffside promenades.",
      description:
        "Kovalam's sheltered crescent coves make it one of southern India's classic coastal escapes. Visitors climb the Vizhinjam lighthouse tower for sweeping Arabian Sea panoramas, enjoy morning catamaran views along Hawah Beach, and unwind with traditional Ayurvedic coastal wellness therapies.",
      introduction:
        "Sunlit bays framed by coconut headlands, historic maritime beacons, and calm evening breezes.",
      highlights: [
        "Spiral climb up Vizhinjam red-and-white coastal lighthouse",
        "Twin crescent promenades across Lighthouse and Hawah beaches",
        "Sunrise fishing boat launches from nearby Vizhinjam harbour",
        "Traditional Ayurvedic wellness retreats along Samudra ridge",
      ],
      experiences:
        "Walk the stone seawall promenade before sunset, visit the lighthouse observation deck on clear afternoons, and explore authentic Kerala seafood grills tucked along the cove.",
      bestTime: "November to March",
      duration: "1 to 2 Days",
      gettingThere:
        "Only 16 km south of Thiruvananthapuram International Airport and Central Railway Station.",
      stay: "Cliffside sea-view resorts, boutique coastal villas, and wellness retreats.",
      itinerary: [
        "Day 1: Lighthouse observation climb, rocky cove photography, and sunset seafood dinner.",
        "Day 2: Early morning coastal walk toward Samudra Beach and Ayurveda spa session.",
      ],
      tips: "Swim only within designated lifeguard zones and wear sturdy sandals when climbing the lighthouse stairs.",
      createdAt: daysAgoIso(34),
      updatedAt: daysAgoIso(2),
    },
    {
      id: 105,
      name: "Eravikulam Alpine Slopes",
      slug: "eravikulam-alpine-slopes",
      district: "Idukki",
      category: "Wildlife",
      latitude: 10.199,
      longitude: 77.0545,
      image: "/destinations/eravikulam.jpg",
      cardDescription:
        "Rolling shola-grassland plateaus conserving the endangered Nilgiri tahr near Anamudi peak.",
      description:
        "Located along the high crest of the Western Ghats north of Munnar, Eravikulam National Park safeguards lush montane grasslands and rare Neelakurinji blooms. Electric eco-shuttles carry visitors up Rajamalai ridge for crisp views toward Anamudi.",
      introduction:
        "High-elevation ecological haven shaped by cool monsoon clouds and unique endemic wildlife.",
      highlights: [
        "Close-range sightings of protected Nilgiri tahr herds",
        "Panoramic crest views facing 2,695 m Anamudi Peak",
        "Zero-emission park shuttle ascent along Rajamalai ridge",
        "Rare endemic orchids and twelve-year Neelakurinji meadows",
      ],
      experiences:
        "Take the first morning park shuttle when mist clears along the cliffs, read conservation exhibits at the interpretation centre, and photograph sweeping cloud-level valleys.",
      bestTime: "September to January",
      duration: "Half Day",
      gettingThere:
        "13 km north of Munnar town on the Marayoor road; park entry uses shuttle buses only.",
      stay: "Stay nearby in Munnar town or Chinnar valley homestays.",
      itinerary: [
        "Morning: Arrive at Rajamalai gate by 7:30 AM, shuttle ascent, wildlife walk, and return by noon.",
      ],
      tips: "Note seasonal closure during Feb-March calving period and carry light rainproof outerwear.",
      createdAt: daysAgoIso(29),
      updatedAt: daysAgoIso(3),
    },
    {
      id: 106,
      name: "Bekal Historic Coastal Fort",
      slug: "bekal-historic-coastal-fort",
      district: "Kasaragod",
      category: "Heritage",
      latitude: 12.3924,
      longitude: 75.0333,
      image: "/destinations/bekal-fort.jpg",
      cardDescription:
        "Seventeenth-century laterite sea bastion overlooking golden northern sands and pounding surf.",
      description:
        "Curving out into the Arabian Sea across Kasaragod's coastline, Bekal Fort stands as Kerala's largest preserved laterite fortification. Sea-facing observation towers, sweeping coastal walkways, and calm nearby lagoons of Valiyaparamba make northern Kerala unforgettable.",
      introduction:
        "Monumental coastal heritage framed by weathered laterite ramparts and golden northern beaches.",
      highlights: [
        "Expansive 40-acre laterite seawall fort and observation tower",
        "Unobstructed Arabian Sea sunset views from bastion corners",
        "Palms and quiet sands along Bekal Fort Beach Park",
        "Calm houseboat day trips along Valiyaparamba backwaters",
      ],
      experiences:
        "Walk the circular parapet walls in late afternoon light, photograph waves breaking against the seaward bastion, and pair the visit with a morning boat ride in Valiyaparamba.",
      bestTime: "October to March",
      duration: "1 to 2 Days",
      gettingThere:
        "65 km south of Mangaluru Airport; Bekal Fort Station sits close to the entrance.",
      stay: "Luxury northern coastal resorts and peaceful Kasaragod homestays.",
      itinerary: [
        "Day 1: Late-afternoon heritage walk around Bekal Fort ramparts and sunset at Bekal Beach.",
        "Day 2: Morning backwater boat cruise at Valiyaparamba lagoons.",
      ],
      tips: "Arrive around 4:00 PM to avoid midday heat along open stone ramparts and enjoy golden hour over the sea.",
      createdAt: daysAgoIso(25),
      updatedAt: daysAgoIso(4),
    },
    {
      id: 107,
      name: "Vagamon Pine Meadows",
      slug: "vagamon-pine-meadows",
      district: "Idukki",
      category: "Hill Stations",
      latitude: 9.6862,
      longitude: 76.9052,
      image: "/destinations/vagamon.jpg",
      cardDescription:
        "Wind-swept velvet hilltops, towering pine valleys, and calm orchid sanctuaries.",
      description:
        "Tucked between Idukki and Kottayam, Vagamon offers cool mountain breezes without crowded town traffic. Smooth grass-covered knolls lead into quiet pine groves planted decades ago, alongside scenic Kurisumala trails and tandem paragliding winds.",
      introduction:
        "Unfussy highland meadows and scented pine avenues perfect for slow weekend escapes.",
      highlights: [
        "Shaded woodland trails inside the Vagamon Pine Forest",
        "Rolling emerald meadows and serene mountain mist",
        "Seasonal paragliding takeoffs overlooking coastal plains",
        "Kurisumala hilltop views and serene monastery surroundings",
      ],
      experiences:
        "Wander beneath soaring pines after mist settles in, hike gently across Vagamon Meadows, and watch mountain ridges turn amber before dusk.",
      bestTime: "September to May",
      duration: "1 to 2 Days",
      gettingThere:
        "Approx. 95 km from Cochin via Pala and Erattupetta hillside roads.",
      stay: "Hilltop glass cabins, cardamom farmstays, and pine-ridge cottages.",
      itinerary: [
        "Day 1: Pine forest walk, Vagamon Meadows sunset, and campfire dinner.",
        "Day 2: Sunrise hike up Kurisumala hill and orchid garden tour.",
      ],
      tips: "Carry warm layers year-round for evening wind chills and check weather conditions before booking paragliding.",
      createdAt: daysAgoIso(21),
      updatedAt: daysAgoIso(5),
    },
    {
      id: 108,
      name: "Fort Kochi Maritime Quarter",
      slug: "fort-kochi-maritime-quarter",
      district: "Ernakulam",
      category: "Heritage",
      latitude: 9.9658,
      longitude: 76.2421,
      image: "/fortKochi-kerala.jpg",
      cardDescription:
        "Cantilevered Chinese fishing nets, rain-tree lanes, spice warehouses, and contemporary art cafes.",
      description:
        "Fort Kochi blends centuries of coastal maritime exchange into an easily walkable peninsula of historic bungalows, colonial churches, vibrant street murals, and spice-trading lanes stretching into neighbouring Mattancherry.",
      introduction:
        "Living port heritage where cantilevered fishing nets meet courtyard galleries and spice aromas.",
      highlights: [
        "Iconic sunset silhouettes of cantilevered Chinese fishing nets",
        "Quiet rain-tree streets lined with contemporary art cafes",
        "Historic Mattancherry Dutch Palace murals and Jew Town spice lanes",
        "Traditional evening Kathakali performance and makeup showcase",
      ],
      experiences:
        "Cycle through Princess Street before noon, browse spice stalls near Mattancherry, watch fishermen raise shore nets at golden hour, and attend an evening Kathakali recital.",
      bestTime: "October to March",
      duration: "1 to 2 Days",
      gettingThere:
        "42 km from Cochin International Airport or short Ro-Ro ferry from Ernakulam waterfront.",
      stay: "Restored heritage mansions, courtyard boutique hotels, and art homestays.",
      itinerary: [
        "Day 1: Princess Street walk, St. Francis Church, beachside fishing nets, and Kathakali evening.",
        "Day 2: Morning heritage tour of Mattancherry Palace and Jew Town spice markets.",
      ],
      tips: "Explore on foot or rented bicycle; wear breathable cottons for humid harbour afternoons.",
      createdAt: daysAgoIso(18),
      updatedAt: daysAgoIso(6),
    },
    {
      id: 109,
      name: "Athirappilly Cascade Valley",
      slug: "athirappilly-cascade-valley",
      district: "Thrissur",
      category: "Waterfalls",
      latitude: 10.2851,
      longitude: 76.5698,
      image: "/athira.jpg",
      cardDescription:
        "Thundering 80-foot Chalakudy River falls bordered by hornbill habitats and evergreen rainforests.",
      description:
        "Plunging over broad basalt cliffs along the Chalakudy River, Athirappilly forms Kerala's grandest waterfall cascade. Nearby Vazhachal rapids and dense Sholayar riparian forests shelter Great Indian Hornbills and rare endemic river flora.",
      introduction:
        "Roaring forest cascades wrapped in evergreen canopy and rich hornbill biodiversity.",
      highlights: [
        "Panoramic top cliff and misty base pool views at Athirappilly",
        "Riparian rainforest trails stretching toward Vazhachal Falls",
        "Rare Great Indian Hornbill sightings in riverside tall trees",
        "Scenic Sholayar forest drive connecting toward Valparai",
      ],
      experiences:
        "Walk the paved forest path down to the lower plunge viewing deck, continue 5 km upriver to Vazhachal rapids, and watch the forest canopy quietly at dawn for hornbill calls.",
      bestTime: "June to January",
      duration: "1 Day",
      gettingThere:
        "32 km east of Chalakudy railway station and roughly 42 km from Cochin Airport.",
      stay: "Rainforest riverfront eco-lodges and Chalakudy boutique retreats.",
      itinerary: [
        "Full Day: Arrive by 8:30 AM for upper & lower viewpoints, picnic lunch, and Vazhachal rapids visit.",
      ],
      tips: "Wear non-slip footwear on damp stone steps during monsoon months and follow forest barrier safety lines.",
      createdAt: daysAgoIso(14),
      updatedAt: daysAgoIso(7),
    },
    {
      id: 110,
      name: "Kumarakom Bird & Lagoon Retreat",
      slug: "kumarakom-bird-lagoon-retreat",
      district: "Kottayam",
      category: "Backwaters",
      latitude: 9.6175,
      longitude: 76.4301,
      image: "/destinations/kumarakom.jpg",
      cardDescription:
        "Tranquil Vembanad lakeshore sanctuary famous for migratory herons, mangroves, and lakeside villas.",
      description:
        "Spread along Vembanad's eastern shore in Kottayam district, Kumarakom offers quiet mangrove trails inside its lakeside bird sanctuary, relaxed sunset catamaran sails, and village craft encounters away from busier boat jetties.",
      introduction:
        "Peaceful lakeshore sanctuary combining migratory bird groves with restorative backwater calm.",
      highlights: [
        "14-acre Kumarakom Bird Sanctuary along Kavanar River mangroves",
        "Expansive golden sunsets across open Vembanad Lake waters",
        "Village coir-weaving and toddy-grove cultural trails",
        "Restorative lakeside Ayurveda and slow culinary stays",
      ],
      experiences:
        "Walk inside the bird sanctuary right when gates open at 6:30 AM, rent a country rowboat across calm reed fringes, and dine by lantern light beside Vembanad.",
      bestTime: "November to February",
      duration: "2 Days",
      gettingThere:
        "16 km west of Kottayam railway station; 75 km from Cochin Airport via Vaikom.",
      stay: "Heritage canal-side villas, wellness lakeside resorts, and family homestays.",
      itinerary: [
        "Day 1: Afternoon sanctuary mangrove walk and sunset Vembanad catamaran sail.",
        "Day 2: Dawn birding cruise followed by village craft walk.",
      ],
      tips: "Carry binoculars during winter migratory season (Nov–Feb) for Siberian storks, darters, and kingfishers.",
      createdAt: daysAgoIso(11),
      updatedAt: daysAgoIso(9),
    },
  ];
}

export function createInitialDemoUsers(): DemoUserRecord[] {
  return [
    {
      id: 501,
      name: "Aarav Nair",
      email: "aarav.nair@demo.kerala-explorer.example",
      createdAt: daysAgoIso(58, 9, 10),
      firstLoginAt: daysAgoIso(58, 9, 14),
      lastLoginAt: hoursAgoIso(2),
      lastActiveAt: hoursAgoIso(0.1),
      totalSessions: 14,
      totalConversations: 6,
      totalChatMessages: 38,
      savedDestinationCount: 7,
      savedItineraryCount: 3,
      latestDeviceType: "Desktop",
      personaTag: "Heritage & Hill Station Planner",
    },
    {
      id: 502,
      name: "Meera Krishnan",
      email: "meera.krishnan@demo.kerala-explorer.example",
      createdAt: daysAgoIso(51, 11, 40),
      firstLoginAt: daysAgoIso(51, 11, 45),
      lastLoginAt: hoursAgoIso(7),
      lastActiveAt: hoursAgoIso(0.15),
      totalSessions: 11,
      totalConversations: 5,
      totalChatMessages: 29,
      savedDestinationCount: 5,
      savedItineraryCount: 2,
      latestDeviceType: "Mobile",
      personaTag: "Backwater Slow Traveller",
    },
    {
      id: 503,
      name: "Rohan Varghese",
      email: "rohan.varghese@demo.kerala-explorer.example",
      createdAt: daysAgoIso(44, 15, 20),
      firstLoginAt: daysAgoIso(44, 15, 22),
      lastLoginAt: daysAgoIso(1, 14, 10),
      lastActiveAt: daysAgoIso(1, 14, 48),
      totalSessions: 9,
      totalConversations: 4,
      totalChatMessages: 21,
      savedDestinationCount: 4,
      savedItineraryCount: 2,
      latestDeviceType: "Desktop",
      personaTag: "Wildlife Photographer",
    },
    {
      id: 504,
      name: "Ananya Menon",
      email: "ananya.menon@demo.kerala-explorer.example",
      createdAt: daysAgoIso(36, 7, 5),
      firstLoginAt: daysAgoIso(36, 7, 10),
      lastLoginAt: hoursAgoIso(5),
      lastActiveAt: hoursAgoIso(0.2),
      totalSessions: 12,
      totalConversations: 7,
      totalChatMessages: 44,
      savedDestinationCount: 8,
      savedItineraryCount: 4,
      latestDeviceType: "Tablet",
      personaTag: "Cultural Trail Curator",
    },
    {
      id: 505,
      name: "Vikram Pillai",
      email: "vikram.pillai@demo.kerala-explorer.example",
      createdAt: daysAgoIso(29, 16, 30),
      firstLoginAt: daysAgoIso(29, 16, 35),
      lastLoginAt: daysAgoIso(2, 10, 5),
      lastActiveAt: daysAgoIso(2, 10, 40),
      totalSessions: 6,
      totalConversations: 3,
      totalChatMessages: 16,
      savedDestinationCount: 3,
      savedItineraryCount: 1,
      latestDeviceType: "Mobile",
      personaTag: "Weekend Monsoon Explorer",
    },
    {
      id: 506,
      name: "Divya Rajendran",
      email: "divya.rajendran@demo.kerala-explorer.example",
      createdAt: daysAgoIso(23, 8, 50),
      firstLoginAt: daysAgoIso(23, 8, 55),
      lastLoginAt: daysAgoIso(1, 9, 25),
      lastActiveAt: daysAgoIso(1, 9, 55),
      totalSessions: 8,
      totalConversations: 4,
      totalChatMessages: 24,
      savedDestinationCount: 6,
      savedItineraryCount: 2,
      latestDeviceType: "Desktop",
      personaTag: "Coastal Culinary Enthusiast",
    },
    {
      id: 507,
      name: "Karthik Subramanian",
      email: "karthik.subramanian@demo.kerala-explorer.example",
      createdAt: daysAgoIso(17, 13, 15),
      firstLoginAt: daysAgoIso(17, 13, 20),
      lastLoginAt: daysAgoIso(3, 17, 45),
      lastActiveAt: daysAgoIso(3, 18, 12),
      totalSessions: 5,
      totalConversations: 2,
      totalChatMessages: 11,
      savedDestinationCount: 3,
      savedItineraryCount: 1,
      latestDeviceType: "Mobile",
      personaTag: "Waterfall Roadtripper",
    },
    {
      id: 508,
      name: "Neha Nambiar",
      email: "neha.nambiar@demo.kerala-explorer.example",
      createdAt: daysAgoIso(11, 10, 0),
      firstLoginAt: daysAgoIso(11, 10, 4),
      lastLoginAt: hoursAgoIso(14),
      lastActiveAt: hoursAgoIso(13.2),
      totalSessions: 7,
      totalConversations: 4,
      totalChatMessages: 26,
      savedDestinationCount: 5,
      savedItineraryCount: 2,
      latestDeviceType: "Desktop",
      personaTag: "Northern Forts & Beaches",
    },
    {
      id: 509,
      name: "Siddharth Kurian",
      email: "siddharth.kurian@demo.kerala-explorer.example",
      createdAt: daysAgoIso(6, 12, 10),
      firstLoginAt: daysAgoIso(6, 12, 12),
      lastLoginAt: daysAgoIso(1, 16, 5),
      lastActiveAt: daysAgoIso(1, 16, 40),
      totalSessions: 4,
      totalConversations: 3,
      totalChatMessages: 17,
      savedDestinationCount: 4,
      savedItineraryCount: 1,
      latestDeviceType: "Mobile",
      personaTag: "Family Eco-Tour Planner",
    },
    {
      id: 510,
      name: "Lakshmi Warrier",
      email: "lakshmi.warrier@demo.kerala-explorer.example",
      createdAt: daysAgoIso(3, 6, 45),
      firstLoginAt: daysAgoIso(3, 6, 50),
      lastLoginAt: hoursAgoIso(3),
      lastActiveAt: hoursAgoIso(0.18),
      totalSessions: 4,
      totalConversations: 2,
      totalChatMessages: 14,
      savedDestinationCount: 3,
      savedItineraryCount: 2,
      latestDeviceType: "Desktop",
      personaTag: "Ayurveda & Backwater Guest",
    },
    {
      id: 511,
      name: "Arjun Panicker",
      email: "arjun.panicker@demo.kerala-explorer.example",
      createdAt: daysAgoIso(1, 11, 0),
      firstLoginAt: daysAgoIso(1, 11, 5),
      lastLoginAt: hoursAgoIso(9),
      lastActiveAt: hoursAgoIso(8.4),
      totalSessions: 2,
      totalConversations: 1,
      totalChatMessages: 8,
      savedDestinationCount: 2,
      savedItineraryCount: 1,
      latestDeviceType: "Mobile",
      personaTag: "First-Time Visitor",
    },
    {
      id: 512,
      name: "Priya Thomas",
      email: "priya.thomas@demo.kerala-explorer.example",
      createdAt: daysAgoIso(0, 5, 20),
      firstLoginAt: daysAgoIso(0, 5, 22),
      lastLoginAt: hoursAgoIso(1.2),
      lastActiveAt: hoursAgoIso(0.08),
      totalSessions: 2,
      totalConversations: 2,
      totalChatMessages: 12,
      savedDestinationCount: 4,
      savedItineraryCount: 1,
      latestDeviceType: "Tablet",
      personaTag: "Kera Buddy Voice Explorer",
    },
  ];
}

export function createInitialDemoLoginSessions(
  users: DemoUserRecord[]
): DemoLoginSessionRecord[] {
  const configs: Array<{
    userIdx: number;
    daysAgo: number;
    hour: number;
    hasLogout: boolean;
    method: DemoLoginSessionRecord["loginMethod"];
    device: DemoLoginSessionRecord["deviceType"];
    browser: DemoLoginSessionRecord["browser"];
    os: DemoLoginSessionRecord["operatingSystem"];
  }> = [
    { userIdx: 11, daysAgo: 0, hour: 9, hasLogout: false, method: "Google OAuth", device: "Tablet", browser: "Safari", os: "iOS" },
    { userIdx: 0, daysAgo: 0, hour: 8, hasLogout: false, method: "Google OAuth", device: "Desktop", browser: "Chrome", os: "Windows 11" },
    { userIdx: 9, daysAgo: 0, hour: 7, hasLogout: false, method: "Email OTP", device: "Desktop", browser: "Edge", os: "Windows 11" },
    { userIdx: 3, daysAgo: 0, hour: 5, hasLogout: false, method: "Passkey", device: "Tablet", browser: "Safari", os: "iOS" },
    { userIdx: 1, daysAgo: 0, hour: 4, hasLogout: true, method: "Google OAuth", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 10, daysAgo: 0, hour: 3, hasLogout: true, method: "Email OTP", device: "Mobile", browser: "Safari", os: "iOS" },
    { userIdx: 7, daysAgo: 1, hour: 15, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Firefox", os: "Ubuntu Linux" },
    { userIdx: 8, daysAgo: 1, hour: 14, hasLogout: false, method: "Email OTP", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 2, daysAgo: 1, hour: 12, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Chrome", os: "macOS" },
    { userIdx: 5, daysAgo: 1, hour: 9, hasLogout: true, method: "Passkey", device: "Desktop", browser: "Safari", os: "macOS" },
    { userIdx: 4, daysAgo: 2, hour: 10, hasLogout: true, method: "Google OAuth", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 0, daysAgo: 2, hour: 8, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Chrome", os: "Windows 11" },
    { userIdx: 6, daysAgo: 3, hour: 17, hasLogout: false, method: "Email OTP", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 9, daysAgo: 3, hour: 6, hasLogout: true, method: "Email OTP", device: "Desktop", browser: "Edge", os: "Windows 11" },
    { userIdx: 1, daysAgo: 4, hour: 13, hasLogout: true, method: "Google OAuth", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 3, daysAgo: 5, hour: 11, hasLogout: true, method: "Passkey", device: "Tablet", browser: "Safari", os: "iOS" },
    { userIdx: 8, daysAgo: 6, hour: 12, hasLogout: true, method: "Email OTP", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 5, daysAgo: 7, hour: 10, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Safari", os: "macOS" },
    { userIdx: 7, daysAgo: 9, hour: 16, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Firefox", os: "Ubuntu Linux" },
    { userIdx: 0, daysAgo: 10, hour: 9, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Chrome", os: "Windows 11" },
    { userIdx: 2, daysAgo: 12, hour: 15, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Chrome", os: "macOS" },
    { userIdx: 4, daysAgo: 14, hour: 11, hasLogout: true, method: "Email OTP", device: "Mobile", browser: "Safari", os: "iOS" },
    { userIdx: 6, daysAgo: 17, hour: 13, hasLogout: true, method: "Email OTP", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 1, daysAgo: 19, hour: 10, hasLogout: true, method: "Google OAuth", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 5, daysAgo: 23, hour: 8, hasLogout: true, method: "Passkey", device: "Desktop", browser: "Safari", os: "macOS" },
    { userIdx: 3, daysAgo: 26, hour: 14, hasLogout: true, method: "Passkey", device: "Tablet", browser: "Safari", os: "iOS" },
    { userIdx: 4, daysAgo: 29, hour: 16, hasLogout: true, method: "Google OAuth", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 0, daysAgo: 33, hour: 9, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Edge", os: "Windows 11" },
    { userIdx: 3, daysAgo: 36, hour: 7, hasLogout: true, method: "Passkey", device: "Tablet", browser: "Safari", os: "iOS" },
    { userIdx: 2, daysAgo: 44, hour: 15, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Chrome", os: "macOS" },
    { userIdx: 1, daysAgo: 51, hour: 11, hasLogout: true, method: "Google OAuth", device: "Mobile", browser: "Chrome", os: "Android" },
    { userIdx: 0, daysAgo: 58, hour: 9, hasLogout: true, method: "Google OAuth", device: "Desktop", browser: "Chrome", os: "Windows 11" },
  ];

  return configs.map((cfg, idx) => {
    const user = users[cfg.userIdx];
    const loginAt =
      cfg.daysAgo === 0
        ? hoursAgoIso(Math.max(1, 10 - cfg.hour))
        : daysAgoIso(cfg.daysAgo, cfg.hour, (idx * 7) % 55);
    const loginMs = Date.parse(loginAt);
    const lastActiveAt = new Date(loginMs + 28 * 60_000).toISOString();
    const logoutAt = cfg.hasLogout
      ? new Date(loginMs + 42 * 60_000).toISOString()
      : null;

    return {
      id: 9001 + idx,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      loginAt,
      logoutAt,
      lastActiveAt,
      loginMethod: cfg.method,
      deviceType: cfg.device,
      browser: cfg.browser,
      operatingSystem: cfg.os,
    };
  });
}

export function createInitialDemoActivities(): DemoActivityEvent[] {
  return [
    {
      id: "act-1",
      title: "Sample catalogue synchronised",
      detail: "Loaded 10 curated Kerala destinations into ephemeral demo memory.",
      category: "system",
      timestampLabel: "Session Start",
    },
    {
      id: "act-2",
      title: "Simulated content studio ready",
      detail: "Predefined Kerala editorial templates loaded locally without Gemini.",
      category: "ai",
      timestampLabel: "Session Start",
    },
    {
      id: "act-3",
      title: "Fictional telemetry snapshot active",
      detail: "12 sample explorer profiles and 32 simulated sessions ready for inspection.",
      category: "system",
      timestampLabel: "Session Start",
    },
  ];
}

function toIstDateKey(isoString: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(isoString));
}

function computeDistributions(
  items: string[],
  knownOrder: string[]
): DistributionItem[] {
  const counts = new Map<string, number>();
  for (const raw of items) {
    const label = raw.trim() || "Unknown";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const total = items.length;
  if (total === 0) return [];

  const orderIndex = (label: string) => {
    const idx = knownOrder.indexOf(label);
    return idx === -1 ? 999 : idx;
  };

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || orderIndex(a[0]) - orderIndex(b[0]))
    .map(([label, count]) => ({
      label,
      count,
      percentage: Math.round((count / total) * 1000) / 10,
    }));
}

export interface DemoAnalyticsSnapshot {
  startDate: string;
  endDate: string;
  dailyRegistrationTrends: TrendPoint[];
  monthlyRegistrationTrends: TrendPoint[];
  dailyLoginTrends: TrendPoint[];
  dailyEngagementTrends: TrendPoint[];
  deviceDistribution: DistributionItem[];
  browserDistribution: DistributionItem[];
  operatingSystemDistribution: DistributionItem[];
  loginMethodDistribution: DistributionItem[];
  summary: {
    totalUsers: number;
    usersInRangeRegistrations: number;
    totalSessions: number;
    sessionsInRange: number;
    recentlyActiveUsers: number;
    totalConversations: number;
    totalChatMessages: number;
    avgSessionsPerUser: number;
    avgMessagesPerConversation: number;
  };
}

export function buildDemoAnalytics(
  users: DemoUserRecord[],
  sessions: DemoLoginSessionRecord[],
  startDate: string,
  endDate: string
): DemoAnalyticsSnapshot {
  const dateDays: string[] = [];
  let cursor = startDate;
  let guard = 0;
  while (cursor <= endDate && guard < 120) {
    dateDays.push(cursor);
    cursor = shiftIsoDateString(cursor, 1);
    guard += 1;
  }

  const regByDay = new Map<string, number>();
  const regByMonth = new Map<string, number>();
  const loginsByDay = new Map<string, number>();
  const activeUsersByDay = new Map<string, Set<number>>();

  for (const day of dateDays) {
    regByDay.set(day, 0);
    loginsByDay.set(day, 0);
    activeUsersByDay.set(day, new Set<number>());
    const month = day.slice(0, 7);
    if (!regByMonth.has(month)) regByMonth.set(month, 0);
  }

  let usersInRangeRegistrations = 0;
  for (const u of users) {
    const createdDay = toIstDateKey(u.createdAt);
    if (createdDay >= startDate && createdDay <= endDate) {
      usersInRangeRegistrations += 1;
      regByDay.set(createdDay, (regByDay.get(createdDay) ?? 0) + 1);
    }
    const createdMonth = createdDay.slice(0, 7);
    if (regByMonth.has(createdMonth)) {
      regByMonth.set(createdMonth, (regByMonth.get(createdMonth) ?? 0) + 1);
    }
    const activeDay = toIstDateKey(u.lastActiveAt);
    if (activeUsersByDay.has(activeDay)) {
      activeUsersByDay.get(activeDay)?.add(u.id);
    }
  }

  const sessionsInRange = sessions.filter((s) => {
    const day = toIstDateKey(s.loginAt);
    return day >= startDate && day <= endDate;
  });

  for (const s of sessionsInRange) {
    const loginDay = toIstDateKey(s.loginAt);
    loginsByDay.set(loginDay, (loginsByDay.get(loginDay) ?? 0) + 1);
    activeUsersByDay.get(loginDay)?.add(s.userId);
  }

  const totalSessions = users.reduce((acc, u) => acc + u.totalSessions, 0);
  const totalConversations = users.reduce(
    (acc, u) => acc + u.totalConversations,
    0
  );
  const totalChatMessages = users.reduce(
    (acc, u) => acc + u.totalChatMessages,
    0
  );

  const recentlyActiveUsers = users.filter(
    (u) => DEMO_ANCHOR_MS - Date.parse(u.lastActiveAt) <= 15 * 60_000
  ).length;

  return {
    startDate,
    endDate,
    dailyRegistrationTrends: dateDays.map((period) => ({
      period,
      count: regByDay.get(period) ?? 0,
    })),
    monthlyRegistrationTrends: Array.from(regByMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([period, count]) => ({ period, count })),
    dailyLoginTrends: dateDays.map((period) => ({
      period,
      count: loginsByDay.get(period) ?? 0,
    })),
    dailyEngagementTrends: dateDays.map((period) => ({
      period,
      count: activeUsersByDay.get(period)?.size ?? 0,
    })),
    deviceDistribution: computeDistributions(
      sessionsInRange.map((s) => s.deviceType),
      ["Desktop", "Mobile", "Tablet"]
    ),
    browserDistribution: computeDistributions(
      sessionsInRange.map((s) => s.browser),
      ["Chrome", "Safari", "Firefox", "Edge"]
    ),
    operatingSystemDistribution: computeDistributions(
      sessionsInRange.map((s) => s.operatingSystem),
      ["Windows 11", "macOS", "Android", "iOS", "Ubuntu Linux"]
    ),
    loginMethodDistribution: computeDistributions(
      sessionsInRange.map((s) => s.loginMethod),
      ["Google OAuth", "Email OTP", "Passkey"]
    ),
    summary: {
      totalUsers: users.length,
      usersInRangeRegistrations,
      totalSessions,
      sessionsInRange: sessionsInRange.length,
      recentlyActiveUsers,
      totalConversations,
      totalChatMessages,
      avgSessionsPerUser:
        users.length > 0 ? Math.round((totalSessions / users.length) * 10) / 10 : 0,
      avgMessagesPerConversation:
        totalConversations > 0
          ? Math.round((totalChatMessages / totalConversations) * 10) / 10
          : 0,
    },
  };
}

export function getDemoTodayIst(): string {
  return DEMO_TODAY_IST;
}

export function generateSimulatedAIContent(params: {
  destination: Destination;
  contentType: AIContentType;
  tone: AIContentTone;
  length: AIContentLength;
  factualNotes?: string;
}): {
  generatedContent: AdminAIGeneratedFields;
  sourceFieldsUsed: string[];
  modelLabel: string;
} {
  const { destination, contentType, tone, length, factualNotes } = params;
  const name = destination.name;
  const district = destination.district?.trim() || "Kerala";
  const category = destination.category?.trim() || "Scenic Escape";
  const bestTime = destination.bestTime?.trim() || "October to March";
  const duration = destination.duration?.trim() || "1 to 2 Days";
  const notesLine = factualNotes?.trim();

  const toneLead: Record<AIContentTone, string> = {
    informative: `${name} is a signature ${category.toLowerCase()} destination located in ${district} district, recognised for balanced ecological beauty and accessible visitor experiences.`,
    professional: `Situated in ${district}, ${name} anchors Kerala Explorer's ${category.toLowerCase()} collection with dependable seasonal access and curated visitor infrastructure.`,
    friendly: `If you're planning a trip through ${district}, ${name} is an inviting ${category.toLowerCase()} stopover filled with scenic overlooks and relaxed local warmth.`,
    travel_editorial: `Across the sunlit contours of ${district}, ${name} unfolds slowly—a timeless ${category.toLowerCase()} retreat shaped by monsoon rhythm and enduring heritage.`,
  };

  const detailMid: Record<AIContentLength, string> = {
    short: `Recommended stays run ${duration.toLowerCase()}, with peak conditions between ${bestTime}.`,
    medium: `Travellers typically dedicate ${duration.toLowerCase()} here, enjoying clear views and pleasant regional weather during ${bestTime}. Guided walks and local hospitality give every itinerary natural pacing without rushing.`,
    detailed: `Travellers typically dedicate ${duration.toLowerCase()} here, enjoying rewarding light and pleasant regional conditions across ${bestTime}. Morning explorations showcase quieter vistas and rich regional character, while afternoons pair effortlessly with authentic ${district} cuisine, community craft encounters, and calm scenic viewpoints.`,
  };

  const notesSuffix = notesLine
    ? ` Editorial spotlight: ${notesLine.replace(/\.+$/, "")}.`
    : "";

  const wantDesc =
    contentType === "description" ||
    contentType === "improve_existing" ||
    contentType === "all";
  const wantHighlights =
    contentType === "highlights" ||
    contentType === "improve_existing" ||
    contentType === "all";
  const wantExperiences =
    contentType === "things_to_do" ||
    contentType === "improve_existing" ||
    contentType === "all";
  const wantTips =
    contentType === "tips" ||
    contentType === "improve_existing" ||
    contentType === "all";

  const generatedDescription = wantDesc
    ? `${toneLead[tone]} ${detailMid[length]}${notesSuffix}`
    : null;

  const baseHighlights = [
    `Panoramic ${category.toLowerCase()} vistas in the heart of ${district}`,
    `Best experienced across ${duration.toLowerCase()} during ${bestTime}`,
    `Authentic regional heritage and community-led local hospitality`,
    notesLine
      ? `Featured note: ${notesLine}`
      : `Accessible gateway connections from major Kerala transit corridors`,
  ];
  const generatedHighlights = wantHighlights
    ? length === "short"
      ? baseHighlights.slice(0, 3)
      : baseHighlights
    : null;

  const generatedExperiences = wantExperiences
    ? `${
        tone === "travel_editorial"
          ? `Set out shortly after dawn at ${name} when soft coastal or ridge light transforms ${district}'s landscape.`
          : `Begin early at ${name} to capture quiet scenic viewpoints across ${district}.`
      } Pair unhurried sightseeing with regional flavours and an unhurried evening promenade${
        length === "detailed"
          ? `, reserving time for guided interpretive routes that highlight conservation and local heritage traditions`
          : ""
      }.${notesSuffix}`
    : null;

  const generatedTips = wantTips
    ? `Plan visits to ${name} between ${bestTime} for comfortable weather. Arrive early at primary viewpoints, carry reusable water bottles and light seasonal layers, and respect local ecological guidelines across ${district}.${
        length === "detailed"
          ? " Pre-book peak weekend stays and confirm local transit schedules a day ahead."
          : ""
      }`
    : null;

  const sourceFieldsUsed = ["name", "district", "category", "bestTime", "duration"];
  if (notesLine) sourceFieldsUsed.push("editorialNotes");

  return {
    generatedContent: {
      description: generatedDescription,
      highlights: generatedHighlights,
      experiences: generatedExperiences,
      tips: generatedTips,
    },
    sourceFieldsUsed,
    modelLabel: "Simulated Demo Generator (Client-Side · Zero Gemini Calls)",
  };
}
