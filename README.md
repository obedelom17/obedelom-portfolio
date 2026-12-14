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

## ObedOS : un systeme d'exploitation dans le navigateur / An operating system in the browser

FR : la page d'accueil est un environnement de bureau complet. Systeme : ecran de demarrage et de verrouillage, veille / redemarrage / arret, barre de menus avec menus fonctionnels, Dock (agrandissement, rebond, position, masquage automatique), Launchpad, Mission Control, Spotlight (Ctrl/Cmd + K, calculs inclus), Centre de controle, Centre de notifications, fenetres deplacables / redimensionnables / aimantables aux bords, theme clair / sombre / auto, 7 couleurs d'accent, fonds d'ecran animes, Reglages (16 panneaux), Logitheque pour installer et retirer des applications. Disque virtuel (localStorage + IndexedDB) avec Fichiers, Corbeille, glisser-deposer et import. Applications : Fichiers, Terminal (ls, cd, cat, mkdir, rm, echo >, tree, neofetch...), Editeur de texte (Markdown), Code (execution JavaScript isolee), Notes, Rappels, Calendrier (jours feries du Togo), Calculatrice scientifique, Horloge (alarmes, chronometre, minuteur), Navigateur, Plans, Meteo, Musique (synthese audio), Videos, Photos, Dessin, Camera, Dictaphone, Snake, 2048, Demineur, Tetris, et les rubriques du portfolio (A propos, Projets, Formation, Stages, Competences, Certifications, Contact, CV).

EN: the home page is a full desktop environment: boot / lock / sleep / restart / shutdown, menu bar, animated Dock, Launchpad, Mission Control, Spotlight, Control Center, Notification Center, snapping windows, light / dark / auto themes, accent colours, animated wallpapers, 16 settings panels, an App Store to install and remove apps, a virtual disk with Files and Trash, and more than 30 working apps. The portfolio sections are apps too.

Code: `src/lib/os.tsx` (window manager), `src/lib/system.tsx` (power, overlays, notifications), `src/lib/vfs.ts` (virtual file system), `src/lib/settings.ts`, `src/lib/apps-meta.ts` (app catalogue), `src/components/os/` (shell) and `src/components/os/apps/` (one file per app). To add an app: add an entry in `apps-meta.ts`, create its component in `apps/` and add one line in `registry.tsx`.

## Base de données Neon / Neon database

FR : le contenu (projets, stages, certifications) est dans la table `content`, les images dans `images`, les vidéos dans `videos` et `video_chunks`. Les messages du formulaire sont dans `contact_submissions` (créée automatiquement). Le site sert les images sur `/api/img/<id>` et les vidéos sur `/api/video/<id>`. Variables Vercel : `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `NITRO_PRESET=vercel`. Les images statiques `/images/...` viennent du dossier `public/images`.

EN: content (projects, internships, certifications) is in the `content` table, pictures in `images`, videos in `videos` and `video_chunks`. Contact messages go to `contact_submissions` (created automatically). Pictures are served at `/api/img/<id>` and videos at `/api/video/<id>`. Vercel variables: `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `NITRO_PRESET=vercel`. Static images `/images/...` come from `public/images`.
