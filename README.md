# Healthy Hero Adventure

An interactive HTML5 e-learning game for children aged 7 to 9, built for the
CSS3313 Multimedia Technology team assignment *"Healthy Kids, Happy Lives"*.
It teaches obesity awareness, the Malaysian Healthy Plate (*Suku-Suku Separuh*)
and daily physical activity.

**This is the 3D version.** Every scene is a real-time 3D world drawn with WebGL
(Three.js): a village island you walk around, a 3D market, kitchen, park, house,
Candy Hill, arcade, canteen and lane runner. Buttons, subtitles and cards stay as
a flat layer on top so they are always easy to read.

**Play it online:** https://healthy-hero-adventure.vercel.app (Cloudflare Pages, free plan).
The online copy is made from the `healthy-hero-web` folder, which holds only `index.html`,
`css`, `js` and `assets`. A change made here is not online until that folder is updated and
uploaded again. Progress is saved in each player's own browser.

## New in this version

- **Set in Kuching, Sarawak.** The village is now a big island (about 3x bigger) with a Sarawak
  **longhouse** (Sihat's home, with a *sape* and *pua kumbu* cloth), the **Kuching cat statue** in the
  middle, the **Sarawak river** with a *tambang* boat and a bridge, **Mount Santubong** behind, a flock of
  **hornbills** (*kenyalang*) and an **orangutan**. Sarawak foods join the games: *midin*, *dabai*,
  *manok pansuh* and *kek lapis*, plus *sepak takraw* and a "Hornbill Wings" move from the *ngajat* dance.
- **Every game is its own place on the map:** a Hero Run **stadium**, a Sugar Detective **lab**, a
  **school canteen**, a **beach volleyball court** and the **Hero Arcade** hall stand on an outer ring; the four
  story stops and Candy Hill sit on the inner ring. Walk up to a place to enter it.
- **Harder for 7 to 9 year olds:** a timer for every food in the Market (12 foods, Sarawak foods and
  tricky drinks like packet juice and chocolate milk); a 12-item tray and a chef timer in the Kitchen;
  8 activity cards and a keep-the-beat button in the Park; three choices and a lunch step in Sihat's day;
  7 quiz questions with a timer each and a 16-sweet storm at Candy Hill.
- **Watch demo:** every *How to play* card has a **Watch demo** button. The real game then plays
  itself for about 25 seconds: a ghost hand drags, taps and presses the keys, and it makes one
  mistake on purpose to show what happens. **I'm ready! Let me play** (or Esc) starts the real game.
- **Three languages:** the voice is English and every subtitle shows **English, Bahasa Melayu and
  中文** together. Buttons, signs and 3D labels show the Chinese name under the English and Malay.
  The language button in the top bar switches between EN+BM+中文, EN+BM, EN+中文 and EN only.

### Added in version 10

- **Create your hero:** the first time you press PLAY you make your own hero: **boy or girl**, skin tone,
  hair (short, curly, buns, long, ponytail or tudung), hair or tudung colour, shorts or skirt, and a **free
  starter pet** (kitten or puppy). You can change it later with **My Hero** on the title screen or the map.
  The hero is still called Sihat, and the narration no longer says "he" or "him", so it fits a boy or a girl.
- **Choose your world:** Sarawak, Beach, Night Lights (lanterns, stars, glowing street lamps) or Flower Garden
  (pink blossom trees). This changes the sky, sea, island, trees and decorations of the village map.
- **A bigger town:** a ring road with **cars** that stop for people (a road-safety message pops up when you get
  close), zebra crossings, a **bridge** over the river, villagers walking the footpath (tap them for a health
  tip), and a **bicycle** button: ride the bicycle to get around faster.
- **Sugar Blob Battle (new final boss):** a third-person food-blaster game with paint. Walk over healthy food
  to load the blaster, press Space or FIRE to shoot. Shots paint the hill green (green floor = faster), the
  blob's syrup bombs paint it pink (pink floor = slower) and a **turf %** shows who is winning. Junk food also lies
  around: if you load it and fire it, the blob eats it and gets **bigger and stronger**. Helper items: water =
  shield, banana = speed, broccoli = triple shot, star = a friend (Aina, Wei or Kavi) runs in and helps.
  Sweet minions chase you later in the fight. At 75%, 50% and 25% the blob hides in a sugar shield, and the child
  answers a quiz question to break it. Five hearts; if they run out, Sihat rests and tries again (no game over).
- **Candy Island (Pulau Gula):** the Sugar Blob now lives on its own pink island in the sea. Walk over the long
  bridge to reach it (tapping Candy Hill walks Sihat over the bridge by itself). The river now starts at a small spring.
- **Tidy map screen:** one **Menu** button opens a small panel with Hero Book, rank/Arcade, Hero Shop, My Hero,
  Story, Language, Music and the golden apples, so the map is not covered by buttons.
- **One language at a time:** the language button cycles All (EN + BM + 中文) → English → Bahasa Melayu → 中文.
  In one-language mode the subtitles and the small lines under buttons show only that language (the voice stays English).
  The new **CC** button turns the caption bar off or on.
- **Food rides (Hero Shop → Rides):** Bicycle (free), Banana Scooter, Watermelon Car, Pineapple Kart, Carrot Hover Board
  and Coconut Cruiser. Better rides are faster on the map.
- **Places of Malaysia as world themes:** Sarawak (cat statue, Santubong, hornbills, orang utan, Midin and Sarawak Laksa stalls),
  Sabah (Mount Kinabalu, sea turtles, Hinava and Tuaran Mee), Penang (shophouses, trishaws, Penang Hill, the long bridge,
  Pasembur and Assam Laksa), Kuala Lumpur (twin towers, TV tower, a monorail, Nasi Lemak and a fruit stall) and Kuching Night.
  Tap a food stall to learn about that local food (`js/places3d.js`).
- **Bigger island (version 18):** the places are spread out on a bigger island, a **mini-map** (top right) shows every
  place (tap a dot to walk there), the town square has fountains, flower boxes, benches and balloons, butterflies fly
  around, and the river was taken out so the ring road and cars flow all the way round.
- **Menu v2:** Hero Book, Rank/Arcade, Hero Shop, My Hero, **Badges** (with the certificate button), Story,
  **Settings** (language, music, captions, hard mode, full screen) and **About** (credits and licences). The badge bar and
  the certificate button pop up for a few seconds when the map opens, then tuck away.
- **Quit goes back to the right place:** quitting a game you opened on the map puts Sihat back at that place;
  games opened in the Hero Arcade go back to the Arcade.
- **Sugar Blob Battle v2:** a bigger arena, more foods, sugary food or pink syrup = sticky and slow, oily food or yellow oil = slippery.
- **Phones and tablets:** touch controls everywhere, bigger touch buttons, a "turn your device sideways" screen
  in portrait, no pinch zoom, and full screen where the browser allows it (on iPhone, use Add to Home Screen).
- **Hero Card:** the certificate is now a trading-card style Hero Card with a picture of the child's own
  hero, their rank, stars, XP, coins, stickers, badges and four promises. It still prints on A4.

## Licences: everything is free to use

| Part | Where it comes from | Licence |
|---|---|---|
| Game code, 3D models (built from boxes in code), SVG drawings, textures, music | made for this project (`js/`, `tools/make_textures.py`, `tools/make_music.py`) | our own work |
| Three.js r160 (`js/lib/three.min.js`) | threejs.org | MIT |
| Narration voices | made on our computer with the Kokoro-82M v1.0 model and its voices | Apache 2.0 (commercial and educational use allowed) |
| `kokoro-onnx`, `phonemizer`, `espeakng_loader` | Python tools used only to make the MP3 files; they are not part of the game | MIT / GPL-3.0 (only used as tools, not shipped) |
| Fredoka and Lilita One fonts | Google Fonts | SIL Open Font Licence |
| Health facts | KKM Malaysia, WHO and others, see "Content sources to cite" | facts, cited in the report |

The game imitates a general **blocky toy style** only. It uses no names, logos, characters, sounds or files from any
existing game. Sarawak places (the cat statue, the longhouse, Santubong, the river) are drawn as simple block models.

## How to run

- **Easiest:** double-click `index.html` to open it in Chrome or Edge. It needs no installs.
  It needs a browser with **WebGL** (any recent Chrome, Edge, Firefox or Safari; most school laptops and tablets).
  (The rounded "Fredoka" font loads from Google Fonts when online; offline it falls back to a similar font.)
- **From a local server:**
  ```
  python -m http.server 8000
  ```
  then open http://localhost:8000
- Click **PLAY**, since browsers only allow sound after a click.

### Shortcuts for testing and the demo

| URL | What it does |
|---|---|
| `index.html?demo` | Unlocks every stop on the map |
| `index.html?scene=level1` | Jumps straight to a scene: `title`, `create`, `intro`, `map`, `level1`, `level2`, `level3`, `level4`, `boss`, `certificate`, `book`, `memory`, `arcade`, `runner`, `sugar`, `lunch`, `shop`, `beach` |

Progress is saved in the browser (localStorage). **Play Again** on the certificate resets it.

## Game flow

```
Title -> Story (4 narrated panels) -> Adventure Map
   |-- 1. Market : "Everyday or Sometimes?" drag-and-drop food sorting,
   |               then a 30-second "Catch!" bonus round (move the basket,
   |               catch everyday foods, avoid sometimes foods, 3 hearts)   -> Food Smart badge
   |-- 2. Kitchen: build a Suku-Suku Separuh plate + choose a drink        -> Plate Master badge
   |-- 3. Park   : "Active or Not?" + follow-along exercises (timer)      -> Super Mover badge
   |-- 4. Sihat's House: a whole day, 7 am to 9 pm, one healthy choice at
   |                     breakfast, recess, after school, dinner, bedtime  -> Healthy Habits badge
   '-- Candy Hill: the Sugar Blob Battle (food blaster + paint + 3 quiz
                   shields) that turns the Sugar Blob into Buddy Blob  -> Healthy Hero trophy
-> Printable Hero Card with the child's hero, name, stats and 4 healthy promises
```

Stops unlock in order. Each stop can be replayed from the map.

**Hero Book (from the map, any time):** every food and activity the child meets becomes a sticker
(17 foods + 9 activities). Tapping a sticker reads out what it is and why it is healthy or a
sometimes choice. Locked stickers show as a shadow, so children want to collect them all.
The book also has a **Memory Game** (6 pairs) that uses the stickers they have collected.

**Hero Arcade (from the map, any time):** four replayable skill games for children who want a
real challenge. Every game and every level badge gives **XP**, and XP raises the child's
**rank**: Rookie, Cadet (100 XP), Ranger (250), Champion (500), Legend (900). Each game keeps a
**best score**. A **Normal / Hard** switch makes everything faster and stricter (Hard also speeds up
the Catch! round and the Sugar Storm in the story levels).

| Game | How it plays | What it teaches | Hard mode |
|---|---|---|---|
| **Hero Run** | Endless 3D runner on a 3-lane village road. Swipe or arrow keys to change lane; tap, Space or Up to jump, again for a double jump. An energy bar drains all the time; healthy food refills it, plain water refills a lot, junk food causes a "sugar crash". Sofas, TVs and game consoles are "lazy traps" (3 hearts). Speed rises; combos after 5 healthy foods in a row. | Healthy food = energy; sitting still is a trap | faster, energy drains faster, fewer healthy foods |
| **Sugar Detective** | "Higher or lower" for added sugar: 13 real drinks and snacks (fizzy drink, teh tarik, bubble tea, packet fruit drink, Milo ais, air sirap, chocolate milk, ...). Each answer reveals the sugar as cubes (1 cube = 1 teaspoon = about 4 g) next to a red line at the daily limit for children (6 teaspoons). 15 cases, streak bonus, 3 hearts. | Reading sugar amounts, hidden sugar in drinks, the daily limit | 8-second timer per case, 2 hearts |
| **Canteen Challenge** | 3 rounds at a school canteen with real prices in ringgit. Buy a balanced lunch inside the budget (RM 6, RM 7, RM 5): rice or bread, fish or egg, two fruits or vegetables, a healthy drink; on sports day, plain water and no sometimes food. A live checklist, money left, and points for every rule met plus RM 1 saved. | Suku-Suku Separuh, choosing a drink, adding money (Year 2-3 maths) | 60-second timer per round, checklist hidden until you serve |

**Coins, Hero Shop and pets:** badges, every arcade game, coins lying around the village map and
three **hidden golden apples** pay out coins. In the **Hero Shop** (map button) the child spends them on
hats, shirt colours, capes and a pet (kitten, puppy, bunny, dino, Mini Buddy) that follows Sihat around.
The outfit shows on Sihat everywhere, including the talking portrait. This gives a reason to replay the
games and to explore the map.

### Types of interaction

| Interaction | Where |
|---|---|
| Walk around a 3D world (tap the ground, or WASD / arrow keys) | Village map |
| 3D drag and drop (or tap) | Market sorting, Kitchen plate |
| Follow the finger / arrow keys, timed, score, combo, lives | Market "Catch!" round |
| Fast tapping on moving targets | Sugar Storm |
| Choose one of two or three pictures | Park, Sihat's House, quiz |
| Copy the movement (body break with timer) | Park exercises |
| Flip and remember | Memory Game |
| Collect and explore | Hero Book |
| Switch lanes (swipe / arrow keys), jump, double jump, resource management (energy bar) | Hero Run (3-lane 3D runner) |
| Compare and predict, streak scoring, optional timer | Sugar Detective |
| Planning with a budget and a checklist (maths with money) | Canteen Challenge |
| Progression: XP, ranks, best scores, Normal / Hard | whole game |
| Type and tick | Certificate |

### Every game is a little different

| Part | Picked at random each time |
|---|---|
| Market | 4 everyday + 4 sometimes foods out of 17 (10 everyday, 7 sometimes, including Malaysian favourites such as teh tarik) |
| Park | 3 active + 3 not-active activities out of 9 (football, badminton, swimming, cycling, skipping rope / TV, phone, video games, sofa) |
| Candy Hill | 5 questions out of 10 |
| Sihat's House | the order of the two choices |
| Hero Run | every obstacle and food, generated as you run |
| Sugar Detective | the order of the 13 drinks and snacks |

### What children learn

| Topic | Where |
|---|---|
| What obesity is, in child-friendly words | Story |
| Everyday foods and sometimes foods; sugar, salt and oil | Market, Sihat's House, quiz |
| The Malaysian Healthy Plate (*Suku-Suku Separuh*) and plain water | Kitchen, quiz |
| At least 60 minutes of activity a day; active play vs sitting still | Park, Sihat's House, quiz |
| Eat breakfast, eat at the table and stop when full, 9 to 12 hours of sleep, no screens in bed | Sihat's House, quiz |
| How much added sugar is in common drinks and snacks; the daily limit | Sugar Detective |
| Planning a balanced, affordable meal | Canteen Challenge |

## The 4 media elements

| Media | How it is used |
|---|---|
| **Text** | Large rounded font (Fredoka), short sentences, a subtitle bar for every narrated line in **three languages** (English, Bahasa Melayu, 中文; `js/lang.js`), Chinese names under buttons and 3D signs |
| **Graphics: 3D** | Every world, building, prop and character is a 3D model built in code (`js/world3d.js`, `js/sets3d.js`) in a **block-world toy style**: blocky avatars with face decals, smooth plastic materials, studded ground and stepped block hills, with real-time lights, shadows, fog and day-night colours |
| **Graphics: vector** | Food, activity and badge pictures are custom **SVG** drawings (`js/art.js`), drawn onto the 3D coins and cards as textures so they stay sharp |
| **Graphics: raster** | The wooden kitchen table (2560 x 1440 WebP) and the paper grain over the backgrounds (`assets/img/`), painted by `tools/make_textures.py` |
| **Audio: voice** | 266 narration lines in four voices: narrator, Sihat, Sugar Blob and Buddy Blob. **The voices are AI-generated**, see below |
| **Audio: music** | Three original looping tracks: adventure, exercise and Candy Hill. They cross-fade when the scene changes |
| **Audio: effects** | Synthesised sounds for drag, correct, wrong, stars, badges and countdown |
| **Animation** | Real-time 3D: camera fly-throughs, characters that walk, run, jump, wave, cheer, sit and sleep (all procedural), jumping jacks and arm circles, 3D talking mouths that follow the real loudness of the voice, food flying in arcs, flipping 3D cards, time-of-day lighting in Sihat's house, the Sugar Blob changing into Buddy Blob, sparkles, confetti and scene transitions |

### Where the voice comes from (say this in the report)

The narration was generated on our own computer with **Kokoro-82M v1.0**, an open-source text-to-speech
model (Apache 2.0 licence), through the `kokoro-onnx` Python package. Voices: `af_heart` (narrator),
`af_bella` with raised pitch (Sihat), `am_fenrir` with lowered pitch (Sugar Blob) and `am_puck` with raised
pitch (Buddy Blob). Malay words have their own pronunciation in `tools/make_voices.py`.
The model is only needed to make the files. The game itself just plays MP3s.

## Child-friendly UX decisions

- Every instruction is **spoken and shown as text**, so non-readers can play. A speaker button replays the last line.
- **How to play cards:** every game (and the in-level parts: Catch round, Exercise Time, Sugar Storm) opens with a picture card: 3 numbered steps with small animated pictures, the goal, a "watch out" tip, English with Malay, and the narrator reads it aloud. The orange **?** button opens it again at any time, and the game pauses while it is open. Playing the same game again straight away skips the card.
- Big buttons and items (at least 72 px), clear colours, one task per screen.
- Two ways to answer: **drag**, or **tap** (tap a basket, or tap a food and then the plate).
- A moving hand shows how to drag, and the basket or plate section lights up under the food.
- 1 to 3 stars per level. Every child earns the badge, whatever the number of mistakes.
- Gentle feedback: wrong answers give a hint and allow another try. After two misses in level 1 the correct basket glows.
- No body-shaming: the villain is a *Sugar Blob*, not an overweight child. Obesity is explained as "too much body fat makes us tired and sick".
- Safety prompt before exercises ("make sure you have space around you"), plus a Skip button.
- Fixed 1280x720 stage that scales to any laptop, projector or tablet. It works with mouse and touch.
- In 3D, the camera always frames the task; the text, buttons and cards are a flat layer on top so they never get hidden or tilted.

## File structure

```
healthy-hero-adventure/
  index.html              page shell
  css/style.css           layout, animations, print style for the certificate
  js/content.js           ALL text, foods, activities, quiz questions (edit here)
  js/lang.js              the Bahasa Melayu and 中文 version of every line, and Chinese names for the UI
  js/lib/three.min.js     Three.js r160 (3D engine, MIT licence)
  js/world3d.js           3D engine helpers: renderer, camera, lights, tapping and dragging in 3D,
                          characters, Sugar Blob, food coins, labels, props, effects
  js/sets3d.js            the 3D places: village, market, kitchen, park, house, Candy Hill, arcade, canteen
  js/sarawak3d.js         Sarawak pieces: longhouse, pua kumbu, hornbills, cat statue, river, tambang,
                          Santubong, orangutan, sape, and the stadium, lab and school
  js/art.js               SVG vector art (food, activities, badges), used as textures on 3D objects
  js/audio.js             narration, music and sound effects
  js/game.js              scenes, drag-and-drop, game logic, saving progress, the auto-play demos
  js/lipsync.js           made by tools/make_lipsync.py
  js/music-data.js        made by tools/make_music.py (the 3 tracks as text, so a double-clicked page can loop them)
  assets/audio/voice/     266 narration MP3s, one per line (see VOICEOVER_SCRIPT.md)
  assets/audio/bgm_*.mp3  the 3 music tracks
  assets/img/             raster textures
  tools/                  Python scripts that made the voices, lip-sync, music and textures (not needed to play)
  VOICEOVER_SCRIPT.md     every line, its speaker and its file name
```

### Changing a line or using your own voice

1. Edit the line in `js/content.js`.
2. Replace `assets/audio/voice/<id>.mp3` with your own recording, or run
   `python tools/make_voices.py kokoro-v1.0.onnx voices-v1.0.bin <id>`.
3. Run `python tools/make_lipsync.py` so the mouth matches the new recording.

A line without an MP3 is read by the browser's own (robotic) voice.

## Technical notes (useful for the report)

- **Authoring paradigm:** scripting / code-based (HTML5 + CSS3 + JavaScript + WebGL), event-driven and organised as scenes, with no plug-ins or installs.
- **3D:** Three.js r160 (MIT licence). All models are built from simple shapes in code (no model files to download), in a blocky toy-brick style (plastic materials, a stud texture drawn in code). The flat pictures of the characters (subtitle face, cards) are snapshots rendered from the same 3D models, so everything matches. Tapping and dragging in 3D use ray-casting from the pointer into the scene.
- **Size:** about 12 MB in total, mostly audio.
- **Vector (SVG)** for anything that must stay sharp at any size or move; **raster (WebP)** for photographic-style texture, where vectors would be heavy.
- **Narration:** MP3, mono, 64 kbps, 24 kHz. Speech needs less than music, so the 216 files are only about 7 MB. Every line is set to the same loudness, at an average of about 140 words per minute.
- **Music:** MP3, stereo, 96 kbps, 44.1 kHz, decoded by the Web Audio API so the loop has no gap. It is "ducked" (made quieter) while someone is speaking.
- **Responsive delivery:** one fixed stage scaled with CSS `transform`, and Pointer Events for mouse and touch.
- **Performance:** the 3D view is drawn at most at 2x pixel ratio, shadows only from one light, and materials are shared. Test on the slowest device you will present on.

## Still to do by the team

1. **Listen to all the lines once** and check that names and Malay words sound right to you.
2. **Photos:** the brief asks for high-resolution raster assets. The textures are raster, but your own photo of a real healthy plate (WebP or JPG) would show this much more clearly.
3. **(Optional) Video:** a short real-life exercise demo clip (MP4, H.264, 720p) could play after the Park level.
4. Put your team names on the title screen if your lecturer wants them (the `credit` line in `js/game.js`).
5. Check your course's rules on AI-generated material and credit it in the report.
6. Test with real children aged 7 to 9 if you can, and note what you changed.
7. Try the 3D version on the computer or tablet you will present with; old devices without WebGL show a message instead of the game.

## Content sources to cite

- Ministry of Health Malaysia (KKM): Malaysian Healthy Plate / *Suku-Suku Separuh* (half fruits and vegetables, a quarter carbohydrates, a quarter protein, plain water).
- World Health Organization: children aged 5 to 17 should do at least 60 minutes of moderate-to-vigorous physical activity per day.
- American Academy of Sleep Medicine (consensus statement, 2016): children aged 6 to 12 need 9 to 12 hours of sleep per 24 hours.
- Eating while watching TV is linked with eating more and with higher obesity risk in children (cite a review you choose, for example on distracted eating).
- Sugar content of a 330 ml can of regular soft drink: about 35 g, roughly 8 to 9 teaspoons (check the label of the drink you use as an example).
- Daily limit used in Sugar Detective: children should have less than 25 g (about 6 teaspoons) of added sugar a day (American Heart Association scientific statement, Vos et al., *Circulation*, 2017; WHO sugars guideline, 2015, recommends under 10% of energy and ideally under 5%).
- **The sugar numbers in Sugar Detective (`window.SUGAR` in `js/content.js`) are rounded estimates for teaching.** Check them against real labels of drinks sold in Malaysia before you hand in, and change any number there if needed. Canteen prices (`window.CANTEEN`) are typical, not official.

## Version 22 additions
- **Tidy map screen:** Home, Menu, Coins and Ride are four round buttons of the same size and spacing (top left). The mini-map is at the top right. Captions and "Hear it again" moved into **Menu → Settings**.
- **Mini-map v2:** animated sea, beach, roads, place icons and a red arrow for Sihat. Tap it to open the **big Island Map** with names and a list; tap a place to walk there.
- **Two-lane ring road:** cars drive in their own lane and wait behind the car in front, so they never overlap.
- **Bigger island with nature zones:** a sandy beach all round, **Hero Hill** (waterfall, hiking trail, flag), the **Rainforest** (tall trees, mushrooms, an orangutan) and the **Beach** (umbrellas, sand castle, crabs). Tap the hill, forest sign or sand castle for a health tip.
- **New mini-game – Beach Volleyball:** stand on the red ring to hit the ball back and keep the rally going for 75 seconds. The hot sun drains your water bar: walk over plain water (or watermelon) to drink; sweet drinks make Sihat slow and thirsty. Includes a how-to card, a demo, voice lines and EN/BM/中文 text.

## Version 24 additions
- **How-to cards always fit the screen.** With three languages on, the card scrolls and the "Let's play" button stays at the bottom, so it can always be pressed.
- **New Hero Run Stadium:** an oval running track with lanes, a football field, a grandstand with seats, a roof, cheering fans, a scoreboard, floodlights and a finish arch.
- **A themed zone for every place:** Market (fruit crates), Kitchen (vegetable garden), Park (soft floor, swings, see-saw), Longhouse (tajau jars, bamboo), Arcade (flashing lights), Sugar Lab (giant sugar cubes and a "6 teaspoons a day" sign), School (flag pole, basketball hoop, bike rack), Beach (sand court).
- The Kitchen plate sign no longer sticks into the roof, and the orangutan lives in the Rainforest instead of the Park.

## Version 28 additions
- **One language at a time, English first.** The game starts in English only. The language button switches EN → EN+BM+中文 → BM → 中文; in BM or 中文 mode the English words are hidden and the chosen language becomes the main text (cards, buttons, 3D signs, subtitles). The voice stays in English.
- **More vehicles:** cars with bumpers, mirrors and lights, a yellow school bus and a fruit delivery truck on the two-lane ring road; a fishing boat, a sailboat and a long wooden river boat sail round the island with a white wake.
- **Vehicle sounds:** each car and boat has its own engine hum (boats also have a water splash) that gets louder as Sihat comes near. Cars honk when Sihat steps on the road, and boats sound their horn when Sihat is on the beach. All sounds are made in the browser with the Web Audio API (no sound files).

## Version 29: Healthy Obby removed
The Healthy Obby obstacle course was taken out because it was mostly a jumping game with little to teach about healthy eating or activity. Its map place, arcade cabinet, how-to card, demo, voice lines and translations are gone; **Beach Volleyball** now has the fourth cabinet in the Hero Arcade.

## Version 31: Sugar Blob Battle v3
- **Clear food rules:** a key on screen says *Healthy food = ammo*, *Junk food = the Sugar Blob gets stronger*. Healthy food has a green ring and adds "+1 shot"; junk food has a red ring, is never loaded into the blaster, flies to the Blob (+5 HP) and makes Sihat sticky (sugar) or slippery (oil). The FIRE button glows when there is ammo; the empty blaster blinks.
- **Three phases** (marks on the health bar at 66% and 33%, a question between phases):
  1. **Normal** – purple Blob, lots of healthy food.
  2. **Angry** – the Blob turns red, grows candy horns, throws two bombs at a time and sends candy minions.
  3. **Split** – two mini blobs (blue and orange) break off, circle the Blob and throw bombs; the Blob takes only a third of the damage until both minis are popped.
- **Less healthy food each phase** (22% → 34% → 46% junk, slower spawns), but each healthy shot now does 6 damage (5 in Hard mode), so the fight is about 17 good shots plus the minis instead of 25–34.

## Version 33: Buddy, energy hearts, one island
- **Hero Run:** when the energy bar is empty you lose 1 heart and the bar refills to 60%. The run only ends when all 3 hearts are gone.
- **Create Your Hero:** the "My world" (state theme) choice and the free pet were removed. Pets are bought with coins in the Hero Shop.
- **One world:** the island is now called **Healthy Hero Island** (welcome sign on the map).
- **Buddy the helper:** a small friend in the corner of Market Sort, Hero Run, Sugar Detective, Canteen Challenge, Beach Volleyball and the Sugar Blob Battle. Buddy gives a health tip at the start, cheers on combos (gold bubble), gives a tip after a mistake (red bubble), and gives another tip when tapped. Each pop-up has a small spark animation.

## Version 40: harder, faster mini-games for ages 7–9, and 3-star goals
- **3-star goals in every game.** Each game lists 3 goals on the results card, and each goal met is one star. Stars add up and unlock rewards in the Hero Shop: Star Shirt (6★), Galaxy Cape (12★), Rainbow Cape (20★) and the Mini Buddy pet (26★). The Arcade cabinets show each game's stars.
- **Market Sort Rush (Level 1).** Food rides a conveyor belt that speeds up. Sort the front food with ←/A, →/D, the big pads or a tap on a basket. 5 in a row = x2 points, 10 in a row = x3. Food that reaches the red line falls off. The last 5 foods are a RUSH. 18 foods.
- **Sugar Detective.** The first case starts at once, with a timer for everyone (10 s; 7 s in Hard) and a speed bonus. Sugar cubes pour in faster. 3 right in a row = ON FIRE (glowing HUD, flames). After 14 cases comes the **BIG CASE**: which of 3 mystery drinks has the MOST sugar?
- **Hero Run.** Three stages: **Park → City (300 m) → Beach (700 m)**, each with its own scenery and sky. In the city the **Sugar Blob** runs ahead, throwing junk food; eat 10 healthy foods to catch it. At the beach the hot sun drains energy faster, but there is more water. Missions card: reach the Beach, catch the Blob, eat 25 healthy foods.
- **Exercise Time (Level 3).** Now a rhythm game: notes fall down 3 lanes in time with the beat (100 BPM; 112 in Hard) while the crew does each move. Tap the pads or press A / W / D: PERFECT, GOOD or MISS, with a combo.
- Canteen Challenge and Beach Volleyball got 3-star goals too.

## Version 41–53: bigger island, festivals, sea animals, horns, talking NPCs, volleyball rounds
- **Bigger map with zones.** The island is larger, with four marked districts (Market Town, School Zone, Sports Zone, Kampung), each with its own coloured ground and arch sign. **Turtle Island** (Pulau Penyu) is a new island joined by a bridge; Beach Volleyball moved there. The mini-map shows the districts and both islands.
- **Water and animals.** New moving water with ripples, a lagoon and foam around the shores. Dolphins jump, a whale spouts far out at sea, fish leap, sea turtles swim, and seagulls circle the beaches (they fly up when they get near the camera). Chickens and a kerbau (water buffalo) live in the Kampung and rabbits hop near Hero Hill. Tap any animal for a short fact.
- **Malaysian festival themes** (Menu → Festival): Chinese New Year, Hari Raya, Deepavali, Gawai, Christmas and Merdeka. Each one decorates the roads (lanterns, pelita, diya, paddy, small trees, flags), adds a centrepiece (lion dance, giant ketupat, kolam, ranyai, Christmas tree, big flag), fireworks, a greeting card with a healthy tip, and **its own original theme song** (made with `tools/make_fest_music.py`, no third-party music).
- **Horns.** Each vehicle has its own horn sound (bus two-tone, truck air horn, scooter "meep", car beep-beep), made with the Web Audio API and panned left or right. Cars honk when Sihat blocks the road. When Sihat rides, a horn button (or the H key) rings the bike bell or sounds the ride's horn, and people nearby wave.
- **Smoother clicking.** Tapping only checks things that can be tapped (not all 6,000 3D parts), and hover checks are limited, so the map no longer stutters. Sihat slides around trees and stalls instead of getting stuck, and stops if blocked. In the rainforest, trees between the camera and Sihat turn see-through.
- **Settings sliders.** Music, sound effects and voices each have a volume slider next to the ON/OFF button, plus a screen brightness slider. They are saved.
- **Talking NPCs.** Six island kids (Mei, Ravi, Nurul, Arif, Dayang, Kavitha) each have three recorded lines with feeling (happy, proud, worried, excited). A speech bubble shows their name, an emoji and the words typing out; their mouth moves with the voice, they nod, tilt or shake their head and move their arms, and they turn to face Sihat. They wave when Sihat walks past.
- **Beach Volleyball: 3 rounds of 30 seconds.** Round 1 is 1 vs 1. In round 2 the other team gets a second player and Sihat gets a teammate: her passes (blue ring) set up a **SPIKE** for +25 points. Round 3 has three opponents and a faster ball. Kids watch from the side and cheer. Goals: play all 3 rounds with a heart left, keep a rally of 8, drink plain water 3 times and no sweet drinks.
- **Results card fits the screen.** Games with goals use a wide two-column results card, so the Again / Map buttons are always visible.
- **Exercise Time:** when you miss, the crew stops one by one ("Oops!") and comes back in when you hit the beat again. **Market Sort:** the belt sometimes speeds up (TURBO) or slows down (SLOW-MO).

## Version 54–56: real ground materials, a new beach court, no more green wall
- **Better grass.** The island grass is now a detailed texture (many shades of green, little blades, tiny flowers) with about 2,600 small 3D grass tufts drawn in one batch, plus big soft light and dark patches so the field never looks flat.
- **Different ground in each area.** Market Town has red brick paving, the School Zone has concrete tiles, the Sports Zone has striped turf, the Kampung has a dirt yard with pebbles, the town square has cobblestones, the footpaths are concrete paving, and the beach has sand with wind ripples and darker wet sand at the water. Each place's own pad uses a matching floor (rubber tiles at the park, tiles at the Sugar Lab, turf at the school field). All textures are drawn in code, so there are no image files.
- **Green wall fixed.** The far mountains used to stand on the north beach of the bigger island and filled the screen there. They are now far out at sea as soft, hazy peaks. Hero Hill turns see-through when it is between the camera and Sihat.
- **New Beach Volleyball court** (game and Turtle Island on the map): a real see-through net with a blue top band, padded posts and red-and-white antennae, blue tape lines with corner cones, a referee on a tall chair, wooden bleachers, a *Plain Water* station, a lifeguard tower, flag bunting, surfboards, towels, beach balls, shells, waves washing on wet sand, a sailing boat, seagulls and a far island.

## Version 57: a new island shape with a lake, a river and mountains
- **Not a circle any more.** The island now has a real coastline with headlands and bays. Most of the coast is rocky cliffs (purple-grey rock layers with boulders in the water); the south-east is a wide sandy beach that slopes into light shallow water with white foam.
- **Hero Lake in the middle** (Tasik Wira): a blue lake with ripples, lily pads and a fountain, a sandy edge, and a paved path with lamps all round it. Every path to a place starts at the lake path.
- **A river** runs from the lake to the north-east coast and falls into the sea as a **waterfall** with splashes. There are two bridges: one on the lake path and one on the ring road. Sihat walks round the lake and crosses the river only on a bridge (the route is found automatically).
- **Mountains** with snowy tops stand along the north coast on both sides of Hero Hill. The rainforest is in the west, the beach in the south.
- **Town Square** (cat statue, fountains, stalls, festival lights and lion dance) moved to the south shore of the lake, with a path down to the beach.
- **Candy Island** is now off the north-west coast and **Turtle Island** off the east coast. The ring road, cars, people, boats, fish, crabs and palms all follow the new coast. The island is a little smaller than before (about 85 units from the middle instead of 96).
- The mini-map and the big map show the new coast, cliffs and beach, the lake and its path, the river and waterfall, the mountains and the Town Square.

## Version 58–60: new voices, beach life, day and night, boats and camera control
- **Six different NPC voices.** Every island kid now has a voice of their own: each one mixes two open Kokoro voices, has its own speed and pitch, and a small room echo so it sounds less like a computer. Mei and Arif have a British accent, Ravi has the lowest voice and Kavitha the highest.
- **Beach life.** About 10 crabs walk sideways on the sand and run into the sea when Sihat comes close (they come back a few seconds later). There are also starfish, shells, hermit crabs, jellyfish in the shallow water, an octopus and a turtle nest where baby turtles crawl to the sea. Tap any animal for a fun fact card in English or Malay.
- **Day and night.** The new sun/moon button (top left) switches **Day → Night → Auto**. Auto follows the real clock (night from 7 pm to 7 am). At night the sky turns dark blue with stars and a moon, lamps and the town square glow, cars and buses turn on their headlights, and fireflies fly around Sihat. The choice is saved.
- **Seven boats + a swan boat.** A kayak, a colourful Malaysian perahu, a fishing boat, a longboat, a speedboat, a sailing boat and a ferry with waving passengers sail along the beach, each in its own lane. A swan pedal boat goes round Hero Lake. Tap a boat: it blows its own horn (deep ferry horn, speedboat beeps, ship's bell, splash, squeak), jumps on the waves and shows a fact card.
- **Zoom and turn the camera.** Pinch with two fingers (or use the mouse wheel, or the **+ / −** buttons) to zoom in and out. Twist two fingers, or use the **⟲ / ⟳** buttons or the **Q / E** keys, to turn the camera round Sihat. **N** goes back to the normal view. Arrow keys / WASD always walk "away from the camera", and the mini-map shows a light cone for where the camera looks. The zoom level is saved.

## Version 61–62: a tidier island, prettier water and trees, smoother play, less reading
- **Places spread out.** The town is no longer squeezed round the lake. Market Town (market + Hero Arcade) is in the west, outside the ring road; the Kampung (longhouse + kitchen) is in the south-east; the Park is on its own in the east; the School and Sports zones sit north of the lake. Every zone is an oval with a low kerb, and the places inside it always fit inside it.
- **Decorations in every zone.** Market Town: hawker tables with umbrellas, fruit carts, a giant watermelon, lanterns and fruit crates. School Zone: a slide, a bike rack, flower beds and a giant book and pencil. Sports Zone: cones, a water station and benches. Kampung: a well, a coconut palm, a clothesline, firewood and a padi plot (with the hens and the buffalo).
- **Smooth paths.** Every path is now one smooth curved ribbon whose paving lines up with the lake path, so joins are seamless; paths widen gently where they meet the lake path, and zebra crossings mark where they cross the ring road.
- **Sand paths instead of bridges.** Candy Island and Turtle Island are joined to the beach by a curved bar of sand (like at low tide): wide at both ends, narrow in the middle, with waves and foam on both sides, shells and a starfish.
- **Real waves.** The sea moves up and down, with sun glints and white tops on the waves; it is light turquoise near the land and deep blue further out. White waves roll onto the sandy beaches and wash back out.
- **A prettier lake.** Deep blue in the middle and light at the edge, a sandy shore with a ring of pebbles, reeds and cattails, a three-tier stone fountain with arcs of falling water and rings where the water lands, and stones along the river (the river now joins the lake with no sandy notch).
- **Better trees.** Round leafy trees made of soft puffs, pine trees, pink blossom trees, fruit trees with mangoes and rambutans, palms with curved trunks, drooping fronds and coconuts, bushes with little flowers, and tall rainforest trees with roots and hanging vines.
- **Night headlights** are now a soft cone of light on the road that fades out, instead of a flat yellow box.
- **Smoother.** Everything on the map that never moves is joined into a few hundred big pieces a few seconds after the map opens (about 5,500 parts become about 540), and shadows are only worked out near the camera. On the test computer the map went from about 10 frames a second to about 60.
- **New fact card.** Tapping a boat or a beach animal shows a "Did you know?" card with a bouncing icon, sparkles and a little timer bar; tap it to close it early.
- **Same buttons everywhere.** The three "How to play" buttons (sound, Watch demo, Let's play) are now one family: same height, corners, outline and shadow. The **Ring!** / **Honk!** button is the same round white button as the others, with the bell in the middle.
- **Less reading during games.** The instruction bars inside the games are gone (the How to play card already explains), long pop-up messages became short ones with emoji, and Buddy only gives tips when you tap him.
- **Thirsty = tired (Beach Volleyball).** When the Water bar gets low, Sihat slows down, bends over, pants, sweats and stops to wipe the forehead; the Water bar glows red. A drink of water perks Sihat up again.
- **No quiz in the Sugar Blob battle.** At each new phase a surprise gift box drops, shakes and bursts open with a random power-up: fruit rain, super speed, triple shot or a water shield.
- **Sihat's Healthy Day is now a bubble game.** For each time of day, bubbles with healthy and junk choices float up: pop 3 healthy ones to move on (no question cards).
- **Real 3D food and drinks.** All 25 foods and drinks (apple, banana, broccoli, carrot, rice, bread, fish, egg, water, watermelon, milk, midin, dabai, pansuh, kek lapis, soda, bubble tea, teh tarik, packet juice, chocolate milk, donut, chips, ice cream, lollipop, fried chicken) are little 3D models that bob and turn, with a green or red ring under them, instead of flat round stickers.
- **Pick your background music** (Menu → Settings → Background music): Auto (changes with the place), Sunny Island, Let's Move!, Hero Battle, three new songs (**Ocean Breeze**, **Kampung Morning**, **Rainforest Walk**, made by `tools/make_extra_music.py`) or any of the six festival songs. New songs load only when picked.

## Version 64: places spread round the whole island
- **Not everything in the middle any more.** Only the Sports Zone (stadium) and the Town Square stay inside the ring road. The **School Zone** (Sugar Detective Lab + School Canteen) moved out to the big empty field in the east, the **Park** to the south-west, **Market Town** sits in the west and the **Kampung** in the south, so every side of the island has something to visit.
- **One zone, one look.** Inside a zone, each place now stands on a circle of the zone's own ground (brick in Market Town, tiles in the School Zone, turf in the Sports Zone, a dirt yard in the Kampung) with the zone's own edge colour, and every circle fits inside the zone's big oval.
- **Brighter sand paths.** The sand paths to Candy Island and Turtle Island are wider, flatter and almost white, like a real sandbar at low tide; the mini-map and the big map draw them as sand (no more bridge lines).
- **Map names never cover each other.** On the big map, each zone name finds a free spot next to its zone.
- **No wrong turns.** When Sihat walks to a place on the map, passing another place's ring on the way no longer opens that other place.
- The Park's tree no longer stands on top of the swings.

## Version 65: fixes
- **Sihat's body no longer gets left behind.** A few seconds after the map opens, the game joins all still things into big pieces so the map runs smoothly. If Sihat was sitting still on the bicycle at that moment, the body and the bicycle were joined into the scenery, and only the pedalling legs rode away. Characters, pets and the Sugar Blob are now never joined.
- **Zone edges stay off the road.** The Sports Zone moved a little closer to the lake (its green edge used to lie across the ring road, and its stands were close to the river), and the Kampung moved a little east and got a narrower yard, so it no longer touches the ring road either.

## Version 66: fix
- **The map no longer freezes for a new player.** A few seconds after the map opened, joining the still things together also joined the parts of the bouncing "go here" arrow, and the arrow's animation then stopped the whole picture. It only happened while a story stop was still unplayed, so a finished save never showed it. Checked with a brand-new save: the map keeps running, and every game opens with no errors.

## Version 67: captions
- **Captions no longer cover the buttons.** In Market, the final battle, Beach Volleyball and Exercise Time the caption now sits between (or beside) the big buttons. In Sugar Detective the question moved up. The Shop, Hero Book, Arcade and Create Your Hero pages got the same care, and the walking tip on the map hides while a caption is open.
- **Shorter captions.** A long line is shown one or two sentences at a time, in step with the voice, in English, Bahasa Melayu and Chinese.
- **Longhouse bubbles** now appear above the caption instead of floating up behind it.
- **Hero Book**: all three rows of stickers fit inside the page.
- **Kitchen**: the chef timer moved beside the Home button, so it no longer hides the "½ Fruits & Vegetables" label.
- Checked with a script that steps through the opening caption of every screen (English, BM, Chinese and all three together at computer size; English and all three on a phone-size touch screen for the games).

## Version 68: narration
- **Create Your Hero** no longer promises a free pet. The narrator now says to earn coins in the games and buy a pet in the Hero Shop, which matches the screen. Recorded again with the same narrator voice; the Bahasa Melayu and Chinese captions and the mouth data (`js/lipsync.js`) were updated too.
