// Public image URLs — replaces Lovable private CDN assets that only resolve
// inside the Lovable sandbox and are unavailable on external deployments.
const imgs = {
  alfikri:   "https://i.pravatar.cc/150?img=11",
  avatar:    "https://images.unsplash.com/photo-1636975832792-56238f4ebf6a?w=400&q=80",
  cast1:     "https://i.pravatar.cc/150?img=32",
  cast2:     "https://i.pravatar.cc/150?img=15",
  cast3:     "https://i.pravatar.cc/150?img=59",
  cover:     "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&q=80",
  devon:     "https://i.pravatar.cc/150?img=52",
  edwards:   "https://i.pravatar.cc/150?img=67",
  kathryn:   "https://i.pravatar.cc/150?img=47",
  lost:      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&q=80",
  onepiece:  "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=400&q=80",
  sarah:     "https://i.pravatar.cc/150?img=5",
  scarpetta: "https://images.unsplash.com/photo-1587899897387-091de70b2e43?w=400&q=80",
  shadows:   "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&q=80",
  warmachine:"https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400&q=80",
  zootopia:  "https://images.unsplash.com/photo-1581824043583-6904b080a19c?w=400&q=80",
};

export type CastMember = { name: string; role: string; photo?: string };

export type Movie = {
  id: string;
  title: string;
  year: number;
  poster: string;
  rating: number;
  cert: string;
  age: string;
  runtime: string;
  genres: string[];
  synopsis: string;
  director: string;
  platforms: string[];
  cast: CastMember[];
};

