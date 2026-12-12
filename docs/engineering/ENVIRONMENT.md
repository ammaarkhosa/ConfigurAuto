# Environment

| Setting | Scope | Purpose |
|---|---|---|
| DATABASE_URL | Backend | Defaults to sqlite:///./configurauto.db. PostgreSQL accepts a SQLAlchemy connection URL |
| CORS_ORIGINS | Backend | Comma-separated allowed web origins, including port |
| ENVIRONMENT | Backend | Deployment label, defaults to development |
| SERPAPI_KEY | Backend, optional | SerpApi image refresh |
| MEDIA_CACHE_DAYS | Backend | Cached image freshness horizon, default 30 days |
| MEDIA_SEARCH_TIMEOUT_SECONDS | Backend | Image search timeout, default 15 seconds |
| AI_PROVIDER | Backend | sample by default, openai for live scripts |
| AI_MODEL | Backend | Configurable chat model with Chat Completions support |
| AI_API_KEY | Backend | Optional provider credential |
| VITE_API_BASE_URL | Frontend, public | Backend origin at dev/build time. Omit for standalone mode |
| VITE_FRONTEND_URL | Frontend, public | Origin fallback for non-browser URL generation |
| CHROMIUM_PATH | Test runner | Optional local Chromium executable |

Copy only placeholder examples into private environment files. Production should supply a secret manager or process environment. The live script integration uses the [Chat Completions API](https://developers.openai.com/api/reference/resources/chat).
