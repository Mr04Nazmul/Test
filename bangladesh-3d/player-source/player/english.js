// What the game itself writes on the glass - buttons, notices, tasks, shops - is in
// English. What belongs to the village stays as it is: the signs over the shops and
// the posters are painted on canvases, and people speak as they always did.
//
// The game's own words are kept in one language in the source and put into English
// here, at the moment they are written on the page. Whoever asks an element for its
// text gets back what was written, so that nothing that compares them goes astray.
const BOOK=`
মাটিতে বসুন|Sit on the ground
বিছানায় বসুন|Sit on the bed
টুলে বসুন|Sit on the stool
বেঞ্চে বসুন|Sit on the bench
চেয়ারে বসুন|Sit on the chair
বিছানায় শুয়ে পড়ুন|Lie down on the bed
উঠুন|Get up
শুয়ে ঘুমান|Lie down and sleep
জাগুন|Wake up
হাত ধোয়া|Wash hands
বাক্স তুলুন|Pick up the box
বাক্স নামান|Put down the box
মাটি খুঁড়ুন|Dig the soil
বীজ বুনুন|Sow seeds
পানি দিন|Water the crop
ফসল তুলুন|Harvest
ফসল বিক্রি|Sell the crop
চাল, পানি ও বীজ|Rice, water and seeds
মাছ ধরুন|Go fishing
ভাত খান|Eat rice
ফল খান|Eat fruit
চা পান|Drink tea
পানি পান|Drink water
ঝাড়ু দিন|Sweep
ফোন|Phone
বই পড়ুন|Read a book
সালাম|Greet
হ্যাঁ|Yes
না|No
হাসি|Laugh
খুশি|Happy
মন খারাপ|Sad
রাগ|Angry
ভয়|Afraid
অবাক|Surprised
ক্লান্ত|Tired
ব্যথা|Pain
কান্না|Cry
হাই|Yawn
অডিও পরীক্ষা|Audio test
বাতিল|Cancel
দরজা|Door
বর্তমান কাজ|Current task
ব্যাগ|Bag
কোয়েস্ট|Quests
ম্যাপ|Map
চরিত্র|Character
ফলের|Fruit
চালের|Rice
নজরুলের|Nazrul's
বটতলা|Bottola
ভাই ভাই|Bhai Bhai
টেলিকম|Telecom
ঝালমুড়ি|Jhalmuri
নিউ|New
স্টাইল|Style
স্টোর|Store
জেনারেল|General
হেয়ার|Hair
কাট|Cut
ফ্যাশন|Fashion
টেইলার্স|Tailors
মেসার্স|M/S
রাইস|Rice
ভাণ্ডার|Bhandar
ভান্ডার|Bhandar
হোটেল|Hotel
মেডিকেল|Medical
হল|Hall
নেটওয়ার্ক|Network
পয়েন্ট|Point
লাইব্রেরি|Library
গ্যারেজ|Garage
ডিজিটাল|Digital
সেবা|Service
ঘর|House
মহল|House
টি|Tea
স্টল|Stall
গ্রামের|Village
নদীর|River
বাগানের|Garden
সবুজ|Sobuj
অন্নপূর্ণা|Annapurna
মিষ্টান্ন|Sweets
মায়ের দোয়া|Mayer Doa
জনসেবা|Janaseba
আরোগ্য|Arogya
বিসমিল্লাহ|Bismillah
নিরাময়|Niramoy
বস্ত্রালয়|Cloth Store
বস্ত্র বিতান|Cloth Store
মাছের আড়ত|Fish Depot
মৎস্য|Fish
ধান|Paddy
কৃষকের|Farmer's
মিস্ত্রি|Mechanic
দোকান|Shop
লাফ|Jump
নিচু|Crouch
বসুন|Sit
ক্যামেরা|Camera
পেছনে|Behind
ধরুন|Use
পাশে|Strafe
কাজ|Task
ঘুষি|Punch
লাথি|Kick
ধাক্কা|Push
ঠেকান|Block
মারুন|Fight
কাছে কোনো বস্তু নেই|Nothing within reach
বিশ্রাম|Rest
কথা ও অভিব্যক্তি|Talk and gestures
রূপনগর|Rupnagar
চরিত্র · একজন|Character
বাজারের পাশে|Go to the plot beside the bazaar marked
চিহ্নিত জমিতে যান। হাত বোতামে মাটি খুঁড়ুন, বীজ বুনুন, পানি দিন ও ফসল তুলুন।|. With the hand button dig the soil, sow seeds, water them and harvest.
দিনের সময়|Time of day
সকাল|Morning
দুপুর|Noon
সন্ধ্যা|Evening
রাত|Night
দরজা বন্ধ|Close the door
দরজা খুলুন|Open the door
দরজা বন্ধ করুন|Close the door
কোদাল|Hoe
বীজ|Seeds
পানির ঝাঁঝরি|Watering can
ঝাঁঝরি|Watering can
ভাত|Rice
পানি|Water
চা|Tea
ফল|Fruit
ছিপ|Fishing rod
ঝাড়ু|Broom
ফসল|Crop
মাছ|Fish
বই|Book
সামনে তাকিয়ে পাশে ও পেছনে হাঁটা|Facing forward: step sideways and back
স্বাভাবিক হাঁটা|Normal walking
সিগারেট নেই। চায়ের দোকানে পাবেন|No cigarettes. The tea stall sells them
কাজ চলছে|Busy
নেই|none left
বিশ্রাম নিন|Take a rest
আরও কাছে যান|Go closer
একটু পিছিয়ে যান|Step back a little
হাতে হাতকড়া!|You are handcuffed!
আগে নামুন|Get off first
আগে উঠতে দিন|Get up first
পানিতে হবে না|Not in the water
আগে বাক্স নামান|Put the box down first
হাতের কাজ শেষ হোক|Finish what you are doing first
আগে উঠুন|Stand up first
দম নেই, একটু জিরান|Out of breath, rest a little
মাথার উপরে জায়গা নেই|No room overhead
আগে থামুন|Stop first
কাছে কেউ নেই|Nobody is near
এখানে বসার জায়গা নেই|No room to sit here
একটু হাঁপিয়ে গেছি|Out of breath
বামে|Left
ডানে|Right
হর্ন|Horn
হ্যান্ডব্রেক|Handbrake
ব্রেক|Brake
গ্যাস|Gas
প্যাডেল|Pedal
সাইকেল|Bicycle
রিকশা|Rickshaw
ভ্যান|Van
ঠেলাগাড়ি|Pushcart
সিএনজি|CNG
ইজিবাইক|Easy bike
অটোরিকশা|Auto-rickshaw
ট্রাক্টর|Tractor
পাওয়ার টিলার|Power tiller
মোটরসাইকেল|Motorcycle
আলো|Light
ফাল তুলুন|Raise the tines
ফাল নামান|Lower the tines
থামছে…|Stopping…
থামুন ও ছাড়ুন|Stop and let go
থামুন|Stop
ছাড়ছেন|Letting go
হাতল ধরছেন|Taking the handle
চাষ হচ্ছে|Ploughing
জমিতে নিন|Take it to the field
চালান|Ride
চালিয়ে যান|Ride
তুলে চালান|Lift & ride
বেল|Bell
উঠছেন…|Getting on…
সরছেন…|Moving over…
নামছেন…|Getting off…
নামুন|Get off
তুলছেন…|Lifting it…
সোজা করছেন…|Setting it upright…
সবাই মিলে ঠেলছে|Everyone is pushing
নৌকায় উঠুন|Get in the boat
সাইরেন|Siren
সংকেত|Flash
দরজা খোলার জায়গা নেই|No room to open the door
বাকি খাতায় লেখা হলো:|Written on credit:
টাকা নেই, বাকিও|No money, and already owing
। ঘুমিয়ে উঠলে আজকের কামাই পাবেন।|. Sleep, and you get today's earnings.
আগে হাত খালি করুন।|Empty your hands first.
দোকানে কেউ নেই।|Nobody is in the shop.
দোকানদার আসছেন, একটু দাঁড়ান।|The shopkeeper is coming, wait a moment.
দোকানদার উঠছেন, একটু দাঁড়ান।|The shopkeeper is getting up, wait a moment.
আগের কাজটা শেষ হোক ভাই।|Let me finish the last job first.
ব্যান্ডেজ করা হলো|Bandaged
আগে চেয়ারে বসুন।|Sit on the chair first.
আগে বেঞ্চে বসুন।|Sit on the bench first.
একটা সিগারেট|One cigarette
৫টা সিগারেট|5 cigarettes
দুধ চা|Milk tea
এক গ্লাস পানি|A glass of water
সিঙ্গাড়া খান|Eat a singara
সিঙ্গাড়া|Singara
জামা বানান|Have a shirt made
মাপ নেওয়া হলো, জামা তৈরি|Measured, the shirt is ready
ব্যান্ডেজ করান|Get bandaged
চুল কাটান|Get a haircut
চুল কাটা শেষ, আয়নায় দেখেন ভাই|Haircut done, have a look in the mirror
চাকায় হাওয়া দিন|Pump up the tyres
চাকায় হাওয়া দেওয়া হলো|Tyres pumped up
রিচার্জ হয়েছে|recharged
রিচার্জ|Recharge
সিগারেট|Cigarettes
বাতি জ্বলল|Light on
বাতি নিভল|Light off
ওখানে যাওয়ার পথ নেই, একটু সরে দাঁড়ান|No way to get there, move a little
বেঞ্চে জায়গা নেই|No room on the bench
সকাল হয়েছে|It is morning
একটু ঘুমিয়ে নিলেন|You had a nap
কামাই|earned
, বাকি শোধ|, debt paid
ঘুমান|Sleep
একটু ঘুমান|Take a nap
বাতি নেভান|Switch off the light
বাতি জ্বালান|Switch on the light
দোকানদারকে বের করে দিন|Throw the shopkeeper out
দোকান: জিনিস কিনুন|Shop: buy things
রিকশা কেড়ে নিন|Take the rickshaw
রিকশা থামান|Stop the rickshaw
এই, দাঁড়াও!|Hey, stop!
সিগারেট ফেলুন|Drop the cigarette
সিগারেট ধরান|Light a cigarette
ধূমপান স্বাস্থ্যের জন্য ক্ষতিকর|Smoking is harmful to health
মুদি|Grocery
চায়ের দোকান|Tea stall
চায়ের-দোকান|Tea stall
সবজি|Vegetables
চালের আড়ত|Rice store
চালের-আড়ত|Rice store
পোশাক|Clothes
দর্জি|Tailor
ফার্মেসি|Pharmacy
সেলুন|Barber
ভাতের হোটেল|Rice hotel
ভাতের-হোটেল|Rice hotel
মিষ্টি|Sweets
মোবাইল|Mobile shop
হার্ডওয়্যার|Hardware
স্টেশনারি|Stationery
কৃষি|Farm supplies
ফুচকা|Fuchka
চাল|Rice
ডাল|Lentils
তেল|Oil
সয়াবিন-১লিঃ|Soybean oil 1 L
সয়াবিন-২লিঃ|Soybean oil 2 L
সয়াবিন-৫০০মিলি|Soybean oil 500 ml
সয়াবিন ১লিঃ|Soybean oil 1 L
সয়াবিন ২লিঃ|Soybean oil 2 L
সয়াবিন ৫০০মিলি|Soybean oil 500 ml
লবণ|Salt
বিস্কুট-লাল|Biscuits (red)
বিস্কুট-সবুজ|Biscuits (green)
বিস্কুট-নীল|Biscuits (blue)
বিস্কুট লাল|Biscuits (red)
বিস্কুট সবুজ|Biscuits (green)
বিস্কুট নীল|Biscuits (blue)
বিস্কুট|Biscuits
পাউরুটি|Bread
গোল-পাউরুটি|Round bread
গোল পাউরুটি|Round bread
সাবান|Soap
চানাচুর|Chanachur
চা-পাতা|Tea leaves
চা পাতা|Tea leaves
দুধ|Milk
চিনি|Sugar
কেটলি|Kettle
কাপ|Cup
নিমকি|Nimki
আলু|Potatoes
পেঁয়াজ|Onions
টমেটো|Tomatoes
বেগুন|Aubergines
শসা|Cucumber
গাজর|Carrots
মরিচ|Chillies
রুই|Rui
কাতলা|Katla
তেলাপিয়া|Tilapia
কই|Koi
কলা|Bananas
আম|Mango
পেয়ারা|Guava
লেবু|Lemon
পেঁপে|Papaya
মিনিকেট|Miniket rice
আতপ|Atap rice
নাজিরশাইল|Nazirshail rice
শার্ট|Shirt
লুঙ্গি|Lungi
প্যান্ট|Trousers
স্যান্ডেল|Sandals
সুতা|Thread
কাপড়|Cloth
ব্যান্ডেজ|Bandage
তুলা|Cotton
মাস্ক|Mask
ওআরএস|ORS
থার্মোমিটার|Thermometer
শ্যাম্পু|Shampoo
চিরুনি|Comb
তরকারি|Curry
মাছভাজা|Fried fish
রসগোল্লা|Rosogolla
লাড্ডু|Laddu
চমচম|Chomchom
চাকা|Wheel
চার্জার|Charger
ব্যাটারি|Battery
হাতুড়ি|Hammer
খাতা|Notebook
পেনসিল|Pencil
কলম|Pen
সার|Fertiliser
চটপটি|Chotpoti
মাছ ধরার আগে টান দিয়েছেন।|You pulled before a fish had bitten.
ধরেছেন!|caught!
আরও পানির কাছে যান।|Go closer to the water.
এখন টানুন!|Pull now!
ছিপ তুলুন|Pull in the rod
মাছ ছুটে গেছে|The fish got away
অন্য জায়গায় চেষ্টা করুন|Try somewhere else
৩৬০° ম্যাপ|360° Map
খেলায় ফিরুন|Back to the game
আগের মতো ঘুরুন|Look around as before
পুরো গ্রাম|Whole village
আমার অবস্থান|My position
নিজে ঘুরুক|Turn by itself
কাছে|Closer
দূরে|Further
টেনে ঘোরান · দুই আঙুলে সরান বা জুম করুন|Drag to turn · two fingers to move or zoom
গ্রাম জাগছে…|The village is waking…
দোয়েল|Magpie-robin
চড়ুই|Sparrow
শালিক|Myna
মাছরাঙা|Kingfisher
কবুতর|Pigeon
বুলবুলি|Bulbul
টিয়া|Parakeet
ব্যবহার করেছেন।|used.
আমার ব্যাগ|My bag
বাজার|Market
হাত খালি করুন|Empty hands
হাতে আছে|In hand
হাতে নিন|Take in hand
হাতে|in hand
মোট|total
খান|Eat
পান করুন|Drink
ব্যান্ডেজ লাগান|Put on a bandage
পরিষ্কার করুন|Wash
সরঞ্জামে নিন|Add to tools
গ্রামের বাজার|Village market
দোকানের সামনে যান, দোকানদার জিনিস দেবেন।|Go to the front of a shop and the shopkeeper will serve you.
মি|m
মজুত শেষ। কিছুক্ষণ পর আবার দেখুন।|Sold out. Look again in a while.
সব পণ্য|All goods
আপনার কাছে|You have
বাকি|owed
মজুত|in stock
কিনুন|Buy
শেষ|Done
বের হোন|Leave
নামাজ|prayer
জুমার|Jumu'ah
যোহরের|Dhuhr
আসরের|Asr
মাগরিবের|Maghrib
এশার|Isha
ফজরের|Fajr
ঝালমুড়ি খান|Eat jhalmuri
ফুচকা খান|Eat fuchka
চটপটি খান|Eat chotpoti
কুলফি খান|Eat kulfi
আমড়া মাখা খান|Eat spiced hog plum
বরইয়ের আচার খান|Eat plum pickle
চিপস খান|Eat crisps
আখের রস খান|Drink sugarcane juice
বাদাম খান|Eat peanuts
হাওয়াই মিঠাই খান|Eat candy floss
দুধ চা খান|Drink milk tea
বিস্কুট খান|Eat biscuits
লাট্টু|Spinning tops
মার্বেল|Marbles
ইচিং বিচিং|Iching Biching
চাকা চালানো|Wheel rolling
সুপারির খোলের গাড়ি|Palm-leaf sledge
ঘুড়ি|Kites
পুকুরে ডুব|Diving in the pond
কাগজের নৌকা|Paper boats
আম পাড়া|Picking mangoes
জোনাকি ধরা|Catching fireflies
টিভি দেখা|Watching TV
পুলিশ আপনাকে খুঁজে পায়নি|The police did not find you
ধরা পড়েছেন|ARRESTED
জামিনে ছাড়া পেলেন|Released on bail
সাজা শেষ, আপনি মুক্ত|Sentence served, you are free
কেউ একজন|Somebody
পুলিশে ফোন করেছে!|has called the police!
থানার গাড়ি চুরি! পুলিশ পিছু নিচ্ছে|Police car stolen! They are after you
হাজত · বাকি|Cell · remaining
জামিন|Bail
জামিনের টাকা নেই|No money for bail
ঘুমিয়ে সময় কাটান|Sleep to pass the time
এগিয়ে যান|Go on
আর মারলে পুলিশ আসবে|Hit again and the police will come
আত্মসমর্পণ|Surrender
লুকান|Hide
ছুটে যান!|Break free!
দোকানদার|Shopkeeper
: দোকান আবার খোলা|: the shop is open again
: ভাই, আপনার জিনিস ফেরত রাখলাম|: I put your things back
ভাই, আপনার জিনিস ফেরত রাখলাম|I put your things back
বেঞ্চে বসেন ভাই, এনে দিচ্ছি|Sit on the bench, I will bring it
কাউন্টারে আসেন ভাই|Come to the counter
আজ শুক্রবার — জুমার আযান হচ্ছে|It is Friday — the call to Jumu'ah prayer
আযান হচ্ছে|call to prayer
ঢং ঢং ঢং! স্কুলের ঘণ্টা পড়ল|Ding ding! The school bell
টিফিনের ঘণ্টা! সবাই মাঠে|Break time! Everyone to the field
টিফিন শেষ, ক্লাসে ফেরার ঘণ্টা|Break is over, back to class
ছুটি! ছুটি! ছুটি!|School is out!
যোহর|Dhuhr
আসর|Asr
মাগরিব|Maghrib
এশা|Isha
ফজর|Fajr
পুলিশ|Police
রূপনগর থানা|Rupnagar police station
ইমাম সাহেব|The imam
মুয়াজ্জিন|Muezzin
চা শ্রমিক|Tea worker
চাষি|Farmer
গৃহিণী|Housewife
গ্রামের মুরুব্বি|Village elder
দিনমজুর|Day labourer
স্কুলশিক্ষক|Schoolteacher
মাদ্রাসার হুজুর|Madrasa teacher
রিকশাচালক|Rickshaw puller
জেলে|Fisherman
দোকানের কর্মচারী|Shop assistant
দাদি|Grandmother
ইউনিয়ন সদস্য|Union member
মসজিদের মুয়াজ্জিন|Muezzin of the mosque
খামারি|Livestock farmer
সেলাই শিক্ষিকা|Sewing teacher
স্বাস্থ্যকর্মী|Health worker
ভ্যানচালক|Van driver
কলেজছাত্রী|College student
কলেজছাত্র|College student
ফেরিওয়ালা|Hawker
ডাকপিয়ন|Postman
সবজি বিক্রেতা|Vegetable seller
কৃষক|Farmer
নার্স|Nurse
ধাত্রী|Midwife
কাঠমিস্ত্রি|Carpenter
নকশিকাঁথার কারিগর|Nakshi kantha maker
পিঠা বিক্রেতা|Pitha seller
গানের শিক্ষিকা|Singing teacher
ইলেকট্রিশিয়ান|Electrician
ওষুধের দোকানি|Pharmacist
মিষ্টির কারিগর|Sweet maker
মক্তবের শিক্ষক|Maktab teacher
অটোচালক|Auto driver
কুমার|Potter
ক্রিকেট খেলোয়াড়|Cricketer
এসআই হাসান|SI Hasan
কনস্টেবল রফিক|Constable Rafiq
কনস্টেবল আলম|Constable Alam
এএসআই করিম|ASI Karim
রহিম|Rahim
মরিয়ম|Mariam
আবদুল কাদের|Abdul Kader
আমিনা|Amina
নাহিদ|Nahid
কবির|Kabir
মাওলানা ইদ্রিস|Maulana Idris
বাবুল|Babul
সেলিম|Selim
রুবেল|Rubel
রোকেয়া|Rokeya
শেফালী|Shefali
জব্বার|Jabbar
হারুন|Harun
লিটন|Liton
ময়না|Moyna
নাসিমা|Nasima
জামাল|Jamal
শিউলি|Shiuli
বাদল|Badal
সোহেল|Sohel
পারুল|Parul
মতিন চাচা|Uncle Matin
রিনা|Rina
শামীম|Shamim
হালিমা খালা|Aunt Halima
কালাম|Kalam
তারা|Tara
রুবিনা|Rubina
আসমা|Asma
পলি|Poly
তারেক|Tareq
ফয়েজ|Foyez
বশির|Bashir
হাফেজ সালাম|Hafez Salam
সেন্টু|Sentu
নিতাই|Nitai
রাসেল|Rasel
ক্ষমতার লড়াই|Fight for Power
নির্বাচনের ঘোষণা|The election is called
পোস্টার লাগানো|Putting up posters
মাইকে প্রচার|Campaign by loudspeaker
ঘরে ঘরে প্রচার|Door to door
রাতের গোপন বৈঠক|The secret night meeting
জনসভা ও মিছিল|Rally and procession
ভোটের দিন|Polling day
ফলাফলের পরে|After the result
পেলেন|received
চেয়ারম্যান সাহেব বাইরে আছেন, ফিরলে আসুন|The chairman is out, come when he is back
দারোয়ান মফিজ|Mofiz the gatekeeper
আপনি কী বলবেন?|What will you say?
আপনার সঙ্গে কাজ করব।|I will work with you.
আগে ভেবে দেখি।|Let me think first.
আমি এসবের মধ্যে নাই।|I want no part in this.
আপনি মোতালেব চেয়ারম্যানের দলে যোগ দিলেন|You joined Chairman Motaleb's side
সময় আছে। গ্রামে নির্বাচনের হাওয়া লাগছে…|There is time. Election fever is reaching the village…
আপনি স্বাধীন রইলেন|You stay independent
আপনি করিম সাহেবের পক্ষে যোগ দিলেন|You joined Karim's side
করিম সাহেব|Karim
চেয়ারম্যান সাহেব|The chairman
আপনি এখন তালগাছ মার্কার কর্মী|You now work for the Palm Tree symbol
চেয়ারম্যান আপনাকে দল থেকে বের করে দিলেন|The chairman threw you out of his party
আপনাকে দল থেকে বের করে দিলেন|threw you out of the party
চেয়ারম্যান|Chairman
পরদিন সকাল|The next morning
বাজারের চায়ের দোকানে গিয়ে মানুষের কথা শুনুন|Go to the tea stall in the bazaar and listen to people
করিম সাহেবের কার্যালয়ে গিয়ে তাঁর সাথে কথা বলুন|Go to Karim's office and talk to him
চেয়ারম্যানের নির্বাচনী কার্যালয়ে গিয়ে কাজ বুঝে নিন|Go to the chairman's election office and get your task
করিম সাহেবের নির্বাচনী কার্যালয়ে গিয়ে কাজ বুঝে নিন|Go to Karim's election office and get your task
নির্বাচনী কার্যালয়ে গিয়ে কাজ বুঝে নিন|election office: go there and get your task
ঠিক করুন, আপনি কার পাশে থাকবেন|Decide whose side you are on
চায়ের দোকানে সবাই নির্বাচনের কথাই বলছে|Everyone at the tea stall is talking about the election
করিম সাহেবের পক্ষে কাজ করব|I will work for Karim
চেয়ারম্যানের পক্ষে কাজ করব|I will work for the chairman
কারও পক্ষে না, নিজের মতো থাকব।|For nobody, I go my own way.
নির্বাচনে আপনি কার পাশে থাকবেন?|Whose side will you take in the election?
দেয়ালের সামনে গিয়ে পোস্টার লাগান · হাতে|Go to a wall and put up posters · in hand
টি · মোট|· total
কার্যালয় থেকে পোস্টার নিন ·|Get posters from the office ·
গ্রামের মানুষকে জিজ্ঞেস করুন তারা কী চায় ·|Ask the villagers what they want ·
জন|people
মাইক|Loudspeaker
প্রচারের মাইকের গাড়ির কাছে যান|Go to the campaign loudspeaker car
গাড়ি আপনার জন্য দাঁড়িয়ে আছে, কাছে যান|The car is waiting for you, go to it
মাইকের গাড়ির সাথে সাথে চলুন|Follow the loudspeaker car
মোড়|corners
দুই পক্ষের মাইকের কথা শুনুন · চেয়ারম্যান|Listen to both loudspeakers · Chairman
· করিম|· Karim
প্রচারে সাহায্য|Help with the campaign
আসসালামু আলাইকুম!|Assalamu alaikum!
পাশের জন আপনার দিকে তাকিয়ে। কী বলবেন?|The neighbour looks at you. What will you say?
আপনাদের অভিযোগটা আগে শুনি।|First let me hear your complaint.
জিতলে সব ঠিক হয়ে যাবে, কথা দিচ্ছি।|If we win all will be put right, I promise.
অন্য প্রার্থী ভালো না।|The other candidate is no good.
আপনার জন্য অপেক্ষা করছেন, তাঁর কাছে যান|is waiting for you, go over
যেকোনো প্রার্থীর সাথে গিয়ে দেখুন মানুষ কী বলে|Go along with either candidate and hear what people say
বাড়ি|houses
রাত নামল…|Night falls…
চেয়ারম্যান আপনার দিকে তিনটা খাম বাড়িয়ে দিলেন। তিন বাড়িতে দিতে হবে।|The chairman holds out three envelopes, for three houses.
খাম নিলাম, পৌঁছে দেব।|I take them and will deliver them.
মাথা নাড়ি, আর চুপচাপ ভিডিও করি।|I nod, and quietly film it.
এই কাজ আমি করব না।|I will not do this.
তিনটা খাম নিলেন|You took three envelopes
প্রমাণ পাওয়া গেল ·|Evidence found ·
আপনি আর চেয়ারম্যানের দলে নেই|You are no longer in the chairman's party
মোতালেব চেয়ারম্যান (চাপা গলায়)|Chairman Motaleb (in a low voice)
জানালা দিয়ে শোনা যায়…|Heard through the window…
ভোট কেনার কথা হচ্ছে! ভিডিও করলে প্রমাণ থাকবে।|They talk of buying votes! Film it and there is evidence.
জুয়েল আপনার হাতে খাম দিচ্ছে (Tk ৫০০)।|Jewel hands you an envelope (Tk 500).
টাকা নেব না।|I will not take money.
টাকা নিলাম।|I take the money.
চুপচাপ ভিডিও করি।|I quietly film it.
খাম পৌঁছে দিন ·|Deliver the envelopes ·
চেয়ারম্যান রাতে তাঁর অফিস ঘরে ডেকেছেন|The chairman wants to see you in his office tonight
চেয়ারম্যানের বাড়িতে এত রাতে কারা? পেছনের জানালার কাছে গিয়ে শুনুন|Who is at the chairman's house so late? Listen at the back window
প্রমাণ আছে|Evidence
· করিম সাহেবকে দিন, থানায় জানান, নাকি চেপে যাবেন?|· give it to Karim, tell the police, or keep quiet?
চাইলে খামওয়ালাদের পিছু নিয়ে আরও প্রমাণ নিন|Follow the envelope men for more evidence if you like
বাদল আর মিন্টু খাম নিয়ে বের হয়েছে। পিছু নিয়ে ভিডিও করুন|Badal and Mintu are out with envelopes. Follow and film them
পরদিন বিকাল|The next afternoon
দুই পক্ষে কথা কাটাকাটি! কাছে গিয়ে শান্ত করুন, নাহলে পুলিশ সামলাবে|The two sides are quarrelling! Calm them, or the police will
ঝগড়া থেমেছে|The quarrel is over
ভাষণ শুনুন। মিছিলও আসছে|Listen to the speech. A procession is coming too
জনসভায় যান, বাজারের পেছনের মাঠে|Go to the rally, on the field behind the bazaar
ভোটের দিন, সকাল|Polling day, morning
ঘোষণা|Announcement
আপনার ভোট পড়েছে। বাকিদের ভোট শেষ হলেই গণনা|You have voted. The count starts when the others are done
প্রাইমারি স্কুলে গিয়ে নিজের ভোট দিন|Go to the primary school and cast your vote
· ভোট পড়েছে|· votes cast
ভোটকেন্দ্র তৈরি হচ্ছে|The polling station is being set up
ভোট গণনা|Counting the votes
মোতালেব · তালগাছ|Motaleb · Palm Tree
আব্দুল করিম · আনারস|Abdul Karim · Pineapple
ব্যালট বাক্স খোলা হচ্ছে…|The ballot boxes are being opened…
গণনা চলছে ·|Counting ·
ব্যবধান|Margin
ভোট।|votes.
সেদিন বিকাল|That afternoon
খবর|News
হেরে গিয়ে মোতালেব চেয়ারম্যান লোক জড়ো করছেন!|Having lost, Chairman Motaleb is gathering men!
ভোট কেনার প্রমাণে নির্বাচন কমিশন তদন্ত শুরু করেছে।|The election commission is looking into the vote buying.
বাজারে মারামারি! মানুষকে সরান, পুলিশ ডাকুন, আহতকে ধরুন, নাকি সরে যাবেন — আপনার সিদ্ধান্ত|A fight in the bazaar! Clear people away, call the police, help the injured, or leave — you decide
করিম সাহেব নতুন চেয়ারম্যান। মারামারি থেমেছে|Karim is the new chairman. The fighting has stopped
করিম সাহেব জিতেছেন। মোতালেবের লোকজন ক্ষেপে আছে|Karim has won. Motaleb's men are furious
মোতালেব আবার চেয়ারম্যান। বিজয় মিছিল চলছে|Motaleb is chairman again. The victory procession is on
মানুষের মনের কথা|What people think
এই ধাপটা বাদ দিয়ে পরের ধাপে যাবেন?|Skip this step and go to the next?
হ্যাঁ, বাদ দিন|Yes, skip it
না, এই কাজটাই করব|No, I will do this one
আব্দুল করিম রূপনগরের নতুন চেয়ারম্যান।|Abdul Karim is the new chairman of Rupnagar.
মোতালেব হোসেন আবার চেয়ারম্যান।|Motaleb Hossain is chairman again.
ভোট কেনার প্রমাণে মোতালেবের বিরুদ্ধে তদন্ত চলছে।|Motaleb is being investigated for buying votes.
আপনি মানুষকে মারামারি থেকে সরিয়েছেন; গ্রামের লোক তা ভুলবে না।|You led people away from the fight; the village will not forget it.
আপনার ফোনে পুলিশ সময়মতো এসেছিল।|Thanks to your call the police came in time.
মারামারিতে জড়িয়ে আপনার বদনাম হয়েছে।|Joining the fight has cost you your good name.
ক্ষমতার পাশে থেকে আপনি জিতেছেন, কিন্তু সবাই তা দেখেছে।|You won beside the powerful, but everyone saw it.
আপনার পক্ষ হেরে গেছে।|Your side lost.
করিম সাহেব হেরেছেন, কিন্তু আপনি শেষ পর্যন্ত তাঁর পাশে ছিলেন।|Karim lost, but you stood by him to the end.
আপনার পরিশ্রমে গ্রামে নতুন দিন এল।|Your work brought the village a new day.
আপনি সব দেখেছেন, পক্ষ নেননি।|You saw it all and took no side.
ভোটের আগের রাতে আপনি খাম বিলি করেছিলেন, মানুষ তা মনে রাখবে।|You handed out envelopes the night before the vote, and people will remember.
গ্রেপ্তার:|Arrested:
নির্বাচনের কাজ|Election work
ক্ষমতার লড়াই · শেষ|Fight for Power · The end
তালগাছ|Palm Tree
আনারস|Pineapple
ঠিক আছে|OK
ইউনিয়ন চেয়ারম্যান|Union chairman
সাবেক চেয়ারম্যান|Former chairman
মোতালেব হোসেন|Motaleb Hossain
আব্দুল করিম|Abdul Karim
মোতালেব|Motaleb
চেয়ারম্যানের কাজ|Work for the chairman
বাড়ি গিয়ে অভিযোগ শুনুন|Visit the house and hear the complaint
ফিরে গিয়ে জানান|Go back and report
হাত-মুখ ধুয়ে নিন|Wash your hands and face
হাত-মুখ ধোয়া হলো|Hands and face washed
মিশন শুরু করুন — ক্ষমতার লড়াই|Start mission — Fight for Power
কাজ বুঝে নিন|Get your task
কার্যালয়|Office
আগে পোস্টার, তারপর মাইকে প্রচার, তারপর ঘরে ঘরে যাওয়া। শুরু হোক পোস্টার দিয়ে।|First posters, then the loudspeaker, then door to door. Let us start with posters.
নির্বাচন নিয়ে জিজ্ঞেস করুন|Ask about the election
পোস্টার নিন|Take posters
৫টি পোস্টার নিলেন|You took 5 posters
পোস্টার লাগান|Put up a poster
দরজায় টোকা দিয়ে খাম দিন|Knock and hand over the envelope
খাম ফিরিয়ে দিল!|They gave the envelope back!
খাম নিল|They took the envelope
ভিডিও করে প্রমাণ রাখুন|Film it as evidence
আপনাকে দেখে ফেলেছে!|They have seen you!
ভিডিও করতে দেখে চেয়ারম্যান আপনাকে দল থেকে বের করে দিলেন|The chairman saw you filming and threw you out
করিম সাহেবকে প্রমাণ দিন|Give Karim the evidence
চেয়ারম্যানের দলে আপনার আর জায়গা নেই|There is no place for you in the chairman's party any more
থানায় ফোন করে জানান|Phone the police station
থানা অভিযোগ নিয়েছে, নির্বাচন কর্মকর্তাকে জানানো হবে|The police took the complaint and will tell the election officer
প্রমাণ চেপে যান|Keep quiet about it
আপনি কাউকে কিছু বললেন না। ভিডিওটা আপনার কাছেই রইল|You told nobody. You still have the video
দুই পক্ষকে শান্ত করুন|Calm both sides
পরিচয় দিয়ে ব্যালট নিন|Give your name and take a ballot
ব্যালট পেপার। সিল কোথায় দেবেন?|Ballot paper. Where do you stamp it?
তালগাছ — মোতালেব হোসেন|Palm Tree — Motaleb Hossain
আনারস — আব্দুল করিম|Pineapple — Abdul Karim
ভোট নষ্ট করব|Spoil the ballot
আপনার ভোট বাক্সে পড়েছে|Your vote is in the box
পুলিশে ফোন করুন|Call the police
পুলিশ আসছে!|The police are coming!
মানুষকে সরিয়ে নিন|Lead people away
জনকে নিরাপদে পাঠালেন|people sent to safety
সবার সামনে ভিডিও দেখান|Show everyone the video
ভিডিও দেখে মোতালেবের কয়েকজন লোক সরে পড়ল|Seeing the video, some of Motaleb's men slipped away
ভাঙা কার্যালয় ঠিক করুন|Repair the wrecked office
মেরামত|Repairs
চেয়ারম্যানের কাজ নিন|Take work from the chairman
অভিযোগ শুনুন|Hear the complaint
অভিযোগ জানান|Report the complaint
গ্রামের কাজ|Village work
এই ধাপ শেষ|Step finished
ধাপ বাদ দিন ▸|Skip step ▸
চেয়ারম্যানের লোকেরা আপনাকে হারিয়ে দিল|The chairman's men beat you
মাফ চান|Apologise
ধানের আল|Paddy ridge
মাঠের বাঁক|Bend in the fields
পুকুরপাড়|Pond side
ছায়াঘেরা পথ|Shady path
বাড়ির চাল|Roofs
গাছঘেরা পাড়া|Hamlet in the trees
নদীর সেতু|River bridge
নতুন পাড়া|New neighbourhood
নতুন বাড়ি|New houses
সরিষা ক্ষেত|Mustard field
মাদ্রাসা|Madrasa
সিএনজি স্ট্যান্ড|CNG stand
রিকশা স্ট্যান্ড|Rickshaw stand
ঘাট|Ghat
মসজিদ|Mosque
স্কুল|School
হাসপাতাল|Hospital
থানা|Police station
খেলুন|Play
`
// What is put together from parts that stand in another order.
const RULES=[[/^(.+) \(শেষ\)$/,'$1 (done)'],[/^সিগারেট ধরান \((.+?)টা\)/,'Light a cigarette ($1)'],[/^পোস্টার নিন \((.+)\)/,'Take posters ($1)'],[/^(.+)ের সাথে ঘরে ঘরে যান, মানুষের কথা শুনুন/,'Go door to door with $1 and listen'],[/^✔ (.+) শেষ$/,'✔ $1 done'],[/^(.+)-কে সরিয়ে আনুন$/,'Lead $1 away'],[/^(.+) খান (Tk .*)$/,'Eat $1 $2'],[/^(সাইকেল|রিকশা|ভ্যান|ঠেলাগাড়ি|সিএনজি|ইজিবাইক|অটোরিকশা|ট্রাক্টর|পাওয়ার টিলার|মোটরসাইকেল) তুলুন/,'Lift the $1'],[/^(সাইকেল|রিকশা|ভ্যান|ঠেলাগাড়ি|সিএনজি|ইজিবাইক|অটোরিকশা|ট্রাক্টর|পাওয়ার টিলার|মোটরসাইকেল) ধরুন/,'Push the $1'],[/^(সাইকেল|রিকশা|ভ্যান|ঠেলাগাড়ি|সিএনজি|ইজিবাইক|অটোরিকশা|ট্রাক্টর|পাওয়ার টিলার|মোটরসাইকেল) চালান/,'Ride the $1']]
const B=/[\u0980-\u09ff]/,same=s=>s.normalize('NFC').replace(/ড়/g,'ড়').replace(/ঢ়/g,'ঢ়').replace(/য়/g,'য়')
const book=new Map(BOOK.trim().split('\n').map(l=>{const i=l.indexOf('|');return [same(l.slice(0,i)),l.slice(i+1)]}))
// The longest first, and never in the middle of a word.
const keys=[...book.keys()].sort((a,b)=>b.length-a.length),esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const part=new RegExp('(?<![\\u0980-\\u09ff])(?:'+keys.map(esc).join('|')+')(?![\\u0980-\\u09ff])','g')
const rules=RULES.map(([r,t])=>[new RegExp(same(r.source)),t])
// Names and whatever is in no book: the same sounds in Roman letters.
const C=Object.fromEntries('ক=k খ=kh গ=g ঘ=gh ঙ=ng চ=ch ছ=ch জ=j ঝ=jh ঞ=n ট=t ঠ=th ড=d ঢ=dh ণ=n ত=t থ=th দ=d ধ=dh ন=n প=p ফ=f ব=b ভ=bh ম=m য=j র=r ল=l শ=sh ষ=sh স=s হ=h'.split(' ').map(p=>p.split('='))),W=Object.fromEntries('অ=o আ=a ই=i ঈ=i উ=u ঊ=u ঋ=ri এ=e ঐ=oi ও=o ঔ=ou'.split(' ').map(p=>p.split('='))),K=Object.fromEntries('া=a ি=i ী=i ু=u ূ=u ৃ=ri ে=e ৈ=oi ো=o ৌ=ou'.split(' ').map(p=>p.split('=')))
function roman(word){
 const u=[];for(let i=0;i<word.length;i++){const ch=word[i];let c=C[ch];if(c&&word[i+1]==='\u09bc'){c=ch==='য'?'y':'r';i++}
  if(c){const join=word[i+1]==='\u09cd';if(join)i++;const v=!join&&K[word[i+1]];if(v)i++;u.push({c,v:join?'':v||null,join})}
  else if(W[ch])u.push({c:'',v:W[ch]});else if(ch==='ং')u.push({c:'ng',v:''});else if(ch==='ৎ')u.push({c:'t',v:''});else if(ch==='ঃ'||ch==='ঁ'||ch==='\u09cd'||ch==='\u09bc')continue;else if(K[ch])u.push({c:'',v:K[ch]})}
 const n=u.length
 // The vowel nobody writes: silent at the end, and between two that are spoken.
 for(let i=n-1;i>=0;i--)if(u[i].v===null){const a=u[i-1],b=u[i+1];u[i].v=i&&!a.join&&(a.v!==''||a.c==='ng')&&(!b||b.v&&b.c&&i>1-!!a.v)?'':'o'}
 return u.map(x=>x.c+x.v).join('')
}
const kept=new Map()
/** The same in English. Nothing else is touched. */
export function en(text){
 if(!B.test(text)&&!/।/.test(text))return text
 text=text.replace(/৳ ?/g,'Tk ');if(!B.test(text)&&!/।/.test(text))return text
 let t=kept.get(text);if(t!==undefined)return t
 t=same(text);const core=t.trim()
 // Things set side by side are said one by one.
 if(!book.has(core)&&/ · /.test(t)&&!rules.some(([r])=>r.test(core))){t=t.split(' · ').map(en).join(' · ');kept.set(text,t);return t}
 if(book.has(core))t=t.replace(core,book.get(core))
 else{
  for(const [r,to] of rules)if(r.test(core)){t=core.replace(r,to);break}
  // A sentence the book does not know is not put half into one tongue, half in the other.
  const mixed=t.replace(/([০-৯])(?:টি|টা)(?![\u0980-\u09ff])/g,'$1').replace(part,k=>book.get(k)),left=mixed.match(/[\u0980-\u09e5\u09f0\u09f1\u09fc-\u09ff]{2,}/g)?.length||0
  if(left<3)t=mixed
  t=t.replace(/[\u0980-\u09e5\u09f0-\u09f1\u09fc-\u09ff]+/g,roman).replace(/।/g,'.').replace(/(^|[.!?] +)([a-z])/g,(_,a,b)=>a+b.toUpperCase())
 }
 t=t.replace(/[০-৯]/g,d=>d.charCodeAt(0)-0x9e6)
 if(kept.size>800)kept.clear();kept.set(text,t);return t
}
const html=s=>B.test(s)?s.replace(/[^<>"'`=]*[\u0980-\u09ff][^<>"=]*/g,en):s
if(typeof Node!=='undefined'&&!Node.prototype.spoken){
 Node.prototype.spoken=true;const was=new WeakMap(),quiet=n=>n.nodeName==='STYLE'||n.nodeName==='SCRIPT'
 const over=(proto,name,make)=>{const d=Object.getOwnPropertyDescriptor(proto,name);if(d?.set)Object.defineProperty(proto,name,{...d,...make(d)})}
 over(Node.prototype,'textContent',d=>({
  set(v){const t=typeof v==='string'&&B.test(v)&&!quiet(this)?en(v):v;d.set.call(this,t);if(t===v)was.delete(this);else was.set(this,[v,t])},
  get(){const t=d.get.call(this),w=was.get(this);return w&&w[1]===t?w[0]:t}}))
 over(Element.prototype,'innerHTML',d=>({set(v){d.set.call(this,typeof v==='string'&&!quiet(this)?html(v):v)}}))
 over(Element.prototype,'ariaLabel',d=>({set(v){d.set.call(this,typeof v==='string'?en(v):v)},get(){return d.get.call(this)}}))
 const {insertAdjacentHTML,setAttribute}=Element.prototype
 Element.prototype.insertAdjacentHTML=function(at,v){return insertAdjacentHTML.call(this,at,html(v))}
 Element.prototype.setAttribute=function(n,v){return setAttribute.call(this,n,typeof v==='string'&&(n==='aria-label'||n==='title')?en(v):v)}
}
