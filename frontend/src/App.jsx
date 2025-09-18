import { useState } from "react";
import axios from "axios";
import "./index.css";

export default function App() {
  const [mood, setMood] = useState("");
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const moods = ["Happy", "Sad", "Energetic", "Chill", "Romantic"];

  const handleRecommend = async (e) => {
    e.preventDefault();
    if (!mood) return;

    setLoading(true);
    setError("");
    setTracks([]);

    try {
      const res = await axios.post("https://echoo-1ugm.onrender.com/recommend", { mood });
      setTracks(res.data.tracks || []);
      if (!res.data.tracks?.length) {
        setError("No songs found. Try another mood.");
      }
    } catch (err) {
      console.error("Recommend error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-purple-900 via-gray-900 to-black flex flex-col items-center p-6 text-white">
      {/* Title */}
      <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-400 drop-shadow-lg mb-10">
        Echoo 🎵
      </h1>

      {/* Preset Moods */}
      <div className="flex flex-wrap justify-center gap-3 mb-6">
        {moods.map((m) => (
          <button
            key={m}
            onClick={() => setMood(m)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              mood === m
                ? "bg-gradient-to-r from-pink-500 to-purple-500"
                : "bg-white/10 hover:bg-white/20"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Mood Input */}
      <form
        onSubmit={handleRecommend}
        className="w-full max-w-xl flex shadow-lg rounded-2xl overflow-hidden bg-white/10 backdrop-blur-md border border-white/20"
      >
        <input
          type="text"
          placeholder="Describe your mood (e.g. coding late night)..."
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          className="flex-1 px-4 py-3 text-lg text-white bg-transparent placeholder-gray-300 focus:outline-none"
        />
        <button
          type="submit"
          className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 text-white font-semibold hover:opacity-90 transition-all"
        >
          {loading ? "Finding..." : "Get Vibe Tracks"}
        </button>
      </form>

      {/* Error */}
      {error && (
        <p className="mt-6 text-red-400 font-medium bg-red-900/30 px-4 py-2 rounded-lg">
          {error}
        </p>
      )}

      {/* Track Results */}
      <div className="mt-12 w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8">
        {loading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-white/10 animate-pulse rounded-2xl p-5 h-40"
            ></div>
          ))}

        {!loading &&
          tracks.map((track) => (
            <div
              key={track.id}
              className="bg-white/10 backdrop-blur-lg rounded-2xl p-5 shadow-xl hover:scale-105 transform transition-all duration-300 border border-white/20"
            >
              <p className="text-xl font-bold mb-1">{track.name}</p>
              <p className="text-sm text-gray-300 mb-3">
                {track.artists.map((a) => a.name).join(", ")}
              </p>
              <iframe
                src={`https://open.spotify.com/embed/track/${track.id}`}
                width="100%"
                height="80"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                className="rounded-lg"
              ></iframe>
              <a
                href={track.external_urls.spotify}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-pink-400 hover:underline"
              >
                Open in Spotify →
              </a>
            </div>
          ))}
      </div>

      {/* Footer */}
      <footer className="mt-12 text-gray-400 text-sm">
        Made with ❤️ for good vibes
      </footer>
    </div>
  );
}
