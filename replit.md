# AI Overview Citation Monitoring Dashboard

## Overview

This is a monitoring dashboard for tracking Google AI Overview citations. It helps enterprise marketers understand which keywords trigger AI Overviews in Google search results, which sources are being cited, and whether their own domains appear in those citations. The application is designed for non-technical marketing professionals who need actionable insights without exposure to technical concepts.

The system monitors keywords, tracks AI Overview appearances, scrapes cited URLs for content analysis, and presents everything through a decision-focused dashboard rather than raw data views.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Build Tool**: Vite with HMR support

The frontend follows a 4-screen structure:
1. Overview (Dashboard) - KPI cards and alerts
2. Keywords - List management with search/filter
3. Keyword Detail - Individual keyword analysis with citation details
4. Settings - Domain configuration and defaults

### Backend Architecture
- **Framework**: Express 5 on Node.js
- **Language**: TypeScript with ES modules
- **API Design**: RESTful JSON APIs under `/api/*` prefix
- **Storage**: Currently uses in-memory storage (`MemStorage` class) with interface designed for easy database migration

The backend emphasizes "aggregated data APIs" - returning pre-computed summaries rather than raw database views, enabling the UI to display actionable insights immediately.

### Data Model
Core entities defined in `shared/schema.ts`:
- **Keywords**: Search terms being monitored with priority, locale, and device settings
- **Runs**: Individual search executions capturing AI Overview presence
- **Citations**: URLs cited in AI Overviews with scraped content
- **Settings**: Global configuration including owned domains for self-citation detection

Validation uses Zod schemas shared between frontend and backend.

### Build and Development
- **Development**: `tsx` for TypeScript execution with Vite dev server
- **Production Build**: Custom build script using esbuild for server bundling and Vite for client
- **Database Migrations**: Drizzle Kit with PostgreSQL dialect (prepared for future database integration)

## External Dependencies

### Database
- **ORM**: Drizzle ORM configured for PostgreSQL
- **Session Store**: connect-pg-simple for session management
- **Current State**: In-memory storage with demo data; PostgreSQL schema ready in `drizzle.config.ts`

### External APIs (Planned for MVP)
- **SerpApi**: Google search API for fetching AI Overview data (key stored server-side only as `SERPAPI_KEY`)
- **Web Scraping**: Planned use of requests/BeautifulSoup-style approach for citation content extraction

### UI Dependencies
- **Radix UI**: Comprehensive set of accessible component primitives
- **Lucide React**: Icon library
- **React Hook Form**: Form state management with Zod resolver
- **date-fns**: Date formatting utilities
- **embla-carousel-react**: Carousel component
- **cmdk**: Command palette component
- **vaul**: Drawer component

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal**: Error overlay in development
- **@replit/vite-plugin-cartographer**: Development tooling
- **@replit/vite-plugin-dev-banner**: Development environment indicator