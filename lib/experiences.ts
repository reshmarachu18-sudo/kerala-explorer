
export type ExperienceSection = {
  heading: string;
  paragraphs: string[];
};

export type Experience = {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  image: string;
  description: string;
  readTime: string;
  introduction: string;
  sections: ExperienceSection[];
};

export const experiences: Experience[] = [
  {
    slug: "cuisine",
    title: "Kerala Cuisine",
    subtitle: "A Journey Through the Flavours of Kerala",
    category: "Food & Culinary Heritage",
    image: "/experiences/sadhyaim.jpg",
    description:
      "Explore the spices, traditional recipes and authentic flavours that define Kerala's culinary identity.",
    readTime: "5 min read",
    introduction:
      "Kerala's cuisine is a celebration of fresh ingredients, fragrant spices and traditions passed down through generations. From elaborate vegetarian feasts to coastal seafood specialities, every meal offers a glimpse into the state's culture and history.",
    sections: [
      {
        heading: "The Flavours That Define Kerala",
        paragraphs: [
          "Coconut, curry leaves, mustard seeds, tamarind and locally grown spices form the foundation of Kerala's cooking. These ingredients create distinctive flavours that vary from one region to another.",
          "The state's long history of spice trading has also influenced its culinary traditions, bringing together local techniques and diverse cultural influences.",
        ],
      },
      {
        heading: "Experience the Traditional Kerala Sadya",
        paragraphs: [
          "A traditional Sadya is one of Kerala's most memorable dining experiences. Served on a banana leaf, this vegetarian feast features rice, vegetable preparations, pickles, accompaniments and desserts.",
          "Often associated with festivals and celebrations, the Sadya reflects Kerala's hospitality and the importance of sharing food.",
        ],
      },
      {
        heading: "From Coastal Kitchens to Local Food Streets",
        paragraphs: [
          "Kerala's coastal communities are known for fish curries, seafood preparations and dishes that highlight the freshness of locally available ingredients.",
          "Travellers can also explore regional favourites such as appam with stew, puttu with kadala curry, Malabar biryani and traditional snacks.",
        ],
      },
      {
        heading: "Discover Kerala Through Its Food",
        paragraphs: [
          "Whether enjoying a homemade meal, exploring a local market or learning traditional cooking techniques, food offers a meaningful way to connect with Kerala's people and traditions.",
        ],
      },
    ],
  },
  {
    slug: "culture",
    title: "Culture & Traditions",
    subtitle: "Discover the Living Heritage of Kerala",
    category: "Arts & Heritage",
    image: "/experiences/culture-traditions.jpg",
    description:
      "Discover Kerala's classical art forms, traditional architecture and cultural heritage.",
    readTime: "5 min read",
    introduction:
      "Kerala's cultural identity is shaped by centuries of artistic expression, local customs and community traditions. Classical performances, historic architecture and traditional craftsmanship continue to play an important role in everyday life.",
    sections: [
      {
        heading: "Traditional Art Forms of Kerala",
        paragraphs: [
          "Kathakali is one of Kerala's most recognised classical performance traditions, known for elaborate costumes, expressive gestures and detailed facial makeup.",
          "Mohiniyattam, Theyyam and other regional performance traditions offer different perspectives on Kerala's artistic and spiritual heritage.",
        ],
      },
      {
        heading: "Architecture That Reflects Tradition",
        paragraphs: [
          "Traditional Kerala architecture often features sloping tiled roofs, timber detailing, inner courtyards and designs adapted to the tropical climate.",
          "Historic homes, palaces and cultural landmarks provide opportunities to appreciate the craftsmanship and practical design principles of earlier generations.",
        ],
      },
      {
        heading: "Craftsmanship and Local Communities",
        paragraphs: [
          "Handloom weaving, coir production, wood carving and other traditional crafts remain important expressions of local skill.",
          "Visiting craft centres and cultural spaces helps travellers understand the people and processes behind these traditions.",
        ],
      },
      {
        heading: "Experience Kerala Beyond Sightseeing",
        paragraphs: [
          "Attending a traditional performance, visiting a heritage village or exploring local markets can turn a simple journey into a deeper cultural experience.",
        ],
      },
    ],
  },
  {
    slug: "ayurveda",
    title: "Ayurveda & Wellness",
    subtitle: "Rediscover Balance in God's Own Country",
    category: "Wellness & Rejuvenation",
    image: "/experiences/ayurvedha.jpg",
    description:
      "Explore Kerala's Ayurvedic heritage, peaceful retreats and traditional approaches to wellbeing.",
    readTime: "5 min read",
    introduction:
      "Kerala has a long association with Ayurveda, a traditional Indian system of health and wellbeing. Surrounded by lush greenery and peaceful landscapes, the state offers an inviting setting for travellers interested in relaxation, traditional wellness practices and mindful living.",
    sections: [
      {
        heading: "Kerala's Ayurvedic Heritage",
        paragraphs: [
          "Ayurveda has been practised in Kerala for generations, with traditional knowledge preserved through practitioners, institutions and local communities.",
          "Today, travellers can learn about Ayurvedic principles and explore wellness experiences offered by qualified practitioners.",
        ],
      },
      {
        heading: "Traditional Wellness Experiences",
        paragraphs: [
          "Ayurvedic wellness programmes may include traditional oil massages, personalised routines, dietary guidance and relaxation practices.",
          "Treatments and their suitability vary according to individual needs. Visitors seeking therapeutic care should consult a qualified practitioner before beginning a programme.",
        ],
      },
      {
        heading: "Peaceful Retreats Surrounded by Nature",
        paragraphs: [
          "Kerala's backwaters, forest landscapes and hill destinations provide a calm environment for wellness-focused holidays.",
          "Many retreats combine comfortable accommodation with yoga, meditation, nature experiences and traditional hospitality.",
        ],
      },
      {
        heading: "A More Mindful Way to Travel",
        paragraphs: [
          "A wellness journey in Kerala can provide time to slow down, explore local traditions and develop a greater appreciation for rest and everyday wellbeing.",
        ],
      },
    ],
  },
  {
    slug: "hospitality",
    title: "Stay & Hospitality",
    subtitle: "Experience Kerala's Warmest Welcome",
    category: "Stays & Accommodation",
    image: "/experiences/stay.jpg",
    description:
      "Discover beautiful stays, authentic homestays and memorable hospitality across Kerala.",
    readTime: "4 min read",
    introduction:
      "Accommodation in Kerala is about more than finding a place to sleep. From traditional homestays and boutique properties to peaceful backwater resorts, the state offers stays that connect travellers with its landscapes, culture and welcoming communities.",
    sections: [
      {
        heading: "Traditional Kerala Homestays",
        paragraphs: [
          "Homestays offer an opportunity to experience everyday Kerala life, enjoy regional food and learn about local traditions directly from hosts.",
          "Many are located in quiet villages, plantation regions or scenic countryside settings.",
        ],
      },
      {
        heading: "Backwater and Lakeside Retreats",
        paragraphs: [
          "Kerala's backwater destinations are known for peaceful waterfront accommodation, traditional architecture and beautiful natural surroundings.",
          "Travellers can enjoy slow mornings, scenic views and easy access to local experiences.",
        ],
      },
      {
        heading: "Hill Resorts and Boutique Escapes",
        paragraphs: [
          "In destinations such as Munnar and Wayanad, accommodation often highlights mountain scenery, plantation landscapes and cooler surroundings.",
          "Boutique stays offer a more intimate atmosphere, often incorporating local materials and regional design.",
        ],
      },
      {
        heading: "Hospitality That Creates Memories",
        paragraphs: [
          "Thoughtful service, authentic food and personal interactions can make a stay particularly memorable. Choosing accommodation that reflects local character adds another dimension to the journey.",
        ],
      },
    ],
  },
  {
    slug: "adventure",
    title: "Adventure & Activities",
    subtitle: "Discover the Adventurous Side of Kerala",
    category: "Outdoor Experiences",
    image: "/experiences/adven.jpg",
    description:
      "Explore trekking trails, backwater adventures, outdoor activities and Kerala's natural landscapes.",
    readTime: "5 min read",
    introduction:
      "Kerala's diverse geography creates opportunities for memorable outdoor adventures. Misty mountains, tropical forests, rivers, lakes and coastal landscapes offer activities for travellers seeking everything from gentle exploration to more demanding experiences.",
    sections: [
      {
        heading: "Trekking Through the Western Ghats",
        paragraphs: [
          "Kerala's hill regions offer scenic trails through grasslands, plantations and forest landscapes.",
          "Destinations such as Munnar, Wayanad and Vagamon are popular starting points for exploring the state's mountain scenery.",
        ],
      },
      {
        heading: "Backwater Adventures",
        paragraphs: [
          "Kayaking and canoeing provide a different perspective on Kerala's waterways, allowing visitors to explore narrow canals and quiet village surroundings.",
          "Guided experiences can help travellers discover local ecology and traditional backwater life.",
        ],
      },
      {
        heading: "Wildlife and Nature Exploration",
        paragraphs: [
          "Kerala's protected forests and wildlife destinations offer opportunities for guided nature walks, birdwatching and approved wildlife activities.",
          "Visitors should follow local regulations and choose authorised guides and operators.",
        ],
      },
      {
        heading: "Plan an Adventure That Suits You",
        paragraphs: [
          "Consider the season, weather conditions, activity difficulty and required permissions before booking. Responsible travel helps protect Kerala's natural environments while making the experience safer and more enjoyable.",
        ],
      },
    ],
  },
  {
    slug: "festivals",
    title: "Festivals & Celebrations",
    subtitle: "Celebrate the Spirit of Kerala",
    category: "Festivals & Local Life",
    image: "/experiences/pooram.jpg",
    description:
      "Experience Kerala's colourful festivals, community celebrations and vibrant traditions.",
    readTime: "5 min read",
    introduction:
      "Kerala's festivals bring communities together through music, art, rituals, food and colourful celebrations. Throughout the year, cultural and religious events offer visitors a chance to witness the traditions that make the state distinctive.",
    sections: [
      {
        heading: "The Grandeur of Thrissur Pooram",
        paragraphs: [
          "Thrissur Pooram is one of Kerala's best-known temple festivals, celebrated for its ceremonial processions, traditional percussion performances and spectacular cultural atmosphere.",
          "The event attracts large crowds and remains an important part of Thrissur's cultural identity.",
        ],
      },
      {
        heading: "Onam: Kerala's Harvest Celebration",
        paragraphs: [
          "Onam is celebrated with floral decorations, traditional feasts, cultural activities and family gatherings.",
          "The festival reflects themes of togetherness, hospitality and Kerala's agricultural heritage.",
        ],
      },
      {
        heading: "Traditional Performances and Local Events",
        paragraphs: [
          "Regional celebrations feature distinctive music, dance and ceremonial traditions. Each area contributes its own customs and artistic expressions.",
          "Experiencing these events offers an opportunity to appreciate the diversity of Kerala's cultural life.",
        ],
      },
      {
        heading: "Travel During Festival Season",
        paragraphs: [
          "Festival dates, access arrangements and event schedules can vary. Visitors should confirm details in advance, respect local customs and plan for crowds and transport changes.",
        ],
      },
    ],
  },
];

export function getExperience(
  slug: string
): Experience | undefined {
  return experiences.find(
    (experience: Experience) => experience.slug === slug
  );
}