export const movies: Movie[] = [
  {
    id: "zootopia-2",
    title: "Zootopia 2",
    year: 2025,
    poster: imgs.zootopia,
    rating: 8.6,
    cert: "TV-MA",
    age: "14+",
    runtime: "1h 48m",
    genres: ["Animation", "Comedy", "Adventure", "Mystery"],
    synopsis:
      "After successfully solving the biggest case in Zootopia's history, two rookie police officers, Judy Hopps and Nick Wilde, realize that their partnership is not as solid as they thought when they are ordered to join a counseling program. Their bond is soon put to the test when a mysterious snake arrives in town and turns the city upside down.",
    director: "Jared Bush, Byron Howard",
    platforms: ["Netflix", "Prime Video", "Apple TV"],
    cast: [
      { name: "Ginnifer Goodwin", role: "Judy Hopps (voice)", photo: imgs.cast1 },
      { name: "Jason Bateman", role: "Nick Wilde (voice)", photo: imgs.cast2 },
      { name: "Ke Huy Quan", role: "Gary Snake (voice)", photo: imgs.cast3 },
    ],
  },
  {
    id: "one-piece",
    title: "ONE PIECE",
    year: 2023,
    poster: imgs.onepiece,
    rating: 9.0,
    cert: "TV-MA",
    age: "14+",
    runtime: "1h 48m",
    genres: ["Action", "Adventure", "Sci-fi & Fantasy"],
    synopsis:
      "Luffy embarks on an epic voyage in search of treasure in this live-action adaptation of the popular manga. With a crew of unlikely friends he sets sail for the Grand Line, chasing the dream of becoming King of the Pirates.",
    director: "Matt Owens, Steven Maeda",
    platforms: ["Netflix"],
    cast: [
      { name: "Iñaki Godoy", role: "Monkey D. Luffy" },
      { name: "Mackenyu", role: "Roronoa Zoro" },
      { name: "Emily Rudd", role: "Nami" },
    ],
  },
  {
    id: "scarpetta",
    title: "SCARPETTA",
    year: 2026,
    poster: imgs.scarpetta,
    rating: 7.6,
    cert: "TV-MA",
    age: "16+",
    runtime: "55m",
    genres: ["Crime", "Drama", "Thriller"],
    synopsis:
      "Chief medical examiner Kay Scarpetta returns to the city where her career began and uses cutting-edge forensics to speak for victims, while a case from her past threatens everything she has built.",
    director: "Liz Sarnoff",
    platforms: ["Prime Video"],
    cast: [
      { name: "Nicole Kidman", role: "Kay Scarpetta" },
      { name: "Jamie Lee Curtis", role: "Dorothy Farinelli" },
      { name: "Bobby Cannavale", role: "Pete Marino" },
    ],
  },
  {
    id: "war-machine",
    title: "WAR MACHINE",
    year: 2026,
    poster: imgs.warmachine,
    rating: 6.8,
    cert: "R",
    age: "16+",
    runtime: "1h 47m",
    genres: ["Action", "Sci-Fi", "Thriller"],
    synopsis:
      "During the final stage of Army Ranger selection, a team of candidates on a training exercise finds itself in a fight for survival against a threat nobody trained them for.",
    director: "Patrick Hughes",
    platforms: ["Netflix"],
    cast: [
      { name: "Alan Ritchson", role: "81" },
      { name: "Dennis Quaid", role: "Sheridan" },
      { name: "Stephan James", role: "7" },
    ],
  },
  {
    id: "avatar",
    title: "AVATAR",
    year: 2025,
    poster: imgs.avatar,
    rating: 9.2,
    cert: "PG-13",
    age: "13+",
    runtime: "3h 17m",
    genres: ["Sci-Fi", "Adventure", "Fantasy"],
    synopsis:
      "Jake and Neytiri's family grapples with grief and encounters a new, aggressive Na'vi tribe, the Ash People, as the conflict on Pandora escalates into fire and ash.",
    director: "James Cameron",
    platforms: ["Apple TV", "Prime Video"],
    cast: [
      { name: "Sam Worthington", role: "Jake Sully" },
      { name: "Zoe Saldaña", role: "Neytiri" },
      { name: "Oona Chaplin", role: "Varang" },
    ],
  },
  {
    id: "shadows-edge",
    title: "THE SHADOW'S EDGE",
    year: 2025,
    poster: imgs.shadows,
    rating: 8.4,
    cert: "R",
    age: "16+",
    runtime: "2h 21m",
    genres: ["Action", "Crime", "Thriller"],
    synopsis:
      "When a crew of thieves outsmarts the city's surveillance network, a retired tracking expert is pulled back in to train a young team and hunt them down the old-fashioned way.",
    director: "Larry Yang",
    platforms: ["Prime Video"],
    cast: [
      { name: "Jackie Chan", role: "Wong Tak-Chung" },
      { name: "Zhang Zifeng", role: "He Qiuguo" },
      { name: "Tony Leung Ka-fai", role: "Fu Longsheng" },
    ],
  },
  {
    id: "lost",
    title: "LOST",
    year: 2004,
    poster: imgs.lost,
    rating: 7.9,
    cert: "TV-14",
    age: "14+",
    runtime: "44m",
    genres: ["Mystery", "Drama", "Adventure"],
    synopsis:
      "The survivors of a plane crash are forced to work together to stay alive on a seemingly deserted tropical island that hides more secrets than any of them could imagine.",
    director: "J.J. Abrams, Damon Lindelof",
    platforms: ["Netflix", "Apple TV"],
    cast: [
      { name: "Matthew Fox", role: "Jack Shephard" },
      { name: "Evangeline Lilly", role: "Kate Austen" },
      { name: "Terry O'Quinn", role: "John Locke" },
    ],
  },
];

export const movieById = (id: string) => movies.find((m) => m.id === id);

export type Person = {
  handle: string;
  name: string;
  short: string;
  avatar?: string;
  bio?: string;
  verified: boolean;
  films: number;
  following: number;
  followers: number;
  taste: { label: string; emoji: string; pct: number; tone: "primary" | "verified" | "star" }[];
  watched: string[];
  watchlist: string[];
};

export const ME = "jordanreyes";
export const coverImage = imgs.cover;

const taste = (a: number, b: number, c: number): Person["taste"] => [
  { label: "Sci-Fi", emoji: "🚀", pct: a, tone: "primary" },
  { label: "Drama", emoji: "🎭", pct: b, tone: "verified" },
  { label: "Comedy", emoji: "😀", pct: c, tone: "star" },
];

