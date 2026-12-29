/* =========================================================
   Healthy Hero Adventure - CONTENT
   All words, foods, activities and quiz questions live here.
   Edit this file to change what the game says.

   Narration: every line below has an id (e.g. "intro1").
   Its recording is      assets/audio/voice/<id>.mp3
   If you change a line, make its recording again (see README).
   Without a recording the browser's robot voice reads it.
   ========================================================= */

window.LINES = {
  /* ---------- Story ---------- */
  intro1: "Welcome to Kampung Ceria, in Kuching, Sarawak! This is Sihat. Sihat loves to run, play and eat healthy food.",
  sihat_hi: "Hi! I'm Sihat! Come and play with us!",
  intro2: "Oh no! The Sugar Blob is here! It gives everyone lots of sweets and fizzy drinks, and it wants them to sit all day.",
  intro3: "When we eat too much sweet and oily food, and we do not move enough, our body keeps too much fat. This is called obesity. It can make us feel tired and sick.",
  intro4: "But we can stop it! Help Sihat win four badges. Then we can face the Sugar Blob. Are you ready, Healthy Hero?",

  /* ---------- Map ---------- */
  map0: "Tap the Market to start your adventure!",
  map1: "Great job! Now tap the Kitchen.",
  map2: "Super! Now tap the Park to move your body.",
  map3: "Well done! Now go to the Longhouse, Sihat's home, to learn healthy habits.",
  map4: "You have four badges! Now tap Candy Hill to face the Sugar Blob!",
  map5: "You saved Kampung Ceria! Tap the certificate button to get your certificate.",
  map_locked: "This place is still locked. Go to the bouncing place first!",

  /* ---------- Level 1: Everyday or Sometimes? ---------- */
  l1_intro: "Welcome to the market! Everyday foods help us grow strong. Sometimes foods are yummy treats, but we should only eat a little. Sort each food into the right basket before it falls off the belt!",
  l1_hint: "Hmm, think again! Can we eat this every day?",
  l1_hint2: "Look! The glowing basket is the right one.",
  l1_done: "Well done! You know your everyday foods and your sometimes foods!",

  name_apple: "An apple! Which basket?",
  name_broccoli: "Broccoli! Which basket?",
  name_fish: "A yummy fish! Where does it go?",
  name_water: "Plain water! Where does it go?",
  name_lollipop: "A lollipop! Which basket?",
  name_soda: "A fizzy drink! Where does it go?",
  name_friedChicken: "Fried chicken! Which basket?",
  name_donut: "A donut! Where does it go?",
  name_carrot: "A carrot! Which basket?",
  name_banana: "A banana! Where does it go?",
  name_egg: "An egg! Which basket?",
  name_milk: "A glass of plain milk! Where does it go?",
  name_watermelon: "Watermelon! Which basket?",
  name_rice: "A bowl of rice! Where does it go?",
  name_chips: "Potato chips! Which basket?",
  name_iceCream: "Ice cream! Where does it go?",
  name_tehTarik: "Teh tarik! Which basket?",

  fact_apple: "Yes! Fruits give you vitamins to keep you strong.",
  fact_broccoli: "Yes! Vegetables help your body grow and fight germs.",
  fact_fish: "Yes! Fish has protein to build strong muscles.",
  fact_water: "Yes! Plain water is the best drink for your body.",
  fact_lollipop: "Right! Lollipops have lots of sugar. Too many are bad for your teeth.",
  fact_soda: "Right! Fizzy drinks have lots of sugar. Drink them only sometimes.",
  fact_friedChicken: "Right! Fried food has lots of oil. Eat it only sometimes.",
  fact_donut: "Right! Donuts are sweet and oily. They are a sometimes treat.",
  fact_carrot: "Yes! Carrots help keep your eyes healthy.",
  fact_banana: "Yes! Bananas give you energy to play.",
  fact_egg: "Yes! Eggs have protein to help you grow.",
  fact_milk: "Yes! Plain milk has calcium for strong bones and teeth.",
  fact_watermelon: "Yes! Watermelon is a juicy fruit, full of water and vitamins.",
  fact_rice: "Yes! Rice gives you energy. It fills one quarter of your plate.",
  fact_chips: "Right! Chips have lots of salt and oil. Eat them only sometimes.",
  name_midin: "Midin! A jungle fern from Sarawak. Which basket?",
  name_dabai: "Dabai! A little purple fruit from Sarawak. Which basket?",
  name_pansuh: "Manok pansuh! Chicken cooked in bamboo. Which basket?",
  name_kekLapis: "Kek lapis Sarawak! A colourful layer cake. Which basket?",
  name_juiceBox: "A packet of fruit juice. Careful! Which basket?",
  name_chocMilk: "Chocolate milk. Hmm, which basket?",
  name_bubbleTea: "Bubble tea! Which basket?",
  fact_midin: "Yes! Midin is a crunchy green vegetable from Sarawak. Vegetables are everyday food!",
  fact_dabai: "Yes! Dabai is a Sarawak fruit with good oils and vitamins. Fruit is everyday food!",
  fact_pansuh: "Yes! Manok pansuh is chicken cooked in bamboo, not fried in oil. It helps you grow!",
  fact_kekLapis: "Right! Kek lapis is very sweet, with lots of sugar and butter. It is a sometimes treat for festivals.",
  fact_juiceBox: "Right! Packet juice has lots of added sugar. Eat a real fruit instead!",
  fact_chocMilk: "Right! Chocolate milk has added sugar. Plain milk is the everyday drink.",
  fact_bubbleTea: "Right! One bubble tea can have more than ten teaspoons of sugar. Only sometimes!",
  l1_time: "Time is up for that one! Think fast: can we eat it every day?",
  fact_iceCream: "Right! Ice cream has lots of sugar. It is a sometimes treat.",
  fact_tehTarik: "Right! Teh tarik has lots of sugar and sweet milk. Drink it only sometimes.",

  /* ---------- Level 2: Suku-Suku Separuh plate ---------- */
  l2_intro: "Welcome to the kitchen! Let's make a Suku-Suku Separuh plate. Fruits and vegetables go on half of the plate. Rice or bread goes on one quarter. Fish or egg goes on the other quarter. Drag the food onto the plate!",
  l2ok_veg: "Yes! Fruits and vegetables fill half of the plate.",
  l2ok_carb: "Yes! Rice and bread give you energy.",
  l2ok_prot: "Yes! Fish and eggs help you grow strong.",
  l2no_veg: "Oops! This is a fruit or vegetable. Put it on the green half of the plate.",
  l2no_carb: "Oops! This is an energy food. Put it on the yellow quarter.",
  l2no_prot: "Oops! This is a growing food. Put it on the pink quarter.",
  l2_treat: "That is a sometimes treat. It does not go on our healthy plate!",
  l2_drink: "Your plate looks great! Now choose a drink for your meal.",
  l2_drink_wrong: "That drink has lots of sugar. Try another one!",
  l2_drink_ok: "Yes! Plain water is the best drink.",
  l2_done: "Suku-Suku Separuh! Half fruits and vegetables, a quarter rice or bread, a quarter fish or egg, and a glass of plain water. That is the Malaysian Healthy Plate!",

  /* ---------- Level 3: Move It! ---------- */
  l3_intro: "Welcome to the park! Our bodies love to move. Find the four activities that make your body move. Be careful, every wrong tap costs a star!",
  act_takraw: "Yes! Sepak takraw is a Malaysian game. You kick the rattan ball over the net!",
  act_football: "Yes! Playing football makes your body move!",
  act_bicycle: "Yes! Riding a bicycle makes your legs strong!",
  act_rope: "Yes! Skipping rope makes your heart strong!",
  act_tv: "Watching TV is fun, but your body is not moving. Find another one!",
  act_phone: "Phone games are fun, but your body is sitting still. Find another one!",
  act_sofa: "Lying on the sofa is resting, not moving. Find another one!",
  act_badminton: "Yes! Badminton makes your arms and legs strong!",
  act_swim: "Yes! Swimming moves your whole body!",
  act_console: "Video games are fun, but your body is sitting still. Find another one!",
  l3_partb: "Now let's exercise together! Make sure you have space around you. Stand up, and copy me!",
  ex_jack: "Jumping jacks! Jump and put your arms up high. Ready? Go!",
  ex_run: "Run on the spot! Lift your knees up. Ready? Go!",
  ex_circle: "Arm circles! Make big circles with your arms. Ready? Go!",
  ex_hornbill: "Hornbill wings! This is like the ngajat dance from Sarawak. Spread your arms wide and flap like a hornbill. Ready? Go!",
  ex_beat: "Watch the notes fall. Tap the pad when a note touches the white line. Keep moving with the beat!",
  ex_good: "Great job! You are so strong!",
  l3_done: "Amazing! Children should move and play for at least sixty minutes every day. You can run, jump, ride a bicycle, swim, or play with friends!",

  /* ---------- Level 4: Sihat's Healthy Day ---------- */
  l4_intro: "Welcome to Sihat's home, a longhouse in Sarawak! Let's spend a whole day with Sihat. At each time of day, help Sihat make a healthy choice!",
  l4_morning: "Good morning! Sihat is getting ready for school. What should Sihat do first?",
  l4_morning_ok: "Yes! Breakfast gives me energy to learn and play all morning!",
  l4_morning_no: "Oh no! Without breakfast, I will feel hungry and tired at school. Try again!",
  l4_recess: "It's recess time! Which snack should Sihat eat?",
  l4_recess_ok: "Yes! A banana is a healthy snack that keeps me full.",
  l4_recess_no: "Chips have lots of salt and oil. They are a sometimes snack. Try again!",
  l4_after: "School is over! What should Sihat do this afternoon?",
  l4_after_ok: "Yes! Playing outside makes my body strong. Let's play badminton!",
  l4_after_no: "Video games all day keep my body sitting still. Try again!",
  l4_lunch: "It's lunch time at school. Sihat is thirsty. Which drink should Sihat choose?",
  l4_lunch_ok: "Yes! Plain water cools my body, with no sugar at all!",
  l4_lunch_no: "That drink has lots of hidden sugar. Try again!",
  l4_dinner: "It's dinner time. How should Sihat eat dinner?",
  l4_dinner_ok: "Yes! When I eat slowly at the table, I can feel when my tummy is full.",
  l4_dinner_no: "When we eat in front of the TV, we may eat too much without noticing. Try again!",
  l4_bed: "It's nine o'clock at night. What should Sihat do now?",
  l4_bed_ok: "Yes! Children need nine to twelve hours of sleep every night. Good night!",
  l4_bed_no: "Screens in bed keep us awake, and our body needs sleep to grow. Try again!",
  l4_done: "What a healthy day! Breakfast in the morning, a healthy snack, plain water, lots of play, dinner with family, and a good night's sleep!",

  /* ---------- Final: Sugar Blob quiz ---------- */
  boss_intro: "Battle time! Walk over healthy food to load your food blaster, then fire at the Sugar Blob. Every shot paints the hill green. Do not pick up junk food, it makes the Sugar Blob stronger!",
  create_intro: "Create your own hero! Choose a boy or a girl, your skin, your hair and your clothes. Earn coins in the games, and buy a pet in the Hero Shop!",
  boss_junk: "Oh no! You fed the Sugar Blob junk food, and now it is stronger. Only shoot healthy food!",
  boss_shield: "The Sugar Blob is hiding in a sugar shield! Answer the question to break it.",
  boss_helper: "A friend is here to help! Healthy friends make us stronger.",
  boss_tired: "Sihat is tired! Take a deep breath. Stay away from the pink sugar circles, and try again.",
  blob_laugh: "Heh heh heh! Sweets all day, and no playing!",
  q1: "Which snack is better for your body?",
  q1_ok: "Yes! Fruit is a great snack. It has vitamins to keep you strong.",
  q1_no: "Lollipops have lots of sugar. Try again!",
  q2: "You are thirsty after playing. What is the best drink?",
  q2_ok: "Correct! Plain water is the best. One can of fizzy drink can have about eight teaspoons of sugar!",
  q2_no: "That drink has lots of sugar. Try again!",
  q3: "Which food fills half of the healthy plate?",
  q3_ok: "Correct! Fruits and vegetables fill half of the Suku-Suku Separuh plate.",
  q3_no: "Not this one. Remember the biggest part of the plate. Try again!",
  q4: "How long should children move and play every day?",
  q4_ok: "Yes! At least sixty minutes every day keeps your body strong and happy.",
  q4_no: "Five minutes is too short! Try again.",
  q5: "Which one keeps your body active and strong?",
  q5_ok: "That's right! Playing football makes your heart and muscles strong.",
  q5_no: "Watching TV is sitting still. Try again!",
  q6: "What should you eat before you go to school?",
  q6_ok: "Yes! Breakfast gives you energy to learn and play.",
  q6_no: "An empty tummy makes us tired at school. Try again!",
  q7: "Which one is an everyday snack?",
  q7_ok: "Correct! Fruit like bananas make a great everyday snack.",
  q7_no: "That snack has lots of sugar, salt or oil. Try again!",
  q8: "How much of the healthy plate is rice or bread?",
  q8_ok: "Correct! Rice or bread fills one quarter of the plate.",
  q8_no: "Half of the plate is for fruits and vegetables. Try again!",
  q9: "What helps your body rest and grow at night?",
  q9_ok: "Yes! Going to sleep early helps your body rest and grow.",
  q9_no: "Screens keep us awake at night. Try again!",
  q10: "Which is a fun way to move your body?",
  q10_ok: "That's right! Badminton is a fun way to move your body.",
  q10_no: "Video games keep us sitting still. Try again!",
  q11: "Which Sarawak food is an everyday food?",
  q11_ok: "Yes! Midin is a green vegetable. Eat vegetables every day!",
  q11_no: "That one has lots of sugar. Try again!",
  q12: "What is the most added sugar a child should have in one day?",
  q12_ok: "Correct! About six teaspoons a day is the limit for children.",
  q12_no: "That is far too much sugar! Try again.",
  q13: "Which drink has the most sugar?",
  q13_ok: "Correct! A bubble tea can have more than ten teaspoons of sugar!",
  q13_no: "This one has little or no added sugar. Try again!",
  q14: "Your friends are playing after school. What should you do?",
  q14_ok: "Yes! Sepak takraw with friends makes your body strong.",
  q14_no: "That keeps your body sitting still. Try again!",
  q15: "Which drink is best every day?",
  q15_ok: "That's right! Plain water every day, with no sugar.",
  q15_no: "That drink has added sugar. Try again!",
  boss_time: "Too slow! The Sugar Blob throws a sweet. Quick, answer now!",
  boss_win: "Hooray! You did it! The Sugar Blob is now Buddy Blob. Buddy wants to eat healthy food and play with everyone!",
  buddy_hi: "Thank you, Healthy Hero! May I have an apple, please?",

  /* ---------- Bonus round, Sugar Storm, Hero Book ---------- */
  catch_intro: "Bonus round! Move the basket to catch the everyday foods. Watch out! Don't catch the sometimes foods. It gets faster and faster!",
  catch_great: "Wow! My basket is full of healthy food. Thank you!",
  catch_good: "Good catching! Everyday foods help me grow strong.",
  blob_storm: "Ha ha ha! Take my sugar storm!",
  storm_intro: "Quick! Tap the sweets to pop them before they reach Sihat!",
  storm_done: "Super! You stopped the sugar storm. The Sugar Blob is getting weaker!",
  storm_ok: "Phew! The sugar storm is over. Let's keep going!",
  book_intro: "This is your Hero Book. Every food and activity you meet becomes a sticker. Tap a sticker to learn about it!",
  book_empty: "This is your Hero Book. Play the games to collect stickers!",
  book_locked: "You have not found this sticker yet. Keep playing!",
  memory_intro: "Memory game! Turn over two cards at a time, and find the pairs.",
  memory_done: "You found all the pairs! What a great memory!",
  book_football: "Playing football. Running after the ball makes your heart and legs strong. It is an active game!",
  book_bicycle: "Riding a bicycle. Pedalling makes your legs strong. Always wear a helmet!",
  book_rope: "Skipping rope. Jumping makes your heart and bones strong.",
  book_badminton: "Playing badminton. Hitting the shuttlecock makes your arms and legs strong.",
  book_swim: "Swimming. It moves your whole body. Always swim with an adult nearby!",
  book_tv: "Watching TV. Your body sits still. Try to watch less, and play more!",
  book_phone: "Phone games. Your body sits still. Put the phone down and go outside to play!",
  book_sofa: "Lying on the sofa. This is resting, not moving. Get up and move!",
  book_takraw: "Sepak takraw. A Malaysian game where you kick a rattan ball over a net. Great for your legs!",
  book_console: "Video games. Your body sits still. Play for a short time only, then go and move!",

  /* ---------- Badges & certificate ---------- */
  badge_food: "Hooray! You won the Food Smart badge!",
  badge_plate: "Hooray! You won the Plate Master badge!",
  badge_move: "Hooray! You won the Super Mover badge!",
  badge_home: "Hooray! You won the Healthy Habits badge!",
  badge_boss: "Amazing! You won the Healthy Hero trophy!",
  cert: "Congratulations, Healthy Hero! Type your name, and tap your four promises. Remember: eat smart, drink water, and move every day!"
};

