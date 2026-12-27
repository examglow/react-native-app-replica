import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { ME, feed, type Post } from "./data";

const toggled = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

type ProfileFields = { name?: string; handle?: string; bio?: string; avatar?: string; cover?: string };

type Store = {
  myList: string[];
  watched: string[];
  ratings: Record<string, number>;
  liked: string[];
  saved: string[];
  shared: string[];
  following: string[];
  posts: Post[];
  unread: number;
  bio: string;
  watchHistory: string[];
  profileName?: string;
  profileHandle?: string;
  profileBio?: string;
  profileAvatar?: string;
  profileCover?: string;
  toggleMyList: (id: string) => void;
  toggleWatched: (id: string) => void;
  rate: (id: string, stars: number) => void;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  markShared: (id: string) => void;
  toggleFollow: (handle: string) => void;
  addPost: (movieId: string, kind: Post["kind"], note: string) => void;
  clearUnread: () => void;
  updateProfile: (fields: ProfileFields) => void;
};

const Ctx = createContext<Store | null>(null);

/** What the signed-in viewer has done in this visit. Kept in memory only. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [myList, setMyList] = useState<string[]>(["zootopia-2", "avatar"]);
  const [watched, setWatched] = useState<string[]>(["one-piece"]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [liked, setLiked] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [shared, setShared] = useState<string[]>([]);
  const [following, setFollowing] = useState<string[]>(["devon", "sarah"]);
  const [posts, setPosts] = useState<Post[]>(feed);
  const [unread, setUnread] = useState(24);
  const [bio, setBio] = useState("");
  const [watchHistory] = useState<string[]>(["v1", "v3", "v6"]);
  const [profileName, setProfileName] = useState<string | undefined>(undefined);
  const [profileHandle, setProfileHandle] = useState<string | undefined>(undefined);
  const [profileBio, setProfileBio] = useState<string | undefined>(undefined);
  const [profileAvatar, setProfileAvatar] = useState<string | undefined>(undefined);
  const [profileCover, setProfileCover] = useState<string | undefined>(undefined);

  const value = useMemo<Store>(
    () => ({
      myList,
      watched,
      ratings,
      liked,
      saved,
      shared,
      following,
      posts,
      unread,
      bio,
      watchHistory,
      profileName,
      profileHandle,
      profileBio,
      profileAvatar,
      profileCover,
      toggleMyList: (id) => setMyList((l) => toggled(l, id)),
      toggleWatched: (id) => setWatched((l) => toggled(l, id)),
      rate: (id, stars) => setRatings((r) => ({ ...r, [id]: stars })),
      toggleLike: (id) => setLiked((l) => toggled(l, id)),
      toggleSave: (id) => setSaved((l) => toggled(l, id)),
      markShared: (id) => setShared((l) => (l.includes(id) ? l : [...l, id])),
      toggleFollow: (handle) => setFollowing((l) => toggled(l, handle)),
      addPost: (movieId, kind, note) => {
        setPosts((p) => [
          {
            id: `me-${p.length + 1}`,
            user: ME,
            time: "Just now",
            kind,
            movieIds: [movieId],
            ...(note ? { note } : {}),
            likes: 0,
            comments: 0,
            shares: 0,
            saves: 0,
            tabs: ["for-you", "friends", "following"],
          },
          ...p,
        ]);
        if (kind === "logged") setWatched((l) => (l.includes(movieId) ? l : [...l, movieId]));
        else setMyList((l) => (l.includes(movieId) ? l : [...l, movieId]));
      },
      clearUnread: () => setUnread(0),
      updateProfile: (fields) => {
        if (fields.name !== undefined) setProfileName(fields.name);
        if (fields.handle !== undefined) setProfileHandle(fields.handle);
        if (fields.bio !== undefined) {
          setProfileBio(fields.bio);
          setBio(fields.bio);
        }
        if (fields.avatar !== undefined) setProfileAvatar(fields.avatar);
        if (fields.cover !== undefined) setProfileCover(fields.cover);
      },
    }),
    [myList, watched, ratings, liked, saved, shared, following, posts, unread, bio, watchHistory, profileName, profileHandle, profileBio, profileAvatar, profileCover],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const store = useContext(Ctx);
  if (!store) throw new Error("useStore needs StoreProvider above it");
  return store;
}
