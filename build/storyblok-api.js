const API = process.env.STORYBLOK_API_URL || 'https://api.storyblok.com/v2/cdn';
const TRIES = 6;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Asks Storyblok for something. It only answers a few requests a second, so one
 * it turns away, or that gets lost, is asked again after a short wait.
 */
export async function askStoryblok(path, params) {
  const query = new URLSearchParams({ ...params, cv: String(Date.now()) });
  for (let attempt = 1; ; attempt++) {
    const last = attempt === TRIES;
    try {
      const response = await fetch(`${API}/${path}?${query}`, { signal: AbortSignal.timeout(8000) });
      if (last || (response.status !== 429 && response.status < 500)) return response;
    } catch (error) {
      if (last) throw error;
    }
    // Spread out, so that requests turned away together don't return together.
    await pause(250 * attempt + Math.random() * 350);
  }
}
