import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Info, Play, Search } from "lucide-react";
import { useState } from "react";

import { Screen } from "@/components/reelmark";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AIVid — Watch AI Videos" },
      { name: "description", content: "Discover and watch the best AI-generated videos." },
      { property: "og:title", content: "AIVid — Watch AI Videos" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const CATEGORIES = ["All", "Trending", "Art", "Music", "Science", "Gaming", "Tech"] as const;
type Category = (typeof CATEGORIES)[number];

const AI_VIDEOS = [
  {
    id: "v1",
    title: "AI Generates a Cinematic Universe",
    creator: "SynthStudio",
    views: "2.4M",
    duration: "12:38",
    category: "Art",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=12",
    description: "Watch as AI constructs entire worlds, characters and storylines from nothing — rendered in stunning 4K.",
  },
  {
    id: "v2",
    title: "Suno AI Composes an Entire Album in Minutes",
    creator: "AIBeats",
    views: "1.1M",
    duration: "8:14",
    category: "Music",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=20",
    description: "From prompt to full album — Suno AI produces 12 tracks with lyrics, instruments and mastering.",
  },
  {
    id: "v3",
    title: "Neural Network Dreams in 4K",
    creator: "DeepDream Lab",
    views: "876K",
    duration: "5:52",
    category: "Art",
    trending: false,
    thumb: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=33",
    description: "Deep neural networks visualise their internal states in hypnotic, ever-shifting dreamscapes.",
  },
  {
    id: "v4",
    title: "GPT-5 Plays Chess Against Magnus Carlsen",
    creator: "ChessAI",
    views: "3.8M",
    duration: "22:05",
    category: "Gaming",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=44",
    description: "The world chess champion faces the latest language model in a match that changes everything.",
  },
  {
    id: "v5",
    title: "AI Explains Quantum Computing Visually",
    creator: "ScienceAI",
    views: "540K",
    duration: "14:20",
    category: "Science",
    trending: false,
    thumb: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=55",
    description: "Qubits, superposition and entanglement — explained through AI-generated animations anyone can understand.",
  },
  {
    id: "v6",
    title: "Runway Gen-3 Creates a Full Short Film",
    creator: "RunwayML",
    views: "4.2M",
    duration: "7:33",
    category: "Art",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=60",
    description: "A complete 7-minute narrative short film — script, visuals, voice and score — made entirely by AI.",
  },
  {
    id: "v7",
    title: "Sora Builds a Photorealistic City from Scratch",
    creator: "OpenAI Demos",
    views: "9.1M",
    duration: "3:47",
    category: "Tech",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=66",
    description: "OpenAI's Sora model generates a living, breathing city — streets, people, weather and all.",
  },
  {
    id: "v8",
    title: "AI Recreates Extinct Animals in Motion",
    creator: "PaleoAI",
    views: "1.7M",
    duration: "10:11",
    category: "Science",
    trending: false,
    thumb: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=7",
    description: "See dinosaurs, mammoths and terror birds move with biologically accurate AI motion generation.",
  },
  {
    id: "v9",
    title: "AI Scores a Hollywood Action Scene",
    creator: "CinematicAI",
    views: "620K",
    duration: "6:45",
    category: "Music",
    trending: false,
    thumb: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=8",
    description: "Watch an AI composer sync an orchestral score to an action sequence in real time.",
  },
  {
    id: "v10",
    title: "AI Builds a Playable Game in 60 Seconds",
    creator: "GameForge AI",
    views: "5.3M",
    duration: "4:20",
    category: "Gaming",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=9",
    description: "From a single text prompt to a fully playable browser game — no human code written.",
  },
];

// Hero is always the first trending video
const HERO = AI_VIDEOS.find((v) => v.trending)!;

function PosterCard({ video }: { video: (typeof AI_VIDEOS)[number] }) {
  return (
    <div className="group relative w-32 shrink-0 cursor-pointer overflow-hidden rounded-md">
      <img
        src={video.thumb}
        alt={video.title}
        loading="lazy"
        className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-2">
        <p className="line-clamp-2 text-[10px] font-medium text-white leading-tight">{video.title}</p>
      </div>
    </div>
  );
}

function Row({ title, videos }: { title: string; videos: (typeof AI_VIDEOS) }) {
  return (
    <section aria-label={title} className="mt-6">
      <h2 className="mb-3 px-4 text-[15px] font-semibold text-white">{title}</h2>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1">
        {videos.map((v) => (
          <PosterCard key={v.id} video={v} />
        ))}
      </div>
    </section>
  );
}

function Home() {
  const [activeCategory, setActiveCategory] = useState<Category>("All");

  const filtered =
    activeCategory === "All" ? AI_VIDEOS : AI_VIDEOS.filter((v) => v.category === activeCategory);

  const trending   = AI_VIDEOS.filter((v) => v.trending);
  const newUploads = [...AI_VIDEOS].reverse().slice(0, 6);
  const artPicks   = AI_VIDEOS.filter((v) => v.category === "Art");
  const sciTech    = AI_VIDEOS.filter((v) => v.category === "Science" || v.category === "Tech");

  return (
    <Screen nav>
      {/* ── Top nav ── */}
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 pt-10 pb-4 bg-gradient-to-b from-black/80 to-transparent">
        <span className="text-[22px] font-extrabold tracking-tight text-red-600 select-none">AIVid</span>
        <div className="flex items-center gap-2">
          <Link to="/notifications" aria-label="Notifications" className="text-white/80 hover:text-white transition-colors">
            <Bell className="size-6" />
          </Link>
          <Link to="/search" aria-label="Search" className="text-white/80 hover:text-white transition-colors">
            <Search className="size-6" />
          </Link>
        </div>
      </header>

      {/* ── Hero banner ── */}
      <div className="relative h-[70vw] max-h-[320px] w-full overflow-hidden">
        <img
          src={HERO.thumb}
          alt={HERO.title}
          className="size-full object-cover"
        />
        {/* gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
        {/* hero text */}
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-5">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-red-500">
            #{1} on AIVid today
          </p>
          <h1 className="text-[20px] font-bold leading-tight text-white drop-shadow-lg line-clamp-2">
            {HERO.title}
          </h1>
          <p className="mt-1 line-clamp-2 text-[12px] text-zinc-300">{HERO.description}</p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-md bg-white px-5 py-2 text-[13px] font-bold text-black hover:bg-white/90 transition-colors"
            >
              <Play className="size-4 fill-black" />
              Play
            </button>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-md bg-zinc-600/70 px-4 py-2 text-[13px] font-semibold text-white hover:bg-zinc-600 transition-colors backdrop-blur-sm"
            >
              <Info className="size-4" />
              More Info
            </button>
          </div>
        </div>
      </div>

      {/* ── Category pills ── */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3 bg-black">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1 text-[12px] font-medium transition-all",
              activeCategory === cat
                ? "border-white bg-white text-black"
                : "border-zinc-600 bg-transparent text-zinc-300 hover:border-white hover:text-white",
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* ── Rows ── */}
      <div className="bg-black pb-4">
        {activeCategory === "All" ? (
          <>
            <Row title="Trending Now" videos={trending} />
            <Row title="New Uploads" videos={newUploads} />
            <Row title="Art & Creativity" videos={artPicks} />
            <Row title="Science & Tech" videos={sciTech} />
          </>
        ) : (
          <Row title={activeCategory} videos={filtered} />
        )}
      </div>
    </Screen>
  );
}
