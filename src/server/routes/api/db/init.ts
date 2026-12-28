import { defineEventHandler } from "h3";
import { getDb } from "../../../../lib/db";

export default defineEventHandler(async () => {
  const db = getDb();

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      handle TEXT UNIQUE NOT NULL DEFAULT '',
      email TEXT UNIQUE NOT NULL,
      avatar TEXT DEFAULT '',
      cover TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      preferences TEXT[] DEFAULT '{}',
      onboarded BOOLEAN DEFAULT false,
      from_google BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      creator_id TEXT NOT NULL,
      video_url TEXT NOT NULL,
      thumbnail_url TEXT DEFAULT '',
      category TEXT DEFAULT '',
      view_count INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS video_likes (
      user_id TEXT NOT NULL,
      video_id TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (user_id, video_id)
    );

    CREATE TABLE IF NOT EXISTS video_saves (
      user_id TEXT NOT NULL,
      video_id TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (user_id, video_id)
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      video_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS follows (
      follower_id TEXT NOT NULL,
      following_id TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (follower_id, following_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      user_id TEXT NOT NULL,
      from_user_id TEXT,
      type TEXT NOT NULL,
      video_id TEXT,
      read BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // System user
  await db.query(`
    INSERT INTO users(id, name, handle, email, onboarded)
    VALUES('system','Tiko','tiko','system@tiko.app',true)
    ON CONFLICT (id) DO NOTHING
  `);

  // Seed videos
  const videos = [
    { id: "v1", title: "AI Generates a Cinematic Universe", description: "Watch as AI constructs entire worlds from nothing — rendered in stunning 4K.", video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4", thumbnail_url: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=800&q=80", category: "Art" },
    { id: "v2", title: "Suno AI Composes an Entire Album", description: "From prompt to full album — 12 tracks with lyrics, instruments and mastering.", video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4", thumbnail_url: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&q=80", category: "Music" },
    { id: "v3", title: "Neural Network Dreams in 4K", description: "Deep neural networks visualise their internal states in hypnotic dreamscapes.", video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4", thumbnail_url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", category: "Art" },
    { id: "v4", title: "GPT-5 Plays Chess Against Magnus", description: "The world chess champion faces the latest language model in a historic match.", video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4", thumbnail_url: "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=800&q=80", category: "Gaming" },
    { id: "v5", title: "AI Explains Quantum Computing", description: "Qubits, superposition and entanglement explained through AI-generated animations.", video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4", thumbnail_url: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&q=80", category: "Science" },
    { id: "v6", title: "Runway Gen-3 Creates a Short Film", description: "A complete 7-minute narrative short film made entirely by AI.", video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4", thumbnail_url: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80", category: "Art" },
    { id: "v7", title: "Sora Builds a Photorealistic City", description: "OpenAI Sora model generates a living, breathing city — streets, people, weather.", video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4", thumbnail_url: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=800&q=80", category: "Tech" },
    { id: "v8", title: "AI Recreates Extinct Animals", description: "See dinosaurs, mammoths and terror birds move with biologically accurate AI motion.", video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4", thumbnail_url: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=800&q=80", category: "Science" },
  ];

  for (const v of videos) {
    await db.query(
      `INSERT INTO videos(id,title,description,creator_id,video_url,thumbnail_url,category)
       VALUES($1,$2,$3,'system',$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [v.id, v.title, v.description, v.video_url, v.thumbnail_url, v.category]
    );
  }

  return { ok: true };
});