/* Who says each line. Everything not listed here is the narrator.
   The speaker's face appears next to the subtitle and moves its mouth. */
window.speakerOf = function (id) {
  if (id === "blob_laugh" || id === "blob_storm") return "blob";
  if (id === "catch_great" || id === "catch_good") return "sihat";
  if (id === "buddy_hi") return "buddy";
  if (/^npc\d_/.test(id)) return id.slice(0, 4);
  if (/^(sihat_|l1_hint|fact_|l2ok_|l2no_|l2_treat|l2_drink_|act_|l3_partb|ex_|q\d+_(ok|no)$|l4_\w+_(ok|no)$)/.test(id)) return "sihat";
  return "narrator";
};

/* kind:  everyday / sometimes  (Level 1)
   group: veg / carb / prot     (Level 2, Suku-Suku Separuh) */
window.FOODS = {
  apple:        { en: "Apple",          ms: "Epal",           kind: "everyday",  group: "veg"  },
  broccoli:     { en: "Broccoli",       ms: "Brokoli",        kind: "everyday",  group: "veg"  },
  carrot:       { en: "Carrot",         ms: "Lobak Merah",    kind: "everyday",  group: "veg"  },
  banana:       { en: "Banana",         ms: "Pisang",         kind: "everyday",  group: "veg"  },
  rice:         { en: "Rice",           ms: "Nasi",           kind: "everyday",  group: "carb" },
  bread:        { en: "Wholemeal Bread",ms: "Roti Mil Penuh", kind: "everyday",  group: "carb" },
  fish:         { en: "Fish",           ms: "Ikan",           kind: "everyday",  group: "prot" },
  egg:          { en: "Egg",            ms: "Telur",          kind: "everyday",  group: "prot" },
  water:        { en: "Plain Water",    ms: "Air Kosong",     kind: "everyday"  },
  lollipop:     { en: "Lollipop",       ms: "Lolipop",        kind: "sometimes" },
  soda:         { en: "Fizzy Drink",    ms: "Minuman Bergas", kind: "sometimes" },
  friedChicken: { en: "Fried Chicken",  ms: "Ayam Goreng",    kind: "sometimes" },
  donut:        { en: "Donut",          ms: "Donat",          kind: "sometimes" },
  tehTarik:     { en: "Teh Tarik",      ms: "Teh Tarik",      kind: "sometimes" },
  milk:         { en: "Plain Milk",     ms: "Susu Tawar",     kind: "everyday"  },
  watermelon:   { en: "Watermelon",     ms: "Tembikai",       kind: "everyday"  },
  chips:        { en: "Potato Chips",   ms: "Kerepek",        kind: "sometimes" },
  iceCream:     { en: "Ice Cream",      ms: "Aiskrim",        kind: "sometimes" },
  midin:        { en: "Midin",          ms: "Midin",          kind: "everyday",  group: "veg", sarawak: true },
  dabai:        { en: "Dabai",          ms: "Dabai",          kind: "everyday",  group: "veg", sarawak: true },
  pansuh:       { en: "Manok Pansuh",   ms: "Manok Pansuh",   kind: "everyday",  group: "prot", sarawak: true },
  kekLapis:     { en: "Kek Lapis",      ms: "Kek Lapis",      kind: "sometimes", sarawak: true },
  juiceBox:     { en: "Packet Juice",   ms: "Jus Kotak",      kind: "sometimes" },
  chocMilk:     { en: "Chocolate Milk", ms: "Susu Coklat",    kind: "sometimes" },
  bubbleTea:    { en: "Bubble Tea",     ms: "Teh Boba",       kind: "sometimes" }
};

/* Level 1: every game picks 4 everyday and 4 sometimes foods from these, in a new order */
window.L1_POOL = ["apple", "broccoli", "fish", "water", "carrot", "banana", "egg", "milk", "watermelon", "rice", "midin", "dabai", "pansuh",
                  "lollipop", "soda", "friedChicken", "donut", "chips", "iceCream", "tehTarik", "kekLapis", "juiceBox", "chocMilk", "bubbleTea"];
window.L1_EACH = 6;          /* 6 everyday + 6 sometimes foods, at least 2 of them from Sarawak */
window.L1_SECONDS = 9;       /* time for each food before a hint (Hard mode: 6) */

/* Level 2 tray: 8 plate foods + 2 treats that do not belong */
window.L2_TRAY = ["rice", "midin", "pansuh", "donut", "broccoli", "kekLapis", "bread", "chips", "fish", "carrot", "juiceBox", "dabai"];
window.L2_SECONDS = 75;     /* finish the plate in time for full stars */

window.ACTIVITIES = [
  { id: "football", en: "Playing Football",  ms: "Main Bola Sepak", active: true  },
  { id: "tv",       en: "Watching TV",       ms: "Menonton TV",     active: false },
  { id: "bicycle",  en: "Riding a Bicycle",  ms: "Berbasikal",      active: true  },
  { id: "phone",    en: "Phone Games",       ms: "Main Telefon",    active: false },
  { id: "rope",     en: "Skipping Rope",     ms: "Lompat Tali",     active: true  },
  { id: "sofa",     en: "Lying on the Sofa", ms: "Baring di Sofa",  active: false },
  { id: "badminton",en: "Playing Badminton", ms: "Main Badminton",  active: true  },
  { id: "swim",     en: "Swimming",          ms: "Berenang",        active: true  },
  { id: "console",  en: "Video Games",       ms: "Main Video Game", active: false },
  { id: "takraw",  en: "Sepak Takraw",      ms: "Sepak Takraw",    active: true  }
];
window.ACTIVITY_EACH = 4;   /* Level 3 shows 4 active and 4 not active, picked at random */

