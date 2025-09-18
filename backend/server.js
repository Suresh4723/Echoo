const express = require("express");
const axios = require("axios");
const cors = require("cors");
require("dotenv").config();

const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// Spotify config
const clientId = process.env.SPOTIFY_CLIENT_ID;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

// OpenRouter config
const orKey = process.env.OPENROUTER_API_KEY;
const orModel = process.env.OPENROUTER_MODEL || "deepseek/deepseek-r1:free";

// Cache Spotify token
let spotifyToken = null;
let tokenExpiry = 0;

async function getSpotifyAccessToken() {
  const now = Date.now();
  if (spotifyToken && now < tokenExpiry) return spotifyToken;

  try {
    const tokenRes = await axios.post(
      "https://accounts.spotify.com/api/token",
      "grant_type=client_credentials",
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization:
            "Basic " +
            Buffer.from(clientId + ":" + clientSecret).toString("base64"),
        },
      }
    );
    spotifyToken = tokenRes.data.access_token;
    tokenExpiry = now + tokenRes.data.expires_in * 1000 - 60000; // refresh 1 min before expiry
    return spotifyToken;
  } catch (error) {
    console.error(
      "Error getting Spotify token:",
      error.response?.data || error.message
    );
    return null;
  }
}

app.post("/recommend", async (req, res) => {
  const { mood } = req.body;
  if (!mood) return res.status(400).json({ error: "Mood is required" });

  // 1. AI: Get structured suggestions
  let orText;
  try {
    const orResponse = await axios.post(
      "https://openrouter.ai/api/v1/completions",
      {
        model: orModel,
        prompt: `Suggest exactly 5-8 real, popular songs for a ${mood} mood. 
Return ONLY a JSON array like:
[{"title":"Song Name","artist":"Artist Name"}, ...]`,
        max_tokens: 150,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${orKey}`,
        },
      }
    );

    orText = orResponse.data.choices?.[0]?.text || "";
    console.log("Raw OpenRouter text:", orText);
  } catch (err) {
    console.error("Error with OpenRouter:", err.response?.data || err.message);
    return res
      .status(500)
      .json({ error: "Failed to get AI recommendation from OpenRouter" });
  }

  // 2. Parse JSON safely
  let suggestions = [];
  try {
    const jsonStr = orText.match(/\[.*\]/s)?.[0]; // extract array only
    suggestions = JSON.parse(jsonStr);
  } catch (e) {
    console.error("Failed to parse JSON:", e);
    return res.status(500).json({ error: "Failed to parse AI response JSON" });
  }

  if (!Array.isArray(suggestions) || suggestions.length === 0) {
    return res.status(500).json({ error: "AI response was invalid" });
  }

  // 3. Search Spotify
  const token = await getSpotifyAccessToken();
  if (!token) return res.status(500).json({ error: "Spotify auth failed" });

  const spotifyResults = [];
  for (const s of suggestions) {
    const query = `${s.title} ${s.artist || ""}`;
    try {
      const sp = await axios.get("https://api.spotify.com/v1/search", {
        headers: { Authorization: `Bearer ${token}` },
        params: { q: query, type: "track", limit: 1 },
      });
      if (sp.data.tracks.items.length > 0) {
        spotifyResults.push(sp.data.tracks.items[0]);
      }
    } catch (err) {
      console.error(
        `Error searching Spotify for "${query}":`,
        err.response?.data || err.message
      );
    }
  }

  return res.json({
    mood,
    suggestions,
    tracks: spotifyResults,
  });
});

app.listen(port, () =>
  console.log(`✅ Server running at http://localhost:${port}`)
);
