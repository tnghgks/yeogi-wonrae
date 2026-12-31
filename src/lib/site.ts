const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = process.env.SITE_URL ?? (host ? `https://${host}` : "http://localhost:3000");
export const SITE_NAME = "여기 원래 뭐였지?";
export const REPO_URL = "https://github.com/tnghgks/yeogi-wonrae";