window.EXERCISES = [
  { id: "jack",   en: "Jumping Jacks",   ms: "Lompat Bintang", anim: "anim-jack"   },
  { id: "run",    en: "Run on the Spot", ms: "Lari Setempat",  anim: "anim-run"    },
  { id: "circle", en: "Arm Circles",     ms: "Pusing Lengan",  anim: "anim-circle" },
  { id: "hornbill", en: "Hornbill Wings", ms: "Kepak Kenyalang", anim: "anim-jack" }
];
window.EXERCISE_SECONDS = 10;

/* Level 4: one healthy choice for each time of day (the options are shown in a random order) */
window.DAY = [
  { id: "morning", time: "7:00 am",  en: "Morning",      ms: "Pagi",             sky: "morning",
    opts: [ { art: "breakfast", en: "Eat breakfast", ms: "Makan sarapan", ok: true }, { art: "skipMeal", en: "Skip breakfast", ms: "Tidak bersarapan" }, { art: "donut", en: "Donut and sweet drink", ms: "Donat dan air manis" } ] },
  { id: "recess",  time: "10:00 am", en: "Recess",       ms: "Waktu Rehat",      sky: "day",
    opts: [ { art: "banana", en: "Banana", ms: "Pisang", ok: true }, { art: "chips", en: "Potato Chips", ms: "Kerepek" }, { art: "chocBar", en: "Chocolate bar", ms: "Coklat" } ] },
  { id: "lunch",   time: "1:00 pm",  en: "Lunch",        ms: "Makan Tengah Hari", sky: "day",
    opts: [ { art: "water", en: "Plain water", ms: "Air kosong", ok: true }, { art: "bubbleTea", en: "Bubble tea", ms: "Teh boba" }, { art: "juiceBox", en: "Packet juice", ms: "Jus kotak" } ] },
  { id: "after",   time: "4:30 pm",  en: "After School", ms: "Selepas Sekolah",  sky: "afternoon",
    opts: [ { art: "badminton", en: "Play outside", ms: "Bermain di luar", ok: true }, { art: "console", en: "Video games all day", ms: "Main game sepanjang hari" }, { art: "phone", en: "Phone videos", ms: "Video telefon" } ] },
  { id: "dinner",  time: "7:30 pm",  en: "Dinner",       ms: "Makan Malam",      sky: "evening",
    opts: [ { art: "dinnerTable", en: "Eat at the table", ms: "Makan di meja", ok: true }, { art: "tvDinner", en: "Eat in front of the TV", ms: "Makan depan TV" }, { art: "friedChicken", en: "Fried chicken again", ms: "Ayam goreng lagi" } ] },
  { id: "bed",     time: "9:00 pm",  en: "Bedtime",      ms: "Waktu Tidur",      sky: "night",
    opts: [ { art: "sleep", en: "Go to sleep", ms: "Tidur", ok: true }, { art: "tabletBed", en: "Videos in bed", ms: "Video di katil" }, { art: "console", en: "Games until midnight", ms: "Main game hingga tengah malam" } ] }
];

/* Final quiz: every game asks QUIZ_COUNT of these, in a random order.
   art: a food id, an activity id, or clock5 / clock60 */
