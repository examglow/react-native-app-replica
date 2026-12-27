import alfikriImg from "@/assets/alfikri.jpg.asset.json";
import avatarImg from "@/assets/avatar.jpg.asset.json";
import cast1 from "@/assets/cast1.jpg.asset.json";
import cast2 from "@/assets/cast2.jpg.asset.json";
import cast3 from "@/assets/cast3.jpg.asset.json";
import coverImg from "@/assets/cover.jpg.asset.json";
import devonImg from "@/assets/devon.jpg.asset.json";
import edwardsImg from "@/assets/edwards.jpg.asset.json";
import kathrynImg from "@/assets/kathryn.jpg.asset.json";
import lostImg from "@/assets/lost.jpg.asset.json";
import onepieceImg from "@/assets/onepiece.jpg.asset.json";
import sarahImg from "@/assets/sarah.jpg.asset.json";
import scarpettaImg from "@/assets/scarpetta.jpg.asset.json";
import shadowsImg from "@/assets/shadows-edge.jpg.asset.json";
import warmachineImg from "@/assets/warmachine.jpg.asset.json";
import zootopiaImg from "@/assets/zootopia.jpg.asset.json";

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
    poster: zootopiaImg.url,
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
      { name: "Ginnifer Goodwin", role: "Judy Hopps (voice)", photo: cast1.url },
      { name: "Jason Bateman", role: "Nick Wilde (voice)", photo: cast2.url },
      { name: "Ke Huy Quan", role: "Gary Snake (voice)", photo: cast3.url },
    ],
  },
  {
    id: "one-piece",
    title: "ONE PIECE",
    year: 2023,
    poster: onepieceImg.url,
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
    poster: scarpettaImg.url,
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
    poster: warmachineImg.url,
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
    poster: avatarImg.url,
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
    poster: shadowsImg.url,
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
    poster: lostImg.url,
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
  verified: boolean;
  films: number;
  following: number;
  followers: number;
  taste: { label: string; emoji: string; pct: number; tone: "primary" | "verified" | "star" }[];
  watched: string[];
  watchlist: string[];
};

export const ME = "jordanreyes";
export const coverImage = coverImg.url;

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
    avatar: alfikriImg.url,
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
    avatar: edwardsImg.url,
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
    avatar: sarahImg.url,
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
    avatar: devonImg.url,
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
    avatar: kathrynImg.url,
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
