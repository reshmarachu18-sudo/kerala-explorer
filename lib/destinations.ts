
export type Destination = {
  slug: string;
  name: string;
  category: string;
  image: string;
  description: string;
  introduction: string;
  highlights: string[];
  experiences: string;
  bestTime: string;
  duration: string;
  gettingThere: string;
  stay: string;
  itinerary: string[];
  tips: string;
};

export const destinations: Destination[] = [
  // HILL STATIONS
  {
    slug: "munnar",
    name: "Munnar",
    category: "Hill Stations",
    image: "/munnar2.jpg",
    description:
      "Discover misty mountains, rolling tea plantations and scenic valleys.",
    introduction:
      "Munnar is one of Kerala's most beautiful hill stations, situated in the Western Ghats of Idukki district. Known for its extensive tea plantations, cool climate and mountain scenery, the destination attracts nature lovers, families and travellers looking for a peaceful escape. Its winding roads lead through green hills, plantations and picturesque viewpoints.",
    highlights: [
      "Eravikulam National Park",
      "Mattupetty Dam",
      "Echo Point",
      "Tea Museum",
      "Attukad Waterfalls",
      "Top Station",
    ],
    experiences:
      "Explore tea estates, enjoy scenic drives through the hills, visit viewpoints and discover the region's plantation heritage. Wildlife enthusiasts can explore permitted areas of Eravikulam National Park, while photography lovers will find beautiful landscapes throughout the region.",
    bestTime: "October to April",
    duration: "2–3 days",
    gettingThere:
      "Cochin International Airport is the nearest major airport. Aluva and Ernakulam are useful railway connections. Travellers can continue to Munnar by road through scenic mountain routes.",
    stay:
      "Munnar Town offers convenient access to restaurants and local transport. Pallivasal, Chithirapuram and surrounding plantation areas provide quieter accommodation with scenic views.",
    itinerary: [
      "Day 1: Arrive in Munnar, explore tea plantations and visit the Tea Museum.",
      "Day 2: Visit Mattupetty Dam, Echo Point and nearby viewpoints.",
      "Day 3: Explore Eravikulam National Park, subject to access, before departure.",
    ],
    tips:
      "Carry a light jacket, particularly during cooler months. Start sightseeing early, allow extra travel time on mountain roads and check park opening conditions before visiting.",
  },
  {
    slug: "wayanad",
    name: "Wayanad",
    category: "Hill Stations",
    image: "/destinations/wayanad.jpg",
    description:
      "Explore green valleys, ancient caves and breathtaking mountain scenery.",
    introduction:
      "Wayanad is a scenic district in northern Kerala, known for its forest landscapes, mist-covered hills, plantations and historic attractions. The region offers a refreshing combination of nature, adventure and cultural experiences. Its winding roads connect small towns, mountain viewpoints and beautiful countryside.",
    highlights: [
      "Edakkal Caves",
      "Pookode Lake",
      "Banasura Sagar Dam",
      "Lakkidi View Point",
      "Soochipara Falls",
    ],
    experiences:
      "Discover ancient rock engravings at Edakkal Caves, enjoy the scenery around Pookode Lake and explore plantation landscapes. Wayanad also offers trekking opportunities, nature trails and beautiful viewpoints, depending on local access conditions.",
    bestTime: "October to May",
    duration: "2–3 days",
    gettingThere:
      "Kozhikode is a major railway and airport gateway. Wayanad is accessible by road from Kozhikode, Mysuru and nearby towns.",
    stay:
      "Kalpetta and Sulthan Bathery offer convenient accommodation, while plantation stays and hillside resorts provide quieter surroundings.",
    itinerary: [
      "Day 1: Explore Pookode Lake and Lakkidi View Point.",
      "Day 2: Visit Edakkal Caves and nearby heritage attractions.",
      "Day 3: Enjoy Banasura Sagar Dam and a scenic countryside drive.",
    ],
    tips:
      "Check trekking permissions and attraction access before travelling. Distances between attractions can be significant, so organise sightseeing by area.",
  },
  {
    slug: "vagamon",
    name: "Vagamon",
    category: "Hill Stations",
    image: "/destinations/vagamon.jpg",
    description:
      "Experience rolling meadows, pine forests and peaceful hill landscapes.",
    introduction:
      "Vagamon is a quiet hill destination in Kerala, known for its rolling grasslands, cool atmosphere and beautiful mountain scenery. Located near the border of Idukki and Kottayam districts, it offers a relaxing alternative to busier hill stations.",
    highlights: [
      "Vagamon Meadows",
      "Pine Forest",
      "Thangalpara",
      "Kurisumala",
      "Scenic Hill Viewpoints",
    ],
    experiences:
      "Walk through open meadows, explore the pine forest and enjoy panoramic views of the surrounding hills. Vagamon is especially appealing to travellers interested in photography, nature and peaceful countryside experiences.",
    bestTime: "September to March",
    duration: "1–2 days",
    gettingThere:
      "Vagamon is accessible by road from Kottayam, Erattupetta and nearby towns. Kottayam is a useful railway connection.",
    stay:
      "Hillside resorts, homestays and small hotels offer accommodation close to the main viewpoints.",
    itinerary: [
      "Day 1: Explore Vagamon Meadows, Pine Forest and nearby viewpoints.",
      "Day 2: Visit Thangalpara and enjoy a scenic drive through the hills.",
    ],
    tips:
      "Carry suitable clothing for changing weather. Check local conditions before participating in adventure activities.",
  },
  {
    slug: "ponmudi",
    name: "Ponmudi",
    category: "Hill Stations",
    image: "/destinations/ponmudi.jpg",
    description:
      "Discover winding mountain roads and mist-covered viewpoints.",
    introduction:
      "Ponmudi is a beautiful hill destination near Thiruvananthapuram. Its winding approach roads, green slopes and peaceful atmosphere make it popular for short nature trips. The landscape changes with the seasons, offering misty views and lush vegetation.",
    highlights: [
      "Ponmudi Hilltop",
      "Golden Valley",
      "Mountain Viewpoints",
      "Forest Landscapes",
    ],
    experiences:
      "Enjoy scenic drives, photograph mountain landscapes and spend time at permitted viewpoints. The destination is particularly suitable for travellers seeking a short escape from the city.",
    bestTime: "October to March",
    duration: "1 day",
    gettingThere:
      "Ponmudi is accessible by road from Thiruvananthapuram, which has major railway and airport connections.",
    stay:
      "Many visitors explore Ponmudi as a day trip from Thiruvananthapuram. Limited accommodation may be available in the surrounding region.",
    itinerary: [
      "Morning: Travel through the scenic mountain road.",
      "Afternoon: Explore accessible viewpoints and Golden Valley.",
      "Evening: Return before late-night mountain travel.",
    ],
    tips:
      "Check hill-road entry timings and weather conditions before departure. Mountain access may be restricted during severe weather.",
  },
  {
    slug: "nelliampathy",
    name: "Nelliampathy",
    category: "Hill Stations",
    image: "/destinations/nelliampathy.jpg",
    description:
      "Enjoy lush plantations and breathtaking hilltop views.",
    introduction:
      "Nelliampathy is a scenic hill region in Palakkad district, surrounded by forests, plantations and beautiful valleys. The journey itself is memorable, with winding roads and viewpoints overlooking the surrounding landscape.",
    highlights: [
      "Pothundy Dam",
      "Seetharkundu Viewpoint",
      "Plantation Landscapes",
      "Forest Roads",
    ],
    experiences:
      "Explore plantation scenery, enjoy panoramic views and discover the peaceful countryside. The region is suitable for nature photography and relaxed mountain travel.",
    bestTime: "September to March",
    duration: "1–2 days",
    gettingThere:
      "Nelliampathy is accessible by road from Nenmara and Palakkad. Palakkad provides major railway connections.",
    stay:
      "Plantation accommodation and small resorts offer opportunities to enjoy the surrounding natural environment.",
    itinerary: [
      "Day 1: Visit Pothundy Dam and drive through the hill roads.",
      "Day 2: Explore Seetharkundu and nearby viewpoints.",
    ],
    tips:
      "Travel during daylight and check road conditions. Some forest areas have access restrictions.",
  },
  {
    slug: "ramakkalmedu",
    name: "Ramakkalmedu",
    category: "Hill Stations",
    image: "/destinations/ramakkalmedu.jpg",
    description:
      "Discover windswept hills and panoramic views of the countryside.",
    introduction:
      "Ramakkalmedu is a picturesque hill destination in Idukki district, known for its strong winds, open landscapes and impressive viewpoints. Its elevated setting offers wide views towards the neighbouring Tamil Nadu plains.",
    highlights: [
      "Ramakkalmedu Viewpoint",
      "Kuravan and Kurathi Statue",
      "Wind Farm Landscapes",
      "Mountain Trails",
    ],
    experiences:
      "Enjoy the open hill scenery, visit the famous Kuravan and Kurathi sculpture and experience the distinctive windy atmosphere of the region.",
    bestTime: "September to March",
    duration: "1 day",
    gettingThere:
      "Ramakkalmedu is accessible by road from Nedumkandam, Kumily and other towns in Idukki.",
    stay:
      "Accommodation is available in nearby towns and selected hillside properties.",
    itinerary: [
      "Morning: Travel to Ramakkalmedu and explore the main viewpoint.",
      "Afternoon: Visit the sculpture and surrounding landscapes.",
    ],
    tips:
      "Take care near exposed viewpoints, especially during strong winds or rain.",
  },

  // BACKWATERS
  {
    slug: "alappuzha",
    name: "Alappuzha",
    category: "Backwaters",
    image: "/alappuzha2.jpg",
    description:
      "Experience serene backwaters, traditional houseboats and village life.",
    introduction:
      "Alappuzha, also known as Alleppey, is one of Kerala's most famous backwater destinations. Its interconnected canals, lagoons and lakes create a distinctive landscape where waterways remain an important part of everyday life. Houseboat journeys and village experiences attract travellers from around the world.",
    highlights: [
      "Alappuzha Backwaters",
      "Alappuzha Beach",
      "Kuttanad",
      "Pathiramanal Island",
      "Marari Beach",
    ],
    experiences:
      "Enjoy a houseboat cruise, take a smaller shikara ride through narrow canals and explore village life along the waterways. Traditional Kerala cuisine, especially local fish dishes, adds to the experience.",
    bestTime: "October to March",
    duration: "2–3 days",
    gettingThere:
      "Alappuzha has a railway station and good road connections. Cochin International Airport is a major airport gateway.",
    stay:
      "Choose from houseboats, waterfront resorts, homestays and hotels near the town.",
    itinerary: [
      "Day 1: Explore Alappuzha Beach and the town.",
      "Day 2: Enjoy a backwater cruise and traditional Kerala cuisine.",
      "Day 3: Visit Kuttanad or Marari Beach.",
    ],
    tips:
      "Choose licensed boat operators and confirm cruise routes, meals and safety arrangements before booking.",
  },
  {
    slug: "kumarakom",
    name: "Kumarakom",
    category: "Backwaters",
    image: "/destinations/kumarakom.jpg",
    description:
      "Discover peaceful waterways and beautiful lakeside landscapes.",
    introduction:
      "Kumarakom is a charming backwater destination on the banks of Vembanad Lake in Kottayam district. Known for its tranquil atmosphere, waterfront resorts and village scenery, it is an excellent choice for a relaxing Kerala holiday.",
    highlights: [
      "Vembanad Lake",
      "Kumarakom Bird Sanctuary",
      "Backwater Cruises",
      "Village Experiences",
    ],
    experiences:
      "Take a relaxing boat cruise, explore local waterways and discover the region's birdlife. The surrounding villages offer opportunities to experience traditional lifestyles and regional cuisine.",
    bestTime: "October to March",
    duration: "1–2 days",
    gettingThere:
      "Kumarakom is accessible by road from Kottayam, which has major railway connections.",
    stay:
      "Lakeside resorts, boutique stays and homestays offer accommodation overlooking the backwaters.",
    itinerary: [
      "Day 1: Enjoy a backwater cruise and lakeside sunset.",
      "Day 2: Explore the bird sanctuary and nearby village areas.",
    ],
    tips:
      "Plan birdwatching early in the day and confirm boat arrangements in advance.",
  },
  {
    slug: "ashtamudi",
    name: "Ashtamudi Lake",
    category: "Backwaters",
    image: "/destinations/ashtamudi.jpg",
    description:
      "Enjoy scenic lake cruises through Kerala's beautiful backwaters.",
    introduction:
      "Ashtamudi Lake is a prominent backwater system in Kollam district. Its waterways, islands and lakeside communities create an appealing landscape for visitors interested in slow travel and peaceful boat journeys.",
    highlights: [
      "Ashtamudi Lake",
      "Kollam Backwaters",
      "Traditional Boat Cruises",
      "Lakeside Villages",
    ],
    experiences:
      "Enjoy boat journeys across the lake, observe everyday life along the waterfront and discover the natural beauty of the surrounding waterways.",
    bestTime: "October to March",
    duration: "1–2 days",
    gettingThere:
      "Kollam has major railway and road connections. Ashtamudi Lake is accessible from different parts of the district.",
    stay:
      "Waterfront hotels, resorts and accommodation in Kollam provide convenient options.",
    itinerary: [
      "Day 1: Explore Kollam and enjoy a lake cruise.",
      "Day 2: Discover nearby backwater villages and waterfront scenery.",
    ],
    tips:
      "Confirm cruise timings and routes with the operator, particularly during rainy weather.",
  },
  {
    slug: "munroe-island",
    name: "Munroe Island",
    category: "Backwaters",
    image: "/destinations/munroe-island.jpg",
    description:
      "Experience quiet village canals and traditional island life.",
    introduction:
      "Munroe Island is a peaceful collection of islands in Kollam district, situated where the Ashtamudi backwaters meet the Kallada River. Its narrow canals, coconut groves and village surroundings provide an intimate backwater experience.",
    highlights: [
      "Village Canals",
      "Canoe Tours",
      "Coconut Groves",
      "Traditional Village Life",
    ],
    experiences:
      "Take a canoe ride through narrow waterways, observe traditional village activities and enjoy the calm atmosphere of the islands.",
    bestTime: "October to March",
    duration: "1 day",
    gettingThere:
      "Munroe Island is accessible by road and rail from Kollam and nearby towns.",
    stay:
      "Small homestays provide opportunities to experience the local community.",
    itinerary: [
      "Morning: Enjoy a guided canoe tour.",
      "Afternoon: Explore the village and local surroundings.",
    ],
    tips:
      "Canoe trips depend on water levels and weather. Arrange tours with experienced local operators.",
  },
  {
    slug: "kuttanad",
    name: "Kuttanad",
    category: "Backwaters",
    image: "/destinations/kuttanad.jpg",
    description:
      "Explore picturesque paddy fields and peaceful waterways.",
    introduction:
      "Kuttanad is a distinctive agricultural region spread across parts of Alappuzha and neighbouring districts. Famous for its low-lying paddy fields and waterways, it offers a fascinating view of rural life in Kerala.",
    highlights: [
      "Below-Sea-Level Paddy Fields",
      "Village Waterways",
      "Traditional Farming",
      "Backwater Landscapes",
    ],
    experiences:
      "Discover the agricultural landscape, take a village boat ride and observe how farming and water management shape daily life in the region.",
    bestTime: "October to March",
    duration: "1 day",
    gettingThere:
      "Kuttanad can be explored by road or boat from Alappuzha and nearby towns.",
    stay:
      "Homestays and waterfront properties in and around Alappuzha provide convenient bases.",
    itinerary: [
      "Morning: Explore the paddy-field landscapes.",
      "Afternoon: Enjoy a village backwater cruise and local cuisine.",
    ],
    tips:
      "Respect agricultural land and use established paths or authorised boat routes.",
  },

  // BEACHES
  {
    slug: "varkala",
    name: "Varkala",
    category: "Beaches",
    image: "/var.jpg",
    description:
      "Relax beside golden beaches and dramatic coastal cliffs.",
    introduction:
      "Varkala is a popular coastal town in Thiruvananthapuram district, known for its striking laterite cliffs overlooking the Arabian Sea. Its beaches, cafés and spiritual landmarks create a distinctive coastal atmosphere.",
    highlights: [
      "Varkala Cliff",
      "Papanasam Beach",
      "Kappil Beach",
      "Janardanaswamy Temple",
      "Sivagiri Mutt",
    ],
    experiences:
      "Enjoy cliffside walks, watch the sunset, explore local cafés and visit nearby cultural landmarks. Beach activities are available depending on sea conditions.",
    bestTime: "October to March",
    duration: "2–3 days",
    gettingThere:
      "Varkala has a railway station and is accessible by road from Thiruvananthapuram.",
    stay:
      "Cliffside hotels, beach resorts and guesthouses provide a range of accommodation.",
    itinerary: [
      "Day 1: Explore Varkala Cliff and Papanasam Beach.",
      "Day 2: Visit Kappil Beach and local cultural attractions.",
      "Day 3: Enjoy a relaxed morning before departure.",
    ],
    tips:
      "Follow beach safety warnings and avoid swimming during rough sea conditions.",
  },
  {
    slug: "kovalam",
    name: "Kovalam",
    category: "Beaches",
    image: "/destinations/kovalam.jpg",
    description:
      "Enjoy palm-lined beaches and beautiful coastal sunsets.",
    introduction:
      "Kovalam is a well-known beach destination near Thiruvananthapuram. Its crescent-shaped beaches, coastal accommodation and relaxed atmosphere make it popular with domestic and international travellers.",
    highlights: [
      "Lighthouse Beach",
      "Hawa Beach",
      "Samudra Beach",
      "Coastal Viewpoints",
    ],
    experiences:
      "Spend time by the sea, enjoy coastal walks, explore local restaurants and experience beautiful sunset views.",
    bestTime: "October to March",
    duration: "1–2 days",
    gettingThere:
      "Kovalam is easily accessible by road from Thiruvananthapuram, which has major railway and airport connections.",
    stay:
      "Beachfront hotels, resorts and guesthouses are available around the main beach areas.",
    itinerary: [
      "Day 1: Explore Lighthouse Beach and nearby coastal attractions.",
      "Day 2: Visit Samudra Beach and enjoy a relaxed seaside morning.",
    ],
    tips:
      "Swim only in permitted areas and follow local lifeguard guidance.",
  },
  {
    slug: "cherai-beach",
    name: "Cherai Beach",
    category: "Beaches",
    image: "/destinations/cherai.jpg",
    description:
      "Discover a peaceful coastline with beautiful sandy beaches.",
    introduction:
      "Cherai Beach is a scenic coastal destination on Vypin Island near Kochi. Known for its sandy shoreline and relaxed surroundings, it is a popular option for short beach holidays and family outings.",
    highlights: [
      "Cherai Beach",
      "Vypin Island",
      "Coastal Villages",
      "Backwater Landscapes",
    ],
    experiences:
      "Enjoy beach walks, watch the sunset and explore the coastal environment. Nearby waterways and villages add variety to the experience.",
    bestTime: "October to March",
    duration: "1 day",
    gettingThere:
      "Cherai is accessible by road from Kochi and nearby areas of Ernakulam district.",
    stay:
      "Beach resorts, homestays and small hotels are available near the coast.",
    itinerary: [
      "Morning: Explore the beach and surrounding area.",
      "Evening: Enjoy sunset views before returning.",
    ],
    tips:
      "Check sea conditions before swimming and avoid littering along the coastline.",
  },
  {
    slug: "marari-beach",
    name: "Marari Beach",
    category: "Beaches",
    image: "/destinations/marari.jpg",
    description:
      "Experience peaceful beaches and traditional fishing villages.",
    introduction:
      "Marari Beach, near Alappuzha, is known for its quiet coastal setting, coconut palms and traditional fishing communities. It is an appealing destination for travellers who prefer a slower, less crowded beach experience.",
    highlights: [
      "Marari Beach",
      "Fishing Villages",
      "Coconut Groves",
      "Coastal Walks",
    ],
    experiences:
      "Relax on the beach, discover the local coastal atmosphere and enjoy peaceful walks along the shoreline.",
    bestTime: "October to March",
    duration: "1–2 days",
    gettingThere:
      "Marari is accessible by road from Alappuzha and Kochi.",
    stay:
      "Beach resorts, homestays and boutique accommodation are available nearby.",
    itinerary: [
      "Day 1: Relax on Marari Beach and explore the coast.",
      "Day 2: Enjoy a leisurely morning or combine the visit with Alappuzha.",
    ],
    tips:
      "Respect fishing activities and follow local beach safety advice.",
  },
  {
    slug: "bekal-beach",
    name: "Bekal Beach",
    category: "Beaches",
    image: "/destinations/bekal.jpg",
    description:
      "Enjoy beautiful coastal scenery near historic Bekal Fort.",
    introduction:
      "Bekal Beach is a scenic coastal attraction in Kasaragod district, known for its views of the Arabian Sea and proximity to the historic Bekal Fort. The combination of beach scenery and heritage makes it a memorable destination.",
    highlights: [
      "Bekal Beach",
      "Bekal Fort",
      "Coastal Viewpoints",
      "Nearby Beaches",
    ],
    experiences:
      "Enjoy seaside walks, visit Bekal Fort and explore the surrounding coastal landscape.",
    bestTime: "October to March",
    duration: "1 day",
    gettingThere:
      "Bekal is accessible by road and rail from Kasaragod and nearby towns.",
    stay:
      "Coastal resorts and hotels are available in the Bekal region.",
    itinerary: [
      "Morning: Explore Bekal Fort.",
      "Afternoon: Visit the beach and enjoy coastal views.",
    ],
    tips:
      "Plan fort sightseeing during cooler hours and follow coastal safety guidance.",
  },
  {
    slug: "muzhappilangad",
    name: "Muzhappilangad Beach",
    category: "Beaches",
    image: "/destinations/muzhappilangad.jpg",
    description:
      "Discover Kerala's famous drive-in beach.",
    introduction:
      "Muzhappilangad Beach in Kannur district is well known for its long sandy shoreline and drive-in beach experience. Its broad coastal setting attracts visitors interested in photography, beach outings and scenic drives.",
    highlights: [
      "Muzhappilangad Drive-in Beach",
      "Coastal Views",
      "Beach Walks",
      "Nearby Kannur Attractions",
    ],
    experiences:
      "Enjoy the coastal scenery, take photographs and explore permitted sections of the beach. Vehicle access depends on current local rules and conditions.",
    bestTime: "October to March",
    duration: "1 day",
    gettingThere:
      "The beach is accessible by road from Kannur and Thalassery.",
    stay:
      "Hotels and homestays are available in Kannur and nearby coastal areas.",
    itinerary: [
      "Morning: Explore the beach and nearby coastal surroundings.",
      "Evening: Enjoy sunset views and return to Kannur.",
    ],
    tips:
      "Follow all current beach-driving restrictions and never drive near people, wildlife or unsafe tidal areas.",
  },

  // WATERFALLS
  {
    slug: "athirappilly",
    name: "Athirappilly",
    category: "Waterfalls",
    image: "/athira.jpg",
    description:
      "Experience majestic waterfalls surrounded by lush forests.",
    introduction:
      "Athirappilly is one of Kerala's most impressive natural attractions, located in Thrissur district. The waterfall is formed by the Chalakudy River and is surrounded by the rich greenery of the Western Ghats.",
    highlights: [
      "Athirappilly Waterfalls",
      "Vazhachal Waterfalls",
      "Charpa Waterfalls",
      "Forest Landscapes",
    ],
    experiences:
      "Enjoy panoramic waterfall views, photograph the surrounding forest scenery and explore nearby accessible attractions.",
    bestTime: "June to January",
    duration: "1 day",
    gettingThere:
      "Athirappilly is accessible by road from Chalakudy and Kochi. Chalakudy is a convenient railway connection.",
    stay:
      "Nature resorts, hotels and homestays are available around Athirappilly and Chalakudy.",
    itinerary: [
      "Morning: Visit Athirappilly Waterfalls.",
      "Afternoon: Explore Vazhachal and nearby scenic locations.",
    ],
    tips:
      "Waterfall currents can be dangerous. Follow official access restrictions, especially during heavy monsoon rainfall.",
  },
  {
    slug: "vazhachal",
    name: "Vazhachal",
    category: "Waterfalls",
    image: "/destinations/vazhachal.jpg",
    description:
      "Discover cascading waters and beautiful forest surroundings.",
    introduction:
      "Vazhachal is a scenic waterfall destination near Athirappilly in Thrissur district. Surrounded by dense greenery, the area offers beautiful views of flowing water and forest landscapes.",
    highlights: [
      "Vazhachal Waterfalls",
      "Forest Scenery",
      "Chalakudy River",
      "Nearby Athirappilly",
    ],
    experiences:
      "Enjoy the riverside scenery, explore permitted viewing areas and combine the visit with nearby Athirappilly Waterfalls.",
    bestTime: "June to January",
    duration: "Half day",
    gettingThere:
      "Vazhachal is accessible by road through the Athirappilly region.",
    stay:
      "Accommodation is available around Athirappilly and Chalakudy.",
    itinerary: [
      "Morning: Visit Athirappilly.",
      "Afternoon: Continue to Vazhachal and enjoy the scenery.",
    ],
    tips:
      "Avoid entering flowing water and respect forest department restrictions.",
  },
  {
    slug: "meenmutty-falls",
    name: "Meenmutty Falls",
    category: "Waterfalls",
    image: "/destinations/meenmutty.jpg",
    description:
      "Explore spectacular waterfalls amid Wayanad's forests.",
    introduction:
      "Meenmutty Falls in Wayanad is a scenic waterfall surrounded by forested hills. The natural setting attracts travellers interested in outdoor experiences and dramatic landscapes.",
    highlights: [
      "Meenmutty Waterfalls",
      "Forest Landscapes",
      "Nature Trails",
      "Wayanad Countryside",
    ],
    experiences:
      "Discover the waterfall's natural surroundings and enjoy permitted viewpoints and trails.",
    bestTime: "October to May",
    duration: "Half day",
    gettingThere:
      "The waterfall region is accessible by road from parts of Wayanad, with final access depending on local arrangements.",
    stay:
      "Kalpetta and other Wayanad towns offer convenient accommodation.",
    itinerary: [
      "Morning: Travel to the waterfall access point.",
      "Afternoon: Explore permitted trails and nearby viewpoints.",
    ],
    tips:
      "Verify whether the waterfall is open before travelling. Access can be restricted during heavy rain or unsafe conditions.",
  },
  {
    slug: "soochipara-falls",
    name: "Soochipara Falls",
    category: "Waterfalls",
    image: "/destinations/soochipara.jpg",
    description:
      "Enjoy a scenic waterfall surrounded by rocky forest landscapes.",
    introduction:
      "Soochipara Falls, also known as Sentinel Rock Waterfalls, is a well-known natural attraction in Wayanad. The waterfall is surrounded by forest vegetation and rocky landscapes.",
    highlights: [
      "Soochipara Waterfalls",
      "Forest Views",
      "Rocky Landscapes",
      "Wayanad Scenery",
    ],
    experiences:
      "Explore the surrounding landscape and enjoy views from authorised visitor areas when the site is open.",
    bestTime: "October to May",
    duration: "Half day",
    gettingThere:
      "Soochipara is accessible by road from Kalpetta and nearby areas of Wayanad.",
    stay:
      "Accommodation is available throughout Wayanad.",
    itinerary: [
      "Morning: Travel towards the waterfall area.",
      "Afternoon: Explore accessible viewpoints and return.",
    ],
    tips:
      "Check current reopening status and official safety restrictions before planning a visit.",
  },
  {
    slug: "thommankuthu",
    name: "Thommankuthu",
    category: "Waterfalls",
    image: "/destinations/thommankuthu.jpg",
    description:
      "Explore a beautiful series of waterfalls within a forest landscape.",
    introduction:
      "Thommankuthu is a scenic waterfall destination in Idukki district, known for its forest surroundings and cascading streams. It attracts nature enthusiasts looking for peaceful outdoor experiences.",
    highlights: [
      "Thommankuthu Waterfalls",
      "Forest Trails",
      "Natural Streams",
      "Scenic Viewpoints",
    ],
    experiences:
      "Enjoy forest scenery and explore permitted walking routes around the waterfall area.",
    bestTime: "September to March",
    duration: "Half day",
    gettingThere:
      "Thommankuthu is accessible by road from Thodupuzha and nearby towns.",
    stay:
      "Accommodation is available in Thodupuzha and surrounding areas.",
    itinerary: [
      "Morning: Visit the waterfall and permitted forest paths.",
      "Afternoon: Explore nearby countryside before returning.",
    ],
    tips:
      "Wear footwear suitable for wet paths and follow local safety instructions.",
  },

  // HERITAGE
  {
    slug: "fort-kochi",
    name: "Fort Kochi",
    category: "Heritage",
    image: "/fort.jpg",
    description:
      "Explore historic streets, art, architecture and coastal heritage.",
    introduction:
      "Fort Kochi is one of Kerala's most fascinating heritage destinations. Its historic streets reflect Portuguese, Dutch and British influences, while its waterfront, art spaces and cultural attractions create a distinctive atmosphere.",
    highlights: [
      "Chinese Fishing Nets",
      "St Francis Church",
      "Santa Cruz Basilica",
      "Fort Kochi Beach",
      "Heritage Streets",
    ],
    experiences:
      "Walk through historic streets, visit churches, explore art galleries and observe the traditional Chinese fishing nets along the waterfront.",
    bestTime: "October to February",
    duration: "1–2 days",
    gettingThere:
      "Fort Kochi is accessible by road and ferry from different parts of Kochi.",
    stay:
      "Heritage hotels, boutique stays and homestays are available throughout Fort Kochi.",
    itinerary: [
      "Day 1: Explore the waterfront, fishing nets and historic churches.",
      "Day 2: Visit nearby Mattancherry and discover local art and heritage.",
    ],
    tips:
      "Walking is a convenient way to explore many attractions. Visit during cooler hours for a comfortable experience.",
  },
  {
    slug: "mattancherry",
    name: "Mattancherry",
    category: "Heritage",
    image: "/destinations/mattancherry.jpg",
    description:
      "Discover historic palaces, spice markets and cultural landmarks.",
    introduction:
      "Mattancherry is a historic neighbourhood of Kochi known for its diverse cultural heritage, traditional trading streets and historic buildings. Its history reflects the influence of communities that contributed to Kerala's maritime trade.",
    highlights: [
      "Mattancherry Palace",
      "Jew Town",
      "Paradesi Synagogue",
      "Spice Markets",
      "Heritage Streets",
    ],
    experiences:
      "Explore historic buildings, walk through Jew Town and discover traditional shops and cultural landmarks.",
    bestTime: "October to February",
    duration: "1 day",
    gettingThere:
      "Mattancherry is accessible by road and local transport from Kochi.",
    stay:
      "Fort Kochi and central Kochi offer a wide selection of accommodation.",
    itinerary: [
      "Morning: Visit Mattancherry Palace.",
      "Afternoon: Explore Jew Town and nearby heritage streets.",
    ],
    tips:
      "Check visiting hours and religious-site restrictions before arrival.",
  },
  {
    slug: "thrissur",
    name: "Thrissur",
    category: "Heritage",
    image: "/destinations/thrissur.jpg",
    description:
      "Discover traditional festivals, temples and Kerala's cultural heritage.",
    introduction:
      "Thrissur is widely recognised as a major cultural centre of Kerala. The city is associated with traditional arts, temples, historic institutions and the celebrated Thrissur Pooram festival.",
    highlights: [
      "Vadakkunnathan Temple",
      "Sakthan Thampuran Palace",
      "Thrissur Round",
      "Kerala Kalamandalam",
      "Cultural Festivals",
    ],
    experiences:
      "Explore historic landmarks, learn about Kerala's performing arts and experience the city's cultural atmosphere. Festival visits require advance planning because of crowds and seasonal schedules.",
    bestTime: "October to March",
    duration: "1–2 days",
    gettingThere:
      "Thrissur has major railway and road connections. Cochin International Airport is a convenient airport gateway.",
    stay:
      "Hotels and guesthouses are available in the city centre and surrounding areas.",
    itinerary: [
      "Day 1: Explore Vadakkunnathan Temple surroundings and the city centre.",
      "Day 2: Visit heritage attractions and cultural institutions.",
    ],
    tips:
      "Follow dress codes and photography rules at religious sites.",
  },
  {
    slug: "palakkad-fort",
    name: "Palakkad Fort",
    category: "Heritage",
    image: "/destinations/palakkad-fort.jpg",
    description:
      "Explore historic architecture surrounded by green landscapes.",
    introduction:
      "Palakkad Fort, also known as Tipu's Fort, is an important historic landmark in Palakkad town. Its stone walls, open grounds and architectural features offer visitors a glimpse into the region's history.",
    highlights: [
      "Historic Fort Walls",
      "Fort Grounds",
      "Architectural Features",
      "Palakkad Town",
    ],
    experiences:
      "Walk through the fort surroundings, admire the historic structures and learn about the region's past.",
    bestTime: "October to March",
    duration: "Half day",
    gettingThere:
      "Palakkad Fort is located within Palakkad town and is accessible by road and local transport.",
    stay:
      "Hotels and guesthouses are available in Palakkad town.",
    itinerary: [
      "Morning: Explore Palakkad Fort.",
      "Afternoon: Visit other attractions around Palakkad town.",
    ],
    tips:
      "Visit during cooler hours and respect protected heritage structures.",
  },
  {
    slug: "bekal-fort",
    name: "Bekal Fort",
    category: "Heritage",
    image: "/destinations/bekal-fort.jpg",
    description:
      "Visit an impressive seaside fort overlooking the Arabian Sea.",
    introduction:
      "Bekal Fort is one of Kerala's best-known coastal heritage landmarks. Located in Kasaragod district, the historic fort overlooks the Arabian Sea and offers impressive views of the coastline.",
    highlights: [
      "Bekal Fort",
      "Coastal Viewpoints",
      "Historic Fortifications",
      "Bekal Beach",
    ],
    experiences:
      "Explore the fort's architecture, enjoy panoramic sea views and discover the nearby coastline.",
    bestTime: "October to March",
    duration: "Half day",
    gettingThere:
      "Bekal is accessible by road and rail from Kasaragod and nearby towns.",
    stay:
      "Coastal resorts and hotels are available around Bekal.",
    itinerary: [
      "Morning: Explore the fort and its historic structures.",
      "Evening: Enjoy coastal scenery near Bekal Beach.",
    ],
    tips:
      "Carry drinking water and sun protection, as much of the fort is exposed.",
  },

  // WILDLIFE
  {
    slug: "thekkady",
    name: "Thekkady",
    category: "Wildlife",
    image: "/thek.jpg",
    description:
      "Discover lush forests, wildlife and beautiful natural landscapes.",
    introduction:
      "Thekkady is a nature destination in Idukki district, best known for the Periyar Tiger Reserve and its surrounding forest landscapes. The region also features spice plantations, scenic hills and opportunities for guided outdoor activities.",
    highlights: [
      "Periyar Tiger Reserve",
      "Periyar Lake",
      "Spice Plantations",
      "Guided Nature Activities",
    ],
    experiences:
      "Explore authorised nature activities in Periyar Tiger Reserve, enjoy lake scenery and visit spice plantations to learn about local cultivation.",
    bestTime: "October to March",
    duration: "2–3 days",
    gettingThere:
      "Thekkady is accessible by road from Kumily, Kottayam and other regional towns.",
    stay:
      "Resorts, homestays and hotels are available in Kumily and the surrounding region.",
    itinerary: [
      "Day 1: Explore Kumily and visit a spice plantation.",
      "Day 2: Enjoy authorised Periyar wildlife and nature activities.",
      "Day 3: Explore nearby viewpoints before departure.",
    ],
    tips:
      "Book official forest activities in advance and remember that wildlife sightings are never guaranteed.",
  },
  {
    slug: "silent-valley",
    name: "Silent Valley",
    category: "Wildlife",
    image: "/destinations/silent-valley.jpg",
    description:
      "Explore pristine tropical forests and rich biodiversity.",
    introduction:
      "Silent Valley National Park in Palakkad district protects an important area of tropical evergreen forest in the Western Ghats. The region is recognised for its biodiversity and conservation importance.",
    highlights: [
      "Silent Valley National Park",
      "Evergreen Forests",
      "Wildlife Habitats",
      "Guided Nature Experiences",
    ],
    experiences:
      "Discover the ecological importance of the region through authorised forest department activities and guided visits.",
    bestTime: "December to April",
    duration: "1 day",
    gettingThere:
      "Silent Valley is generally approached through Mannarkkad and Mukkali in Palakkad district.",
    stay:
      "Accommodation options are available in nearby towns and selected authorised facilities.",
    itinerary: [
      "Morning: Reach the authorised park entry area.",
      "Afternoon: Join a permitted guided forest experience.",
    ],
    tips:
      "Obtain required permissions and follow forest department rules. Access and visitor activities may change.",
  },
  {
    slug: "parambikulam",
    name: "Parambikulam",
    category: "Wildlife",
    image: "/destinations/parambikulam.jpg",
    description:
      "Experience dense forests, wildlife habitats and natural beauty.",
    introduction:
      "Parambikulam Tiger Reserve is a protected forest landscape in Palakkad district, known for its biodiversity, reservoirs and conservation programmes. It offers opportunities to learn about the Western Ghats ecosystem.",
    highlights: [
      "Parambikulam Tiger Reserve",
      "Forest Landscapes",
      "Reservoir Views",
      "Guided Wildlife Activities",
    ],
    experiences:
      "Participate in authorised forest experiences, learn about conservation and enjoy the surrounding natural scenery.",
    bestTime: "October to March",
    duration: "1–2 days",
    gettingThere:
      "Parambikulam is generally approached by road through the Pollachi–Topslip side, subject to entry regulations.",
    stay:
      "Accommodation may be available through authorised forest tourism programmes and nearby towns.",
    itinerary: [
      "Day 1: Travel to the reserve and participate in permitted activities.",
      "Day 2: Explore additional authorised nature experiences before departure.",
    ],
    tips:
      "Check permits, entry routes and accommodation availability before travelling.",
  },
  {
    slug: "eravikulam",
    name: "Eravikulam National Park",
    category: "Wildlife",
    image: "/destinations/eravikulam.jpg",
    description:
      "Discover mountain grasslands and the endangered Nilgiri tahr.",
    introduction:
      "Eravikulam National Park near Munnar is an important protected landscape in the Western Ghats. Known for its high-altitude grasslands and Nilgiri tahr population, the park attracts nature lovers and wildlife enthusiasts.",
    highlights: [
      "Nilgiri Tahr Habitat",
      "Mountain Grasslands",
      "Rajamala Visitor Area",
      "Western Ghats Views",
    ],
    experiences:
      "Explore permitted visitor areas, enjoy mountain scenery and learn about the park's conservation importance.",
    bestTime: "September to January",
    duration: "Half day",
    gettingThere:
      "The park's main visitor access is near Munnar in Idukki district.",
    stay:
      "Munnar offers a wide selection of accommodation.",
    itinerary: [
      "Morning: Visit the authorised Rajamala visitor area.",
      "Afternoon: Continue sightseeing around Munnar.",
    ],
    tips:
      "The park has seasonal closures, including during the Nilgiri tahr calving period. Verify current opening dates before visiting.",
  },
  {
    slug: "thattekad",
    name: "Thattekad",
    category: "Wildlife",
    image: "/destinations/thattekad.jpg",
    description:
      "Discover a popular destination for birdwatching and nature.",
    introduction:
      "Thattekad Bird Sanctuary, also known as the Salim Ali Bird Sanctuary, is located in Ernakulam district. Its forest habitats support a wide variety of bird species, making it an important destination for birdwatchers.",
    highlights: [
      "Thattekad Bird Sanctuary",
      "Birdwatching Trails",
      "Forest Habitats",
      "Periyar River Landscape",
    ],
    experiences:
      "Enjoy guided birdwatching, discover the sanctuary's natural environment and learn about the region's birdlife.",
    bestTime: "November to March",
    duration: "1 day",
    gettingThere:
      "Thattekad is accessible by road from Kothamangalam and Kochi.",
    stay:
      "Nature-oriented homestays and accommodation are available in the surrounding region.",
    itinerary: [
      "Early Morning: Join a guided birdwatching activity.",
      "Afternoon: Explore permitted nature areas and return.",
    ],
    tips:
      "Bring binoculars, wear neutral-coloured clothing and avoid disturbing wildlife.",
  },
];

export function getDestination(slug: string) {
  return destinations.find((destination) => destination.slug === slug);
}
