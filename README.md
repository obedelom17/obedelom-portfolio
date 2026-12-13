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

FR : le contenu (projets, stages, certifications) est dans la table `content`, les images dans `images`, les vidéos dans `videos` et `video_chunks`. Les messages du formulaire sont dans `contact_submissions` (créée automatiquement). Le site sert les images sur `/api/img/<id>` et les vidéos sur `/api/video/<id>`. Variables Vercel : `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `NITRO_PRESET=vercel`. Les images statiques `/images/...` viennent du dossier `public/images`.

EN: content (projects, internships, certifications) is in the `content` table, pictures in `images`, videos in `videos` and `video_chunks`. Contact messages go to `contact_submissions` (created automatically). Pictures are served at `/api/img/<id>` and videos at `/api/video/<id>`. Vercel variables: `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `NITRO_PRESET=vercel`. Static images `/images/...` come from `public/images`.
