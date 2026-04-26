"use client";

import { useState, FormEvent } from "react";

interface Outfit {
  description: string;
  brand: string;
  occasion: string;
  date: string;
  source: string;
  source_url: string | null;
  image_url: string | null;
  category: string;
}

interface SearchResult {
  name: string;
  outfits: Outfit[];
  searchedAt: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  "Streetwear": "bg-orange-100 text-orange-800",
  "Red Carpet": "bg-red-100 text-red-800",
  "Casual": "bg-blue-100 text-blue-800",
  "Athletic": "bg-green-100 text-green-800",
  "Business": "bg-gray-100 text-gray-800",
  "Performance": "bg-purple-100 text-purple-800",
  "Vacation": "bg-yellow-100 text-yellow-800",
};

const SUGGESTIONS = [
  "Zendaya",
  "Bad Bunny",
  "Hailey Bieber",
  "LeBron James",
  "Rihanna",
  "Travis Scott",
  "Bella Hadid",
  "A$AP Rocky",
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(name?: string) {
    const searchName = name || query.trim();
    if (!searchName) return;

    setLoading(true);
    setError(null);
    setResult(null);
    if (name) setQuery(name);

    try {
      const res = await fetch(`/api/search?name=${encodeURIComponent(searchName)}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Search failed");
        return;
      }

      setResult(data);
    } catch {
      setError("Failed to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    handleSearch();
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">StyleScout</h1>
            <p className="text-zinc-500 text-sm">What are they wearing?</p>
          </div>
        </div>
      </header>

      {/* Search Section */}
      <section className="max-w-6xl mx-auto px-4 pt-16 pb-8">
        <div className="text-center mb-10">
          <h2 className="text-4xl font-bold mb-3 bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
            See what anyone&apos;s wearing
          </h2>
          <p className="text-zinc-400 text-lg max-w-xl mx-auto">
            Search any celebrity, influencer, athlete, or creator to discover their recent outfits and style.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto mb-6">
          <div className="flex gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a name... (e.g., Zendaya, LeBron James)"
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-5 py-4 text-lg placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-white/20 focus:border-zinc-500 transition-all"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="bg-white text-black font-semibold px-8 py-4 rounded-xl text-lg hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              {loading ? "Searching..." : "Scout"}
            </button>
          </div>
        </form>

        {/* Quick suggestions */}
        {!result && !loading && (
          <div className="max-w-2xl mx-auto flex flex-wrap gap-2 justify-center">
            {SUGGESTIONS.map((name) => (
              <button
                key={name}
                onClick={() => handleSearch(name)}
                className="px-4 py-2 rounded-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-all"
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Loading */}
      {loading && (
        <div className="max-w-6xl mx-auto px-4 py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-2 border-zinc-600 border-t-white mb-4" />
          <p className="text-zinc-400 text-lg">Scouting the internet for recent outfits...</p>
          <p className="text-zinc-600 text-sm mt-2">Searching fashion blogs, social media, and paparazzi sites</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-red-900/30 border border-red-800 rounded-xl p-4 text-red-300 text-center">
            {error}
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <section className="max-w-6xl mx-auto px-4 pb-20">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-2xl font-bold">{result.name}</h3>
              <p className="text-zinc-500 text-sm">
                {result.outfits.length} outfit{result.outfits.length !== 1 ? "s" : ""} found
              </p>
            </div>
            <button
              onClick={() => { setResult(null); setQuery(""); }}
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              New search
            </button>
          </div>

          {result.outfits.length === 0 ? (
            <div className="text-center py-16 text-zinc-500">
              <p className="text-lg">No recent outfits found for {result.name}.</p>
              <p className="text-sm mt-2">Try a more well-known public figure.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {result.outfits.map((outfit, i) => (
                <div
                  key={i}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-600 transition-all"
                >
                  {/* Image */}
                  {outfit.image_url && (
                    <div className="aspect-[4/5] bg-zinc-800 relative overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={outfit.image_url}
                        alt={outfit.description}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    </div>
                  )}

                  <div className="p-5">
                    {/* Category + Brand */}
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      <span
                        className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                          CATEGORY_COLORS[outfit.category] || "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {outfit.category}
                      </span>
                      {outfit.brand && outfit.brand !== "Unknown" && (
                        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-300">
                          {outfit.brand}
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    <p className="text-sm text-zinc-200 leading-relaxed mb-3">
                      {outfit.description}
                    </p>

                    {/* Occasion + Date */}
                    <div className="text-xs text-zinc-500 space-y-1">
                      <p>{outfit.occasion}</p>
                      <p>{outfit.date}</p>
                    </div>

                    {/* Source link */}
                    {outfit.source_url && (
                      <a
                        href={outfit.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-3 text-xs text-zinc-500 hover:text-zinc-300 underline underline-offset-2 transition-colors"
                      >
                        {outfit.source}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-zinc-800 mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-zinc-600 text-sm">
          StyleScout — Built at a hackathon
        </div>
      </footer>
    </div>
  );
}