window.QUIZ_COUNT = 7;
window.QUIZ_SECONDS = 12;    /* time for each question (Hard mode: 8) */
window.QUIZ = [
  { id: "q1", opts: [ { art: "apple", en: "Apple", ok: true }, { art: "lollipop", en: "Lollipop" } ] },
  { id: "q2", opts: [ { art: "soda", en: "Fizzy Drink" }, { art: "water", en: "Plain Water", ok: true }, { art: "tehTarik", en: "Teh Tarik" } ] },
  { id: "q3", opts: [ { art: "rice", en: "Rice" }, { art: "broccoli", en: "Fruits & Vegetables", ok: true }, { art: "fish", en: "Fish" } ] },
  { id: "q4", opts: [ { art: "clock5", en: "5 minutes" }, { art: "clock60", en: "60 minutes", ok: true } ] },
  { id: "q5", opts: [ { art: "tv", en: "Watching TV" }, { art: "football", en: "Playing Football", ok: true } ] },
  { id: "q6", opts: [ { art: "breakfast", en: "Breakfast", ok: true }, { art: "skipMeal", en: "Nothing" } ] },
  { id: "q7", opts: [ { art: "chips", en: "Potato Chips" }, { art: "banana", en: "Banana", ok: true }, { art: "iceCream", en: "Ice Cream" } ] },
  { id: "q8", opts: [ { art: "plateQ", en: "A quarter", ok: true }, { art: "plateH", en: "Half" } ] },
  { id: "q9", opts: [ { art: "tabletBed", en: "Videos in bed" }, { art: "sleep", en: "Sleep early", ok: true } ] },
  { id: "q10", opts: [ { art: "console", en: "Video Games" }, { art: "badminton", en: "Badminton", ok: true } ] },
  { id: "q11", opts: [ { art: "kekLapis", en: "Kek Lapis" }, { art: "midin", en: "Midin", ok: true }, { art: "bubbleTea", en: "Bubble Tea" } ] },
  { id: "q12", opts: [ { art: "sugarCube", en: "6 teaspoons", ok: true }, { art: "sugarCube", en: "20 teaspoons" }, { art: "sugarCube", en: "40 teaspoons" } ] },
  { id: "q13", opts: [ { art: "milk", en: "Plain Milk" }, { art: "water", en: "Plain Water" }, { art: "bubbleTea", en: "Bubble Tea", ok: true } ] },
  { id: "q14", opts: [ { art: "phone", en: "Phone Games" }, { art: "takraw", en: "Sepak Takraw", ok: true }, { art: "tv", en: "Watching TV" } ] },
  { id: "q15", opts: [ { art: "juiceBox", en: "Packet Juice" }, { art: "chocMilk", en: "Chocolate Milk" }, { art: "water", en: "Plain Water", ok: true } ] }
];

window.PLEDGES = [
  { en: "I will eat more fruits and vegetables", ms: "Saya akan makan lebih banyak buah dan sayur", art: "broccoli" },
  { en: "I will drink plain water",              ms: "Saya akan minum air kosong",                  art: "water" },
  { en: "I will move and play 60 minutes every day", ms: "Saya akan aktif bergerak 60 minit setiap hari", art: "football" },
  { en: "I will eat breakfast and sleep early", ms: "Saya akan bersarapan dan tidur awal", art: "sleep" }
];

/* Hero Book: one line for each food sticker, built from the food's fact */
window.L1_POOL.forEach(function (id) {
  window.LINES["book_" + id] = window.FOODS[id].en + ". " + window.LINES["fact_" + id].replace(/^(Yes|Right)! /, "");
});

/* ---------- Hero Arcade ---------- */
Object.assign(window.LINES, {
  arcade_intro: "Welcome to the Hero Arcade! Every game gives you XP. Beat your best score, and rank up from Rookie to Legend.",
  hard_on: "Hard mode is on! Everything is faster and trickier. Good luck, hero!",
  shop_intro: "Welcome to the Hero Shop! Spend your coins on hats, shirts, capes and pets. Drag to turn Sihat around.",
  shop_buy: "Ooh, nice! It looks great on you!",
  shop_poor: "Not enough coins yet. Play more games to earn coins!",
  golden_apple: "You found a hidden golden apple! Fifty coins! Can you find them all?",
  rank_1: "Rank up! You are now a Hero Cadet!",
  rank_2: "Rank up! You are now a Hero Ranger!",
  rank_3: "Rank up! You are now a Hero Champion!",
  rank_4: "Incredible! You are now a Hero Legend!",

  runner_intro: "Hero Run! Swipe, or press the arrow keys, to change lanes. Tap the screen, or press space, to jump. Tap again in the air for a double jump. Healthy food fills up your energy. Junk food drains it, and lazy traps like the sofa will hurt you. How far can you run?",
  runner_energy: "Out of energy! Grab more healthy food to keep running.",
  runner_hit: "Ouch! The lazy traps got you. Jump over them next time!",
  runner_great: "What a run! Healthy food gave you the energy to go far!",

  sugar_intro: "Sugar Detective! Look at the next food or drink. Does it have more sugar, or less sugar? One teaspoon of sugar is about four grams. Keep your streak going!",
  sugar_limit: "Whoa! That is more than six teaspoons. Children should have less than six teaspoons of added sugar in a whole day!",
  sugar_great: "Brilliant detective work! Now you can spot hidden sugar in drinks.",
  sugar_over: "Case closed! Remember: sweet drinks hide lots of sugar. Plain water has none.",

  lunch_intro: "Canteen Challenge! Tap the food to put it on the tray. Tap it again to take it off. Stay inside your budget, and make a balanced lunch.",
  lunch_r1: "Sihat has six ringgit. Buy rice or bread, fish or egg, two fruits or vegetables, and a healthy drink.",
  lunch_r2: "It is sports day for Aina! She has seven ringgit. She needs a balanced lunch, plain water, and no sometimes foods today.",
  lunch_r3: "Wei only has five ringgit left. Can you still buy a balanced lunch? Think about the prices!",
  lunch_money: "Oops! There is not enough money left for that.",
  lunch_full: "The tray is full! Tap a food on the tray to take it off.",
  lunch_great: "Perfect lunch! Balanced, healthy and good value!",
  lunch_ok: "Not bad! Look at the list to see what was missing.",
  lunch_time: "Time is up! Let's see your tray."
});

/* Sugar Detective: approximate ADDED sugar in one usual serving, in teaspoons (1 tsp = about 4 g).
   Values are rounded estimates for teaching; check the labels of the products you show. */
