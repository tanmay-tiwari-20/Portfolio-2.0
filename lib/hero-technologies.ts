// Curated from github.com/tanmay-tiwari-20's profile README.
const core = [
  "React", "Next.js", "TypeScript", "Node.js",
  "Three.js", "GSAP", "Socket.IO", "Tailwind CSS",
];

const tools = [
  "JavaScript", "Python", "C#", "HTML", "CSS",
  "Redux", "Zustand", "Radix UI", "Motion", "React Three Fiber",
  "Rapier", "Lenis", "Express", "Clerk", "NextAuth.js",
  "Zod", "MongoDB", "PostgreSQL", "Redis", "Mongoose",
  "Drizzle", "Neon", "Sanity", "Cloudinary", "Google Gemini",
  "Ollama", "Stream", "Docker", "Vite", "GitHub Actions",
  "Playwright", "Vitest", "Hardhat", "ethers.js", "Viem",
  "Chainlink", "OpenZeppelin", "Web3Auth", "LayerZero", "Leaflet",
];

function shuffle(items: string[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Choose once on the server so hydration preserves the same labels and positions.
export function heroTechnologies() {
  return shuffle([...core, ...shuffle(tools).slice(0, 16)]);
}
