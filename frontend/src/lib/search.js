const WIKI_API = "https://en.wikipedia.org/w/api.php";
const DDG_API = "https://api.duckduckgo.com/";

function wikiFetch(params) {
  const url = new URL(WIKI_API);
  Object.entries({ format: "json", ...params }).forEach(([k, v]) => url.searchParams.set(k, v));
  return fetch(url).then((r) => r.json());
}

export async function searchWeb(query, maxResults = 6) {
  const results = [];

  try {
    // Search Wikipedia for relevant pages
    const search = await wikiFetch({
      action: "query",
      list: "search",
      srsearch: query,
      srlimit: maxResults,
      srprop: "snippet|titlesnippet",
    });

    const pageTitles = search?.query?.search?.map((p) => p.title) || [];

    if (pageTitles.length > 0) {
      const titlesParam = pageTitles.map((t) => t.replace(/ /g, "_")).join("|");
      const pages = await wikiFetch({
        action: "query",
        titles: titlesParam,
        prop: "extracts|pageimages|info",
        exintro: true,
        exchars: 300,
        explaintext: true,
        piprop: "thumbnail",
        pithumbsize: 80,
        inprop: "url",
      });

      const pageMap = pages?.query?.pages || {};
      for (const id of Object.keys(pageMap)) {
        const p = pageMap[id];
        if (p.pageid) {
          results.push({
            title: p.title,
            url: `https://en.wikipedia.org/wiki/${p.title.replace(/ /g, "_")}`,
            snippet: (p.extract || "").slice(0, 300),
            thumbnail: p.thumbnail?.source || null,
            source: "Wikipedia",
          });
        }
      }
    }
  } catch {
    // Wikipedia failed, try DuckDuckGo
  }

  // If Wikipedia returned nothing useful, try DuckDuckGo
  if (results.length < 3) {
    try {
      const ddg = await fetch(`${DDG_API}?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`);
      const ddgData = await ddg.json();

      if (ddgData.AbstractURL) {
        const existing = results.find((r) => r.url === ddgData.AbstractURL);
        if (!existing) {
          results.push({
            title: ddgData.Heading || ddgData.AbstractSource || "Result",
            url: ddgData.AbstractURL,
            snippet: (ddgData.AbstractText || "").slice(0, 300),
            thumbnail: ddgData.Image ? `https://api.duckduckgo.com${ddgData.Image}` : null,
            source: ddgData.AbstractSource || "Web",
          });
        }
      }

      if (ddgData.RelatedTopics) {
        for (const topic of ddgData.RelatedTopics.slice(0, maxResults - results.length)) {
          if (topic.Name || topic.Text) {
            results.push({
              title: topic.Name || topic.Text?.split(" - ")[0] || "Result",
              url: topic.FirstURL || "",
              snippet: (topic.Text || "").slice(0, 300),
              thumbnail: null,
              source: "Web",
            });
          }
        }
      }
    } catch {
      // both failed
    }
  }

  return results.slice(0, maxResults);
}