window.SUGAR = [
  { id: "water",     en: "Plain Water",            ms: "Air Kosong",        tsp: 0, size: "1 glass" },
  { id: "milk",      en: "Plain Milk",             ms: "Susu Tawar",        tsp: 0, size: "1 glass" },
  { id: "chocMilk",  en: "Chocolate Milk",         ms: "Susu Coklat",       tsp: 3, size: "1 small box" },
  { id: "juiceBox",  en: "Packet Fruit Drink",     ms: "Minuman Buah Kotak",tsp: 6, size: "1 box, 250 ml" },
  { id: "soda",      en: "Fizzy Drink",            ms: "Minuman Bergas",    tsp: 9, size: "1 can" },
  { id: "tehTarik",  en: "Teh Tarik",              ms: "Teh Tarik",         tsp: 5, size: "1 glass" },
  { id: "milo",      en: "Iced Chocolate Malt",    ms: "Milo Ais",          tsp: 4, size: "1 glass" },
  { id: "sirap",     en: "Rose Syrup Drink",       ms: "Air Sirap",         tsp: 6, size: "1 glass" },
  { id: "bubbleTea", en: "Bubble Tea",             ms: "Teh Boba",          tsp: 10, size: "1 regular cup" },
  { id: "donut",     en: "Donut",                  ms: "Donat",             tsp: 3, size: "1 donut" },
  { id: "lollipop",  en: "Lollipop",               ms: "Lolipop",           tsp: 2, size: "1 lollipop" },
  { id: "iceCream",  en: "Ice Cream",              ms: "Aiskrim",           tsp: 4, size: "1 cone" },
  { id: "chocBar",   en: "Chocolate Bar",          ms: "Coklat",            tsp: 6, size: "1 bar" }
];
window.SUGAR_LIMIT = 6;   /* children: under 25 g (about 6 tsp) of added sugar a day */

/* Canteen Challenge menu (prices in RM) */
window.CANTEEN = [
  { id: "rice",         price: 1.00, g: "carb" },
  { id: "bread",        price: 1.20, g: "carb" },
  { id: "fish",         price: 2.50, g: "prot" },
  { id: "egg",          price: 1.00, g: "prot" },
  { id: "friedChicken", price: 3.00, g: "prot", some: true },
  { id: "broccoli",     price: 1.50, g: "veg" },
  { id: "carrot",       price: 1.00, g: "veg" },
  { id: "banana",       price: 0.80, g: "veg" },
  { id: "watermelon",   price: 1.00, g: "veg" },
  { id: "apple",        price: 1.50, g: "veg" },
  { id: "water",        price: 0.50, g: "drink", ok: true },
  { id: "milk",         price: 1.50, g: "drink", ok: true },
  { id: "tehTarik",     price: 1.80, g: "drink", some: true },
  { id: "soda",         price: 2.00, g: "drink", some: true },
  { id: "chips",        price: 1.50, g: "snack", some: true },
  { id: "donut",        price: 1.20, g: "snack", some: true }
];
window.LUNCH_ROUNDS = [
  { who: "sihat", name: "Sihat", budget: 6, line: "lunch_r1" },
  { who: "aina",  name: "Aina",  budget: 7, line: "lunch_r2", sports: true },
  { who: "wei",   name: "Wei",   budget: 5, line: "lunch_r3" }
];

/* ---------- "How to play" cards: one for every game ----------
   pic: what the little picture shows, left to right.
     art:<id>  food or activity picture      basket:<color>  a basket      plate  the healthy plate
     blob / buddy  the Sugar Blob           kid:<who>:<anim>  a child      card  a face-down memory card
     tap / drag / move / swipe  an animated finger      key:<text>  a keyboard key
     ok / no  a green tick or red cross on the picture before it      txt:<text>  a button      star, heart, cube, coin, arrow, vs */
