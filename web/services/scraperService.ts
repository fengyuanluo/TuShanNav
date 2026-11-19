export interface ScrapedMetadata {
  title: string;
  description: string;
  icon?: string;
}

export const fetchUrlMetadata = async (url: string): Promise<ScrapedMetadata> => {
  // Ensure protocol exists
  let targetUrl = url;
  if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
    targetUrl = 'https://' + targetUrl;
  }

  // Use AllOrigins as a CORS proxy
  const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`;

  try {
    const response = await fetch(proxyUrl);
    if (!response.ok) throw new Error('Network error');
    
    const data = await response.json();
    const html = data.contents;
    
    if (!html) throw new Error('No content found');

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const title = doc.querySelector('title')?.textContent || '';
    
    const description = 
      doc.querySelector('meta[name="description"]')?.getAttribute('content') ||
      doc.querySelector('meta[property="og:description"]')?.getAttribute('content') ||
      '';

    // Attempt to extract icon
    let icon = '';
    const iconLink = doc.querySelector('link[rel="icon"]') || doc.querySelector('link[rel="shortcut icon"]');
    if (iconLink) {
        const href = iconLink.getAttribute('href');
        if (href) {
            if (href.startsWith('http')) {
                icon = href;
            } else if (href.startsWith('//')) {
                icon = 'https:' + href;
            } else {
                 try {
                     const u = new URL(targetUrl);
                     icon = new URL(href, u.origin).href;
                 } catch (e) {
                     // ignore relative path errors
                 }
            }
        }
    }

    return {
      title: title.trim() || targetUrl,
      description: description.trim().substring(0, 150),
      icon
    };

  } catch (error) {
    console.error("Scraping failed:", error);
    throw error;
  }
};