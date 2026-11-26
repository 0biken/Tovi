# TOVI landing page: plan and copy

Date: 2026-11-13 · Status: draft for review · Owner: UX engineering + copy

## 1. What the page is for

One page that does three jobs, in this order:

1. **Explain TOVI in five seconds.** Files go straight from your phone to your computer, no cloud, no account, no cable.
2. **Get TOVI onto both devices.** A PC download and an Android download, side by side, because TOVI is useless on one device.
3. **Get the first file across.** A short "How to use" that ends with a file on the other screen.

Success is time to first transfer (PRD §21), not time on page. Every section should push someone toward installing on the
*second* device and scanning the code.

### Who reads it

The PRD's primary segment: people who own an Android phone and a Windows PC (or Mac) and currently email themselves files,
use WhatsApp "message to self", or hunt for a USB cable. They are not network people. The page never says IP, port, mDNS,
QUIC, LAN or NAT above the FAQ.

## 2. Ground rules: promise only what ships

The page must match the app the visitor will install. Today's facts (from `docs/TASKS.md`, `README.md`,
`apps/android/README.md`):

| Fact | What the page does with it |
|---|---|
| Both devices must be on the same Wi-Fi | Say it plainly in the hero sub-line and step 1 |
| No account, works without internet | Headline-level claim. It's true and it's the differentiator |
| Desktop: closing the window stops receiving (no tray yet) | How-to tip: "Keep TOVI open on your computer while you send" |
| Android sends in the background, receives only while the app is open | Same tip, phone side |
| Android saves received files in TOVI's own folder (`Android/data/app.tovi.android/files/Download/TOVI`), not the Gallery | FAQ "Where do my files go?" Flag it as a product fix before launch |
| QR code lasts 60 seconds and works once | Step 2 copy: "If the code runs out, a new one appears" (check the app does this) |
| Pairing always asks for approval on the computer | Step 2: "Click Allow on your computer" |
| Paired devices accept files without asking by default (desktop setting) | FAQ, with how to turn it off |
| Interrupted transfers resume | Feature claim: "Wi-Fi dropped? It picks up where it stopped." |
| macOS builds in CI, but D7 targets Windows + macOS | Show a Mac download only if a signed build exists at launch. Otherwise "Mac: coming soon" |
| iPhone and Linux are later sprints | "Coming later" line under Downloads, with no fake buttons |

Anything in the PRD's long-term vision (clipboard, links, remote transfer, cloud) stays off the page until it ships.

## 3. Page structure

Single scrolling page, sticky top bar. Section order and IDs (IDs are also the anchor links):

```text
Top bar        TOVI wordmark · How it works · Download · FAQ · [Download] button
#hero          Headline, sub-line, two download buttons, product motion video
#why           Three short benefits
#download      PC card + Android card (+ Mac / coming-later row)
#how-to-use    Install → Pair → Send, plus phone-to-PC and PC-to-phone tabs
#privacy       What TOVI never does
#faq           Eight questions
Footer         Version, release notes, source, KARMA Groups
```

### 3.1 Hero (`#hero`)

- **Headline:** Move without the middleman.
- **Sub-line:** Send files between your phone and your computer, directly over your Wi-Fi. No cloud, no account, no cable.
- **Buttons:** `Download for Windows` (primary) · `Get it for Android` (secondary). The primary button follows the visitor's
  device: on Android it becomes `Get it for Android` and the other button is `Download for Windows`. Both always show,
  because people download the PC app from their phone and the reverse.
- **Small print under buttons:** Free · Version 0.1.0 · Windows 10/11 and Android 8+
- **Visual:** `media/motion/tovi-motion.mp4`, muted, autoplay, loop, `playsinline`, poster frame. Re-encode to a web
  build (H.264 MP4 + WebM, ~1280px wide, under 4 MB). With `prefers-reduced-motion`, show the poster and a play button.
- **Motto strip** under the video: **Scan → Connect → Drop.**

### 3.2 Why TOVI (`#why`)

Three items, an icon and two lines each:

1. **Straight to your device.** Your file goes from one screen to the other over your own Wi-Fi. It never touches a server.
2. **No account. No internet needed.** Install, scan, done. It works even when your internet is down.
3. **Big files, no drama.** Send gigabytes at Wi-Fi speed. If the connection drops, TOVI picks up where it stopped and
   checks every byte when it lands.

Avoid quoting the 86.6 MB/s benchmark: it was measured on one machine, not across two. Add a real number after the spike's
two-machine benchmark (TASKS §10).

### 3.3 Download (`#download`)

Two equal cards side by side (stacked on phones, with the visitor's own platform first).

**Card: TOVI for PC**

- Title: TOVI for Windows
- Line: For Windows 10 and 11 (64-bit).
- Button: `Download for Windows` → `TOVI_0.1.0_x64-setup.exe` (Tauri NSIS installer), with file size shown.
- Secondary link: `.msi` for IT-managed machines.
- Details (collapsed `<details>`): SHA-256 checksum, release notes link, "Installs per user, no admin rights needed"
  (confirm against the NSIS config).
- First-run note, in the card, because it decides whether pairing works at all:
  > When Windows asks whether TOVI can use the network, tick **Private networks** and click **Allow**. Otherwise your
  > phone can't reach your computer.

  Pair it with a small screenshot of the Windows firewall prompt.
- If the installer isn't code-signed at launch, add a SmartScreen note: "Windows may say it protected your PC. Click
  **More info**, then **Run anyway**." Signing is strongly preferred (see §6).

**Card: TOVI for Android**

- Title: TOVI for Android
- Line: For Android 8 and up.
- Button: `Get it for Android`. Two possible targets, decided in §7:
  - Google Play listing (best: no "unknown apps" step, automatic updates), or
  - direct APK `tovi-0.1.0.apk` (arm64), with checksum.
- On desktop, show a **QR code** next to the button that opens this download on the phone. This is the natural bridge
  from "I'm on my PC" to "now install on the phone".
- If the APK is the route, add a three-step note: "Open the file → allow your browser to install apps when asked → tap
  **Install**." Keep it collapsed by default.

**Row under the cards:** "Mac: coming soon" (or a real button if signed) · "iPhone and Linux: on the way." Optional
"Tell me when" email field only if someone will actually send that email; otherwise leave it out.

**Implementation notes**

- Read version, file names, sizes and checksums from one `releases.json` produced by the release workflow. No hand-edited
  numbers in the HTML.
- Platform detection is a hint only. Server-rendered default is "show both, Windows first"; a small script reorders.
- Download links work without JavaScript.

### 3.4 How to use (`#how-to-use`)

Heading: **Your first file in under a minute.**

Three numbered steps, each a screenshot plus two lines. Screenshots are real app screens (desktop Pair page, Android Pair
screen with camera, a finished transfer), not mockups.

1. **Install on both.** Put TOVI on your computer and your phone. Make sure both are on the same Wi-Fi.
2. **Pair once.** On your computer, open TOVI and go to **Pair**. A QR code appears. On your phone, open TOVI, tap
   **Pair device** and scan it. Click **Allow** on your computer. That's it: they know each other from now on.
3. **Send.** Pick a file and choose the device. It lands in the **Downloads/TOVI** folder on your computer.

Under the steps, two tabs that show the everyday flows (PRD Flows B and C):

- **Phone → computer:** Open a photo or file → **Share** → **TOVI** → pick your computer. You can lock your phone; the send
  keeps going and a notification tells you when it's done.
- **Computer → phone:** Drag a file onto TOVI (or click **Send**) → pick your phone. Keep TOVI open on your phone to receive.

Then a short **Tips** list:

- Keep TOVI open on the computer while you send to it. (Remove once tray mode ships.)
- QR code expired? It only lasts 60 seconds. Open Pair again for a fresh one.
- No camera? Click **Copy code** on the computer and paste it on the phone.
- Pairing is one-time. To remove a device, open **Devices** and choose **Forget**.

### 3.5 Privacy (`#privacy`)

Heading: **Your files, your devices, nobody in between.**

Four plain statements, each true today:

- Files travel only between your devices, over your network. No TOVI server sees them.
- No account, no sign-up, no email.
- Every connection is encrypted, and only devices you approved can connect.
- We don't collect file names, file contents or what you send.

The last line must match the shipped app. If crash reporting or analytics are added later (PRD §20 allows anonymous
counts), update this section in the same release. The site itself uses no tracking cookies: download counts come from
the release host.

### 3.6 FAQ (`#faq`)

Native `<details>` elements, closed by default:

1. **Do I need internet?** No. Both devices only need to be on the same Wi-Fi. TOVI works with the internet switched off.
2. **Does it work on different Wi-Fi networks, or over mobile data?** Not yet. Both devices must be on the same network.
3. **Where do my files go?** Computer: `Downloads/TOVI` (change it in Settings). Phone: shown in TOVI's Settings under
   Received files.
4. **Can anyone send me files?** Only devices you've paired, and pairing always needs you to click Allow on your computer.
   Received files are saved without asking by default; turn on asking in Settings.
5. **What if the Wi-Fi drops mid-transfer?** TOVI reconnects and continues from where it stopped, then checks the file
   is complete and unchanged.
6. **Is there a file size limit?** No set limit. You need free space for the file on the receiving device (and, on
   Android, on the sending phone while it sends).
7. **My phone can't find my computer.** Check both are on the same Wi-Fi, that Windows allowed TOVI on Private networks,
   and that guest or hotel Wi-Fi isn't blocking devices from seeing each other. Pairing by QR still works on most of these.
8. **Is it free?** Yes.

Section 9 of the PRD lists connection modes that don't exist yet. Leave them out of the FAQ.

### 3.7 Footer

Version and release date · Release notes · Source code (if the repo is public) · Privacy · © KARMA Groups.

## 4. Writing style

- Second person, short sentences, verbs first on buttons ("Download for Windows", not "Windows download").
- Name the UI exactly as the app does: **Pair**, **Pair device**, **Allow**, **Copy code**, **Devices**, **Forget**,
  **Settings**. Check every label against the shipped build before launch.
- One idea per sentence. No "seamless", "blazing", "revolutionary", "effortlessly".
- Numbers only when measured on real devices.

## 5. Look and build

- **Design tokens** from the apps so site and product feel like one thing: blue accent `#3B82F6` / `#2563EB`, slate
  `#0F172A` (dark background), `#1E293B` (panels), `#334155` (borders), `#F8FAFC` (light background). Light and dark modes
  via `prefers-color-scheme`.
- **Logo:** the app still uses the placeholder `● ◇ ●` icon. The real logo is a launch dependency (TASKS §12).
- **Where it lives:** `apps/web` in this repo, as a static site. Recommendation: Astro (or plain HTML + Vite) with zero
  client framework; the only scripts are platform detection and the video's reduced-motion handling.
- **Hosting:** any static host (GitHub Pages, Cloudflare Pages, Netlify). Binaries on GitHub Releases or the store, not in
  the site bundle.
- **Budgets:** LCP under 2.0 s on a mid-range Android over 4G; page weight under 1 MB excluding the video; video
  lazy-loads after the poster.
- **Accessibility:** WCAG 2.2 AA. Real `<a>` download links with the file type and size in the text; screenshots with
  alt text describing the step; captions not needed (video has no speech) but the video has an accessible label; visible
  focus; tab order follows the sections.
- **Responsive:** 360 px and up. On phones, the Android card comes first and the PC card offers a **Copy link** button
  so the visitor can open the PC download on their computer (no email capture).
- **SEO/share:** title "TOVI: send files from Android to your PC, no cloud"; description from the hero sub-line; Open
  Graph image from a hero video frame.

## 6. Launch blockers (outside the page)

The page can be built now, but it shouldn't go live until these exist:

1. **Windows installer from a release workflow** (Tauri `nsis`/`msi`), ideally **code-signed**. Unsigned means a
   SmartScreen warning on every install, which hurts trust for a privacy product.
2. **Android release build**: signed release APK and/or Play listing. Today only debug builds exist.
3. **Real-device checks** from `apps/android/README.md` (background send, Wi-Fi drop, share, discovery) and the
   two-machine LAN transfer (TASKS §10). The page's claims rest on these.
4. **Real logo** to replace the placeholder icon.
5. **Received-files location on Android**: move to public `Download/TOVI` (MediaStore) or the FAQ answer stays awkward.
6. **Tray / background mode on desktop** (nice to have). Without it, the "keep TOVI open" tip stays.
7. **Identity keys**: development builds store the key unencrypted (TASKS §2, OS keychain). Fix before calling it
   secure on the page.

## 7. Decisions needed

| # | Question | Recommendation |
|---|---|---|
| 1 | Android: Play Store, direct APK, or both? | Both. Play as primary, APK for people without Play. Play review takes time, so start early |
| 2 | Show macOS at launch? | Only with a signed, notarised build. Otherwise "coming soon" |
| 3 | Domain | e.g. `tovi.app` or `gettovi.com`. Needed for the QR on the Android card |
| 4 | Is the repo public? | Decides whether the footer links to source and whether GitHub Releases can host downloads |
| 5 | "Notify me" for iPhone/Linux | Skip unless someone owns sending it |

## 8. Build order

1. Scaffold `apps/web` with tokens, layout and all sections using placeholder download links.
2. Write final copy in place; capture real screenshots from the desktop app and the Android app.
3. Web encode of the motion video + poster.
4. `releases.json` + release workflow wiring (after blockers 1–2).
5. Accessibility and performance pass (axe, Lighthouse on a throttled mobile profile).
6. Copy check against the shipped build (every UI label, every claim in §2).
7. Deploy to the static host behind the chosen domain.