window.HOWTO = {
  sort: { en: "Market Sort Rush", ms: "Susun Makanan Pantas", steps: [
      { pic: ["art:apple", "art:donut"], en: "Food rides down the conveyor belt. It gets faster and faster!", ms: "Makanan bergerak di atas tali sawat. Semakin laju!" },
      { pic: ["key:\u2190", "basket:#2D8A5B:Everyday", "basket:#D9772B:Sometimes", "key:\u2192"], en: "Sort the food at the front: \u2190 or tap green = everyday. \u2192 or tap orange = sometimes.", ms: "\u2190 = harian. \u2192 = kadang-kadang." },
      { pic: ["txt:x2", "txt:x3"], en: "5 right in a row = x2 points. 10 in a row = x3! Do not let food fall off the end.", ms: "5 betul berturut-turut = x2 mata!" } ],
    goal: "Sort 18 foods. Earn 3 stars: few mistakes, a 10 combo, and a good bonus round.", goalMs: "Isih 18 makanan dan kumpul 3 bintang.",
    tip: "Watch out for tricky drinks like packet juice!", tipMs: "Hati-hati dengan minuman yang manis!" },
  catch: { en: "Catch the Healthy Food!", ms: "Tangkap Makanan Sihat!", steps: [
      { pic: ["kid:sihat:anim-idle", "basket:#52B788"], en: "Sihat holds a basket up high.", ms: "Sihat memegang bakul." },
      { pic: ["move", "key:\u2190", "key:\u2192"], en: "Move your finger, or press the arrow keys, to move.", ms: "Gerakkan jari atau tekan anak panah." },
      { pic: ["art:apple", "ok", "art:donut", "no"], en: "Catch everyday foods. Let sometimes foods fall.", ms: "Tangkap makanan harian sahaja." } ],
    goal: "Catch as many as you can in 40 seconds! 3 in a row = combo.", goalMs: "Tangkap sebanyak mungkin dalam 40 saat!",
    tip: "Catch a sometimes food and you lose a heart.", tipMs: "Tangkap makanan kadang-kadang = hilang satu nyawa." },
  plate: { en: "Suku-Suku Separuh", ms: "Pinggan Sihat Malaysia", steps: [
      { pic: ["art:carrot", "drag", "plate"], en: "Drag a food onto the plate. Or tap it, then tap the plate.", ms: "Seret makanan ke pinggan." },
      { pic: ["plate"], en: "Half: fruits and vegetables. A quarter: rice. A quarter: fish and egg.", ms: "Separuh buah dan sayur, suku nasi, suku ikan dan telur." },
      { pic: ["art:water", "ok", "art:soda", "no"], en: "Last of all, choose the healthiest drink.", ms: "Akhir sekali, pilih minuman paling sihat." } ],
    goal: "Fill the plate the healthy way before the timer ends.", goalMs: "Isi pinggan sebelum masa tamat.",
    tip: "Sometimes foods do not go on the plate!", tipMs: "Makanan kadang-kadang tidak masuk pinggan!" },
  active: { en: "Active or Not?", ms: "Aktif atau Tidak?", steps: [
      { pic: ["art:swim", "tap"], en: "Tap a picture card.", ms: "Ketik kad gambar." },
      { pic: ["art:badminton", "ok", "art:football", "ok"], en: "Active = your body moves and your heart beats faster.", ms: "Aktif = badan bergerak." },
      { pic: ["art:sofa", "no", "art:tv", "no"], en: "Sitting still for a long time is not active.", ms: "Duduk lama tidak aktif." } ],
    goal: "Find all 4 active activities.", goalMs: "Cari 4 aktiviti aktif.",
    tip: "Every wrong tap costs a star. Think first!", tipMs: "Setiap salah = kurang bintang." },
  exercise: { en: "Exercise Time!", ms: "Masa Bersenam!", steps: [
      { pic: ["kid:sihat:anim-idle"], en: "Stand up. Make sure you have space around you.", ms: "Berdiri. Pastikan ada ruang." },
      { pic: ["kid:sihat:anim-jack", "kid:aina:anim-jack"], en: "Copy the moves on the screen.", ms: "Tiru gerakan di skrin." },
      { pic: ["key:A", "key:W", "key:D"], en: "Notes fall down 3 lanes. Tap the pad (or press A, W, D) when a note reaches the white line!", ms: "Ketik pad apabila nota sampai ke garisan putih!" } ],
    goal: "4 moves with a beat. Get PERFECT hits and a big combo for 3 stars!", goalMs: "4 gerakan. Dapatkan PERFECT untuk 3 bintang!",
    tip: "Tired, or no space? Press Skip.", tipMs: "Penat atau tiada ruang? Tekan Skip." },
  day: { en: "Sihat's Healthy Day", ms: "Sehari Bersama Sihat", steps: [
      { pic: ["kid:sihat:anim-run"], en: "Follow Sihat from morning to bedtime.", ms: "Ikut Sihat dari pagi hingga tidur." },
      { pic: ["art:breakfast", "ok", "art:donut", "no"], en: "Bubbles float up. Pop the HEALTHY ones!", ms: "Pecahkan buih yang SIHAT!" },
      { pic: ["star", "star", "star"], en: "Pop 3 healthy bubbles to finish each time of day.", ms: "3 buih sihat untuk setiap waktu." } ],
    goal: "Pop 3 healthy bubbles in all 6 parts of Sihat's day.", goalMs: "3 buih sihat untuk 6 waktu.",
    tip: "Junk bubbles make Sihat sad. Leave them!", tipMs: "Biarkan buih makanan ringan!" },
  boss: { en: "Sugar Blob Battle!", ms: "Pertempuran Raksasa Gula!", steps: [
      { pic: ["kid:sihat:anim-run", "art:apple"], en: "Arrow keys or the pad to move. Walk over HEALTHY food (green ring) = 1 shot in your blaster.", ms: "Anak panah untuk bergerak. Ambil makanan sihat." },
      { pic: ["art:broccoli", "arrow", "blob"], en: "Space or FIRE to shoot. Every shot paints the hill green!", ms: "Space atau TEMBAK. Cat bukit jadi hijau!" },
      { pic: ["art:donut", "arrow", "blob"], en: "Do NOT walk over junk food (red ring): the Blob gets +5 HP, and you get sticky or slippery!", ms: "Jangan ambil makanan ringan (bulatan merah): raksasa +5 HP, dan kamu jadi melekit atau licin!" } ],
    goal: "3 phases: Normal, then ANGRY, then it SPLITS in three. Each new phase drops a surprise gift!", goalMs: "3 fasa: biasa, marah, kemudian berpecah tiga. Setiap fasa ada hadiah kejutan!",
    tip: "Floor: green = fast, pink syrup = sticky, yellow oil = slippery. Water = shield, banana = speed, broccoli = triple shot, star = a friend!", tipMs: "Hijau = laju, merah jambu = melekit, kuning = licin. Air = perisai, pisang = laju, brokoli = 3 tembakan, bintang = kawan!" },
  storm: { en: "Sugar Storm!", ms: "Ribut Gula!", steps: [
      { pic: ["blob", "arrow", "art:lollipop"], en: "The Sugar Blob throws sweets at Sihat.", ms: "Raksasa melempar gula-gula." },
      { pic: ["art:donut", "tap"], en: "Tap each sweet to pop it before it lands.", ms: "Ketik gula-gula untuk memecahkannya." },
      { pic: ["kid:sihat:anim-jump"], en: "Pop them all to protect Sihat!", ms: "Lindungi Sihat!" } ],
    goal: "16 sweets are coming. Pop as many as you can!", goalMs: "Pecahkan sebanyak mungkin!",
    tip: "They get faster and faster!", tipMs: "Semakin laju!" },
  memory: { en: "Memory Game", ms: "Permainan Ingatan", steps: [
      { pic: ["card", "tap"], en: "Tap a card to turn it over.", ms: "Ketik kad untuk membukanya." },
      { pic: ["art:apple", "art:apple"], en: "Turn over a second card. Find two the same!", ms: "Cari dua kad yang sama." },
      { pic: ["card", "card", "art:egg"], en: "Not a pair? They turn back. Remember where they were!", ms: "Ingat tempatnya!" } ],
    goal: "Find all 6 pairs with as few tries as you can.", goalMs: "Cari 6 pasangan.",
    tip: "Pictures you unlock in the game appear here.", tipMs: "Gambar yang dibuka muncul di sini." },
  runner: { en: "Hero Run", ms: "Larian Wira", steps: [
      { pic: ["swipe", "key:\u2190", "key:\u2192"], en: "Swipe, or press the arrow keys, to change lanes.", ms: "Leret atau tekan anak panah untuk tukar lorong." },
      { pic: ["tap", "key:Space"], en: "Tap, or press Space, to jump. Tap again in the air = double jump!", ms: "Ketik atau tekan Space untuk melompat." },
      { pic: ["art:apple", "ok", "art:water", "ok", "art:soda", "no"], en: "Healthy food and water fill your energy. Junk food drains it.", ms: "Makanan sihat menambah tenaga." } ],
    goal: "Run from the Park to the City to the Beach! Catch the Sugar Blob in the city. Empty energy = lose 1 heart.", goalMs: "Lari dari Taman ke Bandar ke Pantai!",
    tip: "Jump over the lazy traps: sofa, TV and game console. Each hit costs 1 heart.", tipMs: "Lompat perangkap malas! Setiap langgar = hilang 1 nyawa." },
  beach: { en: "Beach Volleyball", ms: "Bola Tampar Pantai", steps: [
      { pic: ["key:\u2190", "key:\u2192", "tap"], en: "Move with the arrow keys, the buttons, or tap the sand.", ms: "Gerak dengan anak panah, butang, atau ketik pasir." },
      { pic: ["kid", "txt:\u2B55 Red ring"], en: "Stand on the red ring to hit the ball back over the net.", ms: "Berdiri di bulatan merah untuk memukul bola." },
      { pic: ["art:water", "ok", "art:soda", "no"], en: "The sun is hot! Walk over plain water to drink. Sweet drinks make you slow.", ms: "Minum air kosong. Air manis buat kamu perlahan." } ],
    goal: "3 rounds of 30 seconds on Turtle Island. Each round the other team gets bigger!", goalMs: "3 pusingan 30 saat. Setiap pusingan pasukan lawan bertambah!",
    tip: "From round 2 your teammate passes the ball (blue ring). Run to the red ring to SPIKE it!", tipMs: "Rakan sepasukan menghantar bola. Lari ke bulatan merah untuk REJAM!" },
  sugar: { en: "Sugar Detective", ms: "Detektif Gula", steps: [
      { pic: ["art:tehTarik", "vs", "art:soda"], en: "You can see the sugar in the first food. The second one is a mystery!", ms: "Gula makanan pertama ditunjukkan." },
      { pic: ["txt:\u25B2 More", "txt:\u25BC Less"], en: "Does the second one have MORE or LESS sugar? Tap your answer.", ms: "Lebih banyak atau kurang gula?" },
      { pic: ["cube", "cube", "cube"], en: "1 cube = 1 teaspoon. The red ring is the daily limit for kids: 6.", ms: "1 kiub = 1 sudu teh. Had harian = 6." } ],
    goal: "Solve 14 cases, then crack the BIG CASE: which of 3 drinks has the MOST sugar?", goalMs: "Selesaikan 14 kes, kemudian KES BESAR!",
    tip: "Answer fast for bonus points. 3 right in a row = ON FIRE!", tipMs: "Jawab cepat untuk mata bonus!" },
  lunch: { en: "Canteen Challenge", ms: "Cabaran Kantin", steps: [
      { pic: ["art:rice", "tap", "coin"], en: "Tap a food on the shelf to buy it.", ms: "Ketik makanan untuk membelinya." },
      { pic: ["art:rice", "art:fish", "art:carrot", "art:water"], en: "Buy rice or bread, fish or egg, 2 fruits or vegetables and a drink.", ms: "Nasi, ikan, 2 buah atau sayur, minuman." },
      { pic: ["coin", "arrow", "txt:Serve \u2714"], en: "Keep inside your money, then press Serve.", ms: "Jangan lebih bajet, kemudian tekan Serve." } ],
    goal: "3 rounds, 3 balanced lunches. Money left over = bonus points!", goalMs: "3 pusingan, 3 makanan seimbang.",
    tip: "Changed your mind? Tap a food on the tray to put it back.", tipMs: "Ketik makanan di dulang untuk membuangnya." }
};

