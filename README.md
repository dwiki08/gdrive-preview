# Google Drive Media Album

A modern, responsive photo and video album built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Google Drive API v3**.

## Features

- **Photos & Videos**: Displays images and videos from any public Google Drive folder.
- **Subfolder Navigation**: Drill down into nested subfolders with an interactive breadcrumb bar.
- **Masonry & Grid Layouts**: Switch between natural-aspect-ratio masonry and uniform grid views.
- **Native Modal Lightbox**: Accessible `<dialog>` lightbox with keyboard navigation (`ArrowLeft`, `ArrowRight`, `Esc`), full-resolution image proxy, and HTML5 `<video>` streaming with HTTP `Range` support.
- **Search, Sort & Pagination**: Filter by filename, sort by date or name, and load additional pages seamlessly.
- **Custom Drive Setup**: Users can configure a custom Google Drive Folder ID (or sharing URL) and an optional custom API key directly from the **Drive Setup** dialog.
- **Automatic Light & Dark Mode**: Follows system color scheme preferences.

## Getting Started

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Configure environment variables**:

   Copy `.env.example` to `.env` and add your Google Drive API v3 key and public folder ID:

   ```bash
   cp .env.example .env
   ```

   ```env
   GOOGLE_DRIVE_API_KEY=your_google_drive_api_key_here
   GOOGLE_DRIVE_FOLDER_ID=your_public_google_drive_folder_id_here
   ```

   > Make sure the target Google Drive folder is shared as **"Anyone with the link"** (Viewer) and that the **Google Drive API** is enabled in your Google Cloud project.

3. **Run the development server**:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Publishing to GitHub

- `.env` and `.env.local` are ignored by `.gitignore`, while `.env.example` is tracked as a safe template.
- Before pushing to a public repository, verify with `git status` that no sensitive files (such as `.env` or any legacy `index.html` containing credentials) are staged.