export const people: Person[] = [
  {
    handle: "alfikridjati",
    name: "Alfikri Djati",
    short: "Alfikri",
    avatar: imgs.alfikri,
    bio: "AI enthusiast & cinephile 🎬",
    verified: true,
    films: 247,
    following: 38,
    followers: 112,
    taste: taste(82, 31, 12),
    watched: ["avatar", "shadows-edge", "lost", "war-machine", "scarpetta", "one-piece"],
    watchlist: ["zootopia-2", "scarpetta"],
  },
  {
    handle: "edwards",
    name: "Edwards",
    short: "Edwards",
    avatar: imgs.edwards,
    verified: false,
    films: 96,
    following: 51,
    followers: 64,
    taste: taste(44, 61, 38),
    watched: ["zootopia-2", "lost", "one-piece"],
    watchlist: ["shadows-edge", "zootopia-2"],
  },
  {
    handle: "sarah",
    name: "Sarah",
    short: "Sarah",
    avatar: imgs.sarah,
    verified: false,
    films: 180,
    following: 77,
    followers: 203,
    taste: taste(58, 72, 25),
    watched: ["avatar", "zootopia-2", "scarpetta"],
    watchlist: ["war-machine", "lost"],
  },
  {
    handle: "devon",
    name: "Devon",
    short: "Devon",
    avatar: imgs.devon,
    verified: true,
    films: 132,
    following: 45,
    followers: 310,
    taste: taste(35, 48, 66),
    watched: ["one-piece", "zootopia-2", "shadows-edge"],
    watchlist: ["scarpetta", "war-machine", "avatar", "lost", "zootopia-2"],
  },
  {
    handle: "kathryn",
    name: "Kathryn",
    short: "Kathryn",
    avatar: imgs.kathryn,
    verified: false,
    films: 311,
    following: 120,
    followers: 148,
    taste: taste(20, 85, 41),
    watched: ["lost", "scarpetta", "avatar"],
    watchlist: ["one-piece"],
  },
  {
    handle: ME,
    name: "Jordan Reyes",
    short: "You",
    verified: false,
    films: 58,
    following: 5,
    followers: 21,
    taste: taste(50, 40, 30),
    watched: [],
    watchlist: [],
  },
];

export type Video = {
  id: string;
  title: string;
  creator: string;
  views: string;
  likes: string;
  comments: string;
  category: string;
  thumb: string;
  videoUrl: string;
  avatar: string;
  desc: string;
};

