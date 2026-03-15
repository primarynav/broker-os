# Deploy to GitHub Pages (No Git or Sudo Required)

Follow these steps to publish your prototype using only the GitHub website.

## Step 1: Create a New Repository

1. Go to **https://github.com/new**
2. Set **Repository name** to: `broker-performance-tool`
3. Choose **Public**
4. Leave "Add a README" **unchecked**
5. Click **Create repository**

## Step 2: Upload the Built Files

1. On the new repo page, click **"uploading an existing file"**
2. Open Finder and go to: `/Users/c055865/broker-performance-tool/dist`
3. **Select all files and folders** inside `dist` (index.html + assets folder)
4. Drag them into the GitHub upload area, or click to browse
5. In the commit message box, type: `Deploy to GitHub Pages`
6. Click **Commit changes**

## Step 3: Enable GitHub Pages

1. In your repo, go to **Settings** → **Pages** (left sidebar)
2. Under **Source**, choose **Deploy from a branch**
3. Under **Branch**, select **main** and **/ (root)**
4. Click **Save**

## Step 4: Get Your URL

After 1–2 minutes, your site will be live at:

**https://YOUR_USERNAME.github.io/broker-performance-tool/**

Replace `YOUR_USERNAME` with your GitHub username.

---

**Note:** If you use a different repo name, update `base` in `vite.config.ts` to match (e.g. `base: '/your-repo-name/'`) and rebuild before uploading.
