# Social Studio - poora package (app + daily robot)

Ye ek hi GitHub repository se dono kaam karta hai:
1. App (chatbot, photo, video, awaaz, connectors) - GitHub Pages par, iPhone Home Screen ke liye.
2. Daily robot - roz khud video banata aur post karta hai.

## Step 1: Repository banayein (laptop par aasaan hai)
1. github.com -> Sign up (free).
2. "+" -> New repository. Name: studio. **Public** chunein. Create.
3. "uploading an existing file" par click karein. Is zip ko khol kar **sab files** (index.html, daily.mjs, package.json, history.json, icons, manifest, .nojekyll, daily.yml.txt) drag kar ke dein. Commit changes.

## Step 2: Robot ki workflow file
1. Add file -> Create new file.
2. Naam ke dabbe mein likhein: .github/workflows/daily.yml  (slash likhne se folder khud ban jate hain)
3. daily.yml.txt ka saara matn wahan paste karein. Commit.

## Step 3: App ko online karein
1. Repo -> Settings -> Pages.
2. Source: "Deploy from a branch", Branch: main, folder: /(root). Save.
3. 1-2 min baad link aayega: https://AAPKA-USERNAME.github.io/studio/

## Step 4: iPhone Home Screen
Safari mein wo link kholein -> Share -> Add to Home Screen.
**Home Screen se kholne ke BAAD** password set karein aur Settings mein keys bharein (iPhone mein Home Screen app ka storage alag hota hai).

## Step 5: Robot ki keys
Repo -> Settings -> Secrets and variables -> Actions -> Secrets:
GEMINI_API_KEY, POLLINATIONS_KEY, CLOUDINARY_CLOUD, CLOUDINARY_PRESET,
METRICOOL_TOKEN, METRICOOL_USER_ID, METRICOOL_BLOG_ID (optional: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID).
Niche app ke Robot tab se save hota hai (variables).
Pehli dafa: Actions tab -> Daily video robot -> Run workflow.

Note: repo public hai, lekin Secrets public nahi hote. Keys kabhi files mein na likhein.
