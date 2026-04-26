import { NextRequest, NextResponse } from "next/server";

const SERPAPI_KEY = process.env.SERPAPI_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

async function searchSerpApi(query: string) {
  const params = new URLSearchParams({
    q: query,
    api_key: SERPAPI_KEY!,
    engine: "google",
    num: "10",
  });
  const res = await fetch(`https://serpapi.com/search.json?${params}`);
  if (!res.ok) throw new Error(`SerpAPI error: ${res.status}`);
  return res.json();
}

async function imageSearchSerpApi(query: string) {
  const params = new URLSearchParams({
    q: query,
    api_key: SERPAPI_KEY!,
    engine: "google_images",
    num: "10",
  });
  const res = await fetch(`https://serpapi.com/search.json?${params}`);
  if (!res.ok) throw new Error(`SerpAPI image error: ${res.status}`);
  return res.json();
}

async function analyzeWithClaude(name: string, webResults: string, imageResults: string) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4000,
      messages: [
        {
          role: "user",
          content: `You are a fashion analyst. Given web search results about what ${name} has been wearing recently, extract specific outfits and fashion items.

WEB SEARCH RESULTS:
${webResults}

IMAGE SEARCH RESULTS (titles and sources):
${imageResults}

Return a JSON array of outfit sightings. Each item should have:
- "description": A concise description of the outfit/item (e.g., "Oversized cream Balenciaga blazer with black leather pants")
- "brand": Brand name if identifiable, or "Unknown"
- "occasion": Where they were seen (e.g., "Met Gala 2026", "LAX airport", "Instagram post")
- "date": Approximate date if available, or "Recent"
- "source": The website/source where this was reported
- "source_url": URL from the search result if available, or null
- "image_url": Direct image URL if available from the results, or null
- "category": One of "Streetwear", "Red Carpet", "Casual", "Athletic", "Business", "Performance", "Vacation"

Return ONLY valid JSON. No markdown, no explanation. Return between 5-12 items max. Focus on the most recent and notable outfits. If you cannot find real outfit data, return an empty array [].`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Claude API error: ${res.status} - ${errText}`);
  }

  const data = await res.json();
  const text = data.content[0].text.trim();

  // Try to parse JSON from the response
  try {
    return JSON.parse(text);
  } catch {
    // Try to extract JSON array from the text
    const match = text.match(/\[[\s\S]*\]/);
    if (match) return JSON.parse(match[0]);
    return [];
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name");

  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  if (!SERPAPI_KEY || !ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "API keys not configured" },
      { status: 500 }
    );
  }

  try {
    const now = new Date();
    const monthName = now.toLocaleString("en-US", { month: "long" });
    const year = now.getFullYear();

    // Run web and image searches in parallel
    const [webData, imageData] = await Promise.all([
      searchSerpApi(`${name} outfit wearing ${monthName} ${year} fashion`),
      imageSearchSerpApi(`${name} outfit ${monthName} ${year} street style fashion`),
    ]);

    // Extract relevant text from web results
    const webSnippets = (webData.organic_results || [])
      .map(
        (r: { title: string; snippet: string; link: string }) =>
          `Title: ${r.title}\nSnippet: ${r.snippet}\nURL: ${r.link}`
      )
      .join("\n\n");

    // Extract image result info
    const imageSnippets = (imageData.images_results || [])
      .slice(0, 15)
      .map(
        (r: { title: string; source: string; original: string; link: string }) =>
          `Title: ${r.title}\nSource: ${r.source}\nImage: ${r.original}\nPage: ${r.link}`
      )
      .join("\n\n");

    // Analyze with Claude
    const outfits = await analyzeWithClaude(name, webSnippets, imageSnippets);

    return NextResponse.json({
      name,
      outfits,
      searchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Search failed" },
      { status: 500 }
    );
  }
}