export const AI_VIDEOS: Video[] = [
  { id: "v1", title: "AI Generates a Cinematic Universe", creator: "@synthstudio", views: "2.4M", likes: "184K", comments: "3.2K", category: "Art", thumb: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=800&q=80", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4", avatar: "https://i.pravatar.cc/40?img=12", desc: "Watch as AI constructs entire worlds from nothing — rendered in stunning 4K." },
  { id: "v2", title: "Suno AI Composes an Entire Album", creator: "@aibeats", views: "1.1M", likes: "92K", comments: "1.4K", category: "Music", thumb: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&q=80", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4", avatar: "https://i.pravatar.cc/40?img=20", desc: "From prompt to full album — 12 tracks with lyrics, instruments and mastering." },
  { id: "v3", title: "Neural Network Dreams in 4K", creator: "@deepdreamlab", views: "876K", likes: "71K", comments: "890", category: "Art", thumb: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4", avatar: "https://i.pravatar.cc/40?img=33", desc: "Deep neural networks visualise their internal states in hypnotic dreamscapes." },
  { id: "v4", title: "GPT-5 Plays Chess Against Magnus", creator: "@chessai", views: "3.8M", likes: "310K", comments: "8.7K", category: "Gaming", thumb: "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=800&q=80", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4", avatar: "https://i.pravatar.cc/40?img=44", desc: "The world chess champion faces the latest language model in a historic match." },
  { id: "v5", title: "AI Explains Quantum Computing", creator: "@scienceai", views: "540K", likes: "44K", comments: "620", category: "Science", thumb: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&q=80", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4", avatar: "https://i.pravatar.cc/40?img=55", desc: "Qubits, superposition and entanglement explained through AI-generated animations." },
  { id: "v6", title: "Runway Gen-3 Creates a Short Film", creator: "@runwayml", views: "4.2M", likes: "380K", comments: "5.1K", category: "Art", thumb: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4", avatar: "https://i.pravatar.cc/40?img=60", desc: "A complete 7-minute narrative short film made entirely by AI." },
  { id: "v7", title: "Sora Builds a Photorealistic City", creator: "@openaidemos", views: "9.1M", likes: "820K", comments: "12K", category: "Tech", thumb: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&q=80", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4", avatar: "https://i.pravatar.cc/40?img=66", desc: "OpenAI's Sora model generates a living, breathing city — streets, people, weather." },
  { id: "v8", title: "AI Recreates Extinct Animals", creator: "@paleoai", views: "1.7M", likes: "145K", comments: "2.1K", category: "Science", thumb: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=800&q=80", videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4", avatar: "https://i.pravatar.cc/40?img=7", desc: "See dinosaurs, mammoths and terror birds move with biologically accurate AI motion." },
];

export const videoById = (id: string) => AI_VIDEOS.find((v) => v.id === id);

export const personByHandle = (handle: string) => people.find((p) => p.handle === handle);
export const friends = people.filter((p) => p.handle !== ME);

export type Post = {
  id: string;
  user: string;
  time: string;
  kind: "logged" | "watchlist";
  movieIds: string[];
  more?: number;
  note?: string;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  tabs: string[];
};

export const feed: Post[] = [
  { id: "p1", user: "alfikridjati", time: "1m ago", kind: "logged", movieIds: ["one-piece"], likes: 32, comments: 24, shares: 12, saves: 8, tabs: ["for-you", "friends"] },
  { id: "p2", user: "devon", time: "2h", kind: "watchlist", movieIds: ["scarpetta", "war-machine"], more: 3, likes: 18, comments: 4, shares: 2, saves: 6, tabs: ["for-you", "friends"] },
  { id: "p3", user: "sarah", time: "5h", kind: "logged", movieIds: ["avatar"], note: "Three hours flew by. See it on the biggest screen you can find.", likes: 54, comments: 11, shares: 7, saves: 15, tabs: ["for-you", "friends"] },
  { id: "p4", user: "kathryn", time: "1d", kind: "logged", movieIds: ["lost"], note: "Rewatching from season one. Still nothing like it.", likes: 21, comments: 9, shares: 1, saves: 3, tabs: ["for-you"] },
  { id: "p5", user: "edwards", time: "2d", kind: "watchlist", movieIds: ["shadows-edge", "zootopia-2"], likes: 9, comments: 2, shares: 0, saves: 4, tabs: ["friends"] },
];

export type Review = { user: string; movieId: string; stars: number; text: string };

export const reviews: Review[] = [
  { user: "alfikridjati", movieId: "one-piece", stars: 5, text: "The adaptation everyone said couldn't be done. Pure joy." },
  { user: "alfikridjati", movieId: "avatar", stars: 5, text: "Cameron does it again. The fire clan is terrifying." },
  { user: "sarah", movieId: "zootopia-2", stars: 4, text: "Funnier than the first, and the snake steals every scene." },
  { user: "devon", movieId: "zootopia-2", stars: 5, text: "Judy and Nick in couples counseling is the best running gag of the year." },
  { user: "edwards", movieId: "zootopia-2", stars: 4, text: "Gorgeous to look at and my kids were quiet for two hours." },
  { user: "kathryn", movieId: "lost", stars: 4, text: "The first three seasons are perfect television." },
  { user: "devon", movieId: "shadows-edge", stars: 4, text: "Jackie Chan still has it. The chase through the market is wild." },
  { user: "sarah", movieId: "scarpetta", stars: 4, text: "Slow start, then it grips and doesn't let go." },
  { user: "kathryn", movieId: "scarpetta", stars: 3, text: "Great cast, a little too many timelines." },
];

export type Notice = { id: string; user: string; text: string; time: string; movieId?: string };

export const notices: Notice[] = [
  { id: "n1", user: "alfikridjati", text: "liked your review", time: "2m", movieId: "zootopia-2" },
  { id: "n2", user: "devon", text: "started following you", time: "1h" },
  { id: "n3", user: "sarah", text: "logged a film you saved", time: "3h", movieId: "avatar" },
  { id: "n4", user: "kathryn", text: "commented on your post", time: "6h", movieId: "lost" },
  { id: "n5", user: "edwards", text: "added a film from your watchlist", time: "1d", movieId: "shadows-edge" },
  { id: "n6", user: "devon", text: "recommended a film to you", time: "2d", movieId: "one-piece" },
];
