# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Bureau interactif / Interactive desktop

FR : la page d'accueil est un bureau de type logiciel. Les rubriques (À propos, Projets, Formation, Stages, Compétences, Certifications, Terminal, Contact, CV, Réglages) s'ouvrent dans des fenêtres déplaçables, redimensionnables, réductibles et agrandissables. Recherche rapide avec Ctrl/Cmd + K. Sur téléphone, chaque fenêtre s'ouvre en plein écran depuis un écran d'accueil. Le contenu reste édité dans /admin et dans `src/lib/content.ts`.

EN: the home page is a software-style desktop. Each section (About, Projects, Education, Internships, Skills, Certifications, Terminal, Contact, Resume, Settings) opens in a window that can be dragged, resized, minimized and maximized. Quick search with Ctrl/Cmd + K. On phones every window opens full screen from a home screen. Content is still edited in /admin and in `src/lib/content.ts`.

Code: `src/lib/os.tsx` (window manager), `src/components/os/` (desktop, dock, windows) and `src/components/os/apps/` (one file per application).

## Base de données Neon / Neon database

FR : le contenu (projets, stages, certifications), les messages et les images envoyées depuis /admin sont dans Neon. Les tables se créent toutes seules au premier appel. Variables Vercel : `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `NITRO_PRESET=vercel`. Migration unique depuis l'ancienne base : `DATABASE_URL="..." node scripts/import-from-lovable.mjs https://ton-site.lovable.app` (télécharge aussi les images, le CV et la bande-son dans `public/assets/portfolio`).

EN: content (projects, internships, certifications), messages and images uploaded from /admin live in Neon. Tables are created automatically on first use. Vercel variables: `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `NITRO_PRESET=vercel`. One-time migration from the old database: `DATABASE_URL="..." node scripts/import-from-lovable.mjs https://your-site.lovable.app` (also downloads images, the CV and the soundtrack into `public/assets/portfolio`).