/* The narrator reads each card aloud */
Object.assign(window.LINES, {
  how_sort: "How to play. Look at the food. Drag it into the right basket, or just tap the basket. Green is for everyday food, and orange is for sometimes food. Be quick, each food has a timer!",
  how_catch: "How to play. Move your finger left and right, or press the arrow keys, to move the basket. Catch the everyday foods, and let the sometimes foods fall.",
  how_plate: "How to play. Drag each food onto the right part of the plate. Half is for fruits and vegetables, a quarter for rice, and a quarter for fish and egg. Sometimes foods do not go on the plate. Then choose a drink.",
  how_active: "How to play. Tap the picture cards. Find the four activities that make your body move. Every wrong tap costs a star.",
  how_exercise: "How to play. Stand up and make some space. Copy the moves. Tap the big button every time the circle flashes, to keep the beat. If you are tired, press skip.",
  how_day: "How to play. Follow Sihat through the day. Bubbles float up: pop the healthy ones, and leave the junk!",
  how_boss: "How to play. Use the arrow keys, or the buttons, to move. Walk over healthy food to load your blaster. Press space, or the fire button, to shoot the Sugar Blob. Keep away from the pink circles. Do not load junk food, it makes the blob stronger!",
  how_storm: "How to play. The Sugar Blob is throwing sweets! Tap each sweet to pop it, before it reaches Sihat.",
  how_memory: "How to play. Tap two cards to turn them over. If they match, you found a pair. If not, they turn back, so try to remember where they are.",
  how_runner: "How to play. Swipe, or press the arrow keys, to change lanes. Tap, or press space, to jump over the lazy traps. Eat healthy food and drink water to keep your energy up.",
  how_sugar: "How to play. Look at the first drink and its sugar. Does the second one have more sugar, or less? Tap your answer. One cube is one teaspoon of sugar.",
  // the island kids you meet on the map (each has a voice and a feeling)
  npc0_a: "Oh, hi there! I just had a big bowl of fruit, and I feel super!",
  npc0_b: "Wow, it's the Healthy Hero! Hehe, can we take a picture together?",
  npc0_c: "Hmm... I used to drink sweet tea every day. Now I really love plain water!",
  npc1_a: "Hey, hero! I'm running all around the island. Wanna race me? Ha ha!",
  npc1_b: "Guess what? I said no to the fizzy drink today. I'm so proud of myself!",
  npc1_c: "Phew... I'm a little tired. Some water, and I'll be ready to go again!",
  npc2_a: "Hello, friend! Remember, fill half your plate with fruit and vegetables, okay?",
  npc2_b: "Hehe! My mum packed brown rice and fish for me today. So yummy!",
  npc2_c: "Oh no... I ate too many sweets yesterday, and my tummy hurt. Never again!",
  npc3_a: "Whoa! You surprised me! Do you want to play football later?",
  npc3_b: "I walk to school every morning. It wakes up my whole body!",
  npc3_c: "Yawn... I went to bed too late. Sleeping early makes you strong, you know.",
  npc4_a: "Hello! I'm going to the beach to swim. Swimming is so much fun!",
  npc4_b: "Did you see the dolphins jumping? They move every day, just like us!",
  npc4_c: "Psst... here's a secret. Crunchy vegetables make you feel happy. Try some!",
  npc5_a: "Hi hi! I'm helping my grandma cook vegetable curry. It smells so good!",
  npc5_b: "Ha ha ha! I danced all morning. Moving makes me laugh!",
  npc5_c: "When I feel hungry, I pick a banana, not a packet of chips.",
  how_beach: "How to play. Move with the arrow keys, the buttons, or tap the sand. Stand on the red ring to hit the ball back. The sun is hot, so walk over plain water to drink. Sweet drinks make you slow!",
  beach_intro: "Welcome to the beach! Hit the ball back to Kavi, and remember to drink plain water.",
  how_lunch: "How to play. Tap the food on the shelf to buy it. Get rice or bread, fish or egg, two fruits or vegetables, and a healthy drink. Do not spend more than your money. Then press serve."
});
