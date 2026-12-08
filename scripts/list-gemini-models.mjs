/**
 * Prints the Gemini models this key may actually call, newest naming and all.
 * Google renames these often, so read the list rather than trusting a blog.
 *
 *   npm run ai:models
 */
import "dotenv/config";

const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("GEMINI_API_KEY is not set in .env");
  process.exit(1);
}

const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
  headers: { "x-goog-api-key": key },
});
if (!res.ok) {
  console.error(`Could not list models (${res.status}):`, (await res.text()).slice(0, 300));
  process.exit(1);
}

const { models = [] } = await res.json();
const usable = models
  .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
  .map((m) => m.name.replace(/^models\//, ""))
  .sort();

console.log(`\n${usable.length} models support generateContent:\n`);
for (const m of usable) console.log("  " + m);
console.log(
  "\nPut one in .env as  AI_MODEL=<name>\n" +
  "Flash and Flash-Lite names are the cheap/free ones; Pro models usually are not.\n"
);
