# Safe Landing

Land where Chandrayaan-3 landed. You fly the same steps, on ground rebuilt from NASA orbiter data, with 22 seconds to find a safe spot. Then an AI lands on the same site, and you compare scores.

![Welcome screen](docs/welcome.jpg)

**Track:** Open Innovation, ForgeHacks December 2026

## Watch the demo
[![Play the demo video](docs/video.jpg)](https://anshulpatil2808-web.github.io/safe-landing/docs/demo.mp4)

## Try it
**[Play it in your browser](https://anshulpatil2808-web.github.io/safe-landing/web/)**. Nothing to install. To run your own copy, open `web/index.html`.

- **Fly it yourself:** choose your descent angle from a 100 km orbit, keep the thrust in the green zone while braking (up and down keys, or drag the gauge), unfold the legs (L), tap a landing spot within 22 seconds, then match the fall speed down to a soft touchdown. You get a score out of 100.
- **Watch the AI land:** danger shows in red, and the target moves as the AI gets a better look.
- **AI help:** see what the AI sees while you fly. It costs 10 points.
- **Shiv Shakti Point:** the real ground around Chandrayaan-3's landing site, from NASA's Lunar Reconnaissance Orbiter.
- **Eight more areas:** quiet plain, boulder field, winding valley, giant crater, mountains, collapsed lava tunnels, a recent impact, and a low Sun with long shadows. Every visit builds new ground.
- **Three newer areas:** the cratered far side, a knife-edge ridge, and volcanic domes.
- **What if?** Nine harder landings. In four of them it is pitch dark, and a laser under the lander feels the ground one dot at a time. The others are a lunar eclipse, blinding dust, dead instruments, almost no fuel, and two dead engines. In the dark you can also watch the computer land by laser. The camera AI does not fly any of these.
- **Harder to read on purpose:** when you fly, the ground looks darker than in the AI's picture, by a different amount in each place, and laser dots fade after a few seconds. The one-minute challenge is not darkened.
- **Lose, and the game roasts you:** crash, fly away from the Moon, or leave orbit too steep or too flat.

![Choosing a landing spot, with the AI's danger map](docs/hover.jpg)
![Rough braking](docs/braking.jpg)
![Touchdown, and the rover rolls out](docs/touchdown.jpg)

![After each landing, a map of the true danger](docs/what-was-there.jpg)

- **One-minute challenge:** straight to the hover over the giant crater, then see if you beat the AI.
- **What was really there:** after every landing, a map shows the true danger, what the AI called dangerous, and where you both went.
- **Easy:** a green zone shows the thrust to hold, and the lander steers to the spot you choose.
- **Hard:** no hints and no green zone. You tilt the lander to steer, stop its sideways drift yourself, and the engines answer a moment late, as real ones do.
- **Share my result:** copies your score so you can send it to a friend.
- **You against the AI:** you both get a score out of 100, on the same site.
- **Your own photo:** test the AI on a real Moon picture (experimental).

## What players told us
Three friends played it on 27 December 2026. One wrote "Good game" and one wrote "CRAZY work". The third played on a phone, liked the 3D, and gave us a list. We changed the game because of it:

| What they said | What we changed |
|---|---|
| The 3D view needs more space on a phone, and the panels block it | On phones the flight display is now one line of numbers, and the panels are see-through or gone |
| Some pop-ups get cut off | Every panel now fits a small screen, and scrolls if it has to |
| It lags while choosing where to land | On slow phones and high-resolution screens the game draws fewer pixels by itself, so the picture gets less sharp but moves better. We haven't measured it on their phone yet |
| Show possible landing points clearly | We tried three marked spots, then took them out, because choosing the spot yourself is the point of the game |

The scores friends told us were about 90, 86, 85 and 50 out of 100. We heard these from them and didn't record them, so treat them as rough. They played before we made the ground harder to read. This is a very small test.

## Why
A Moon lander has seconds to find safe ground, and no pilot. In September 2019, India's Vikram lander crashed. Chandrayaan-3 landed in August 2023 with cameras to help it avoid hazards. Many new missions are headed for the south pole, where the Sun stays low and shadows hide the ground.

## The mission
| Step | In the game | Chandrayaan-3 |
|---|---|---|
| Leave orbit | slow down at 100 km until the lowest point is about 30 km, with real orbit maths | our own simpler version |
| Rough braking | 1,680 to 358 m/s, 30 to 7.4 km | same figures |
| Hold steady | tilt held, height measured | 10 seconds |
| Fine braking | turn upright, unfold the legs | down to 800 m |
| Hover and look | 150 m, 22 seconds to choose | up to 22 s at 150 m, looking for a safe spot |
| Final descent | slows to 1 m/s | 1 m/s from 10 m |

Figures come from published accounts of the landing ([arXiv 2605.29412](https://arxiv.org/abs/2605.29412) and press reports). Braking is shortened from minutes to seconds, and the step where the legs unfold is the game's own choice.

## How it works
![How it works](docs/how-it-works.png)

1. **Ground** (`web/moon.js`): builds hills, craters and boulders, lit by the Sun with cast shadows. Shiv Shakti Point (`web/vikram.js`) is real: large shapes come from NASA's 3 m height map, and detail smaller than about 25 m is estimated from the shading in a 1 m photo (`train/real_site.py`).
2. **AI** (`web/ai.js`, `web/model.js`): a 10-layer U-Net sees a 128 x 128 m camera picture, never the heights. It gives a danger score to every square metre. It runs in plain JavaScript in its own thread.
   It trained on 16,000 computer-made sites and 4,000 pieces of real ground cut from a NASA strip 23 km wide.
3. **Pilot** (`web/pilot.js`): picks the reachable spot with the most safe ground around it, looks again all the way down, and switches only when the new spot is clearly better. It locks the target at 16 m.
4. **Flight:** Moon gravity, engine limits and fuel. A landing fails if the ground tilts over 10 degrees, a bump is over 50 cm, or the lander touches down too fast.
5. **Touchdown** (`web/physics.js`): the lander becomes a solid body on four sprung legs in Moon gravity (1.62 m/s²). Each foot pushes, grips and sinks into the soil, so the lander can settle, slide, or roll over on a slope. Loose grains and stones fly in arcs with no air to slow them. When a landing breaks the limits, the code picks which legs give way, and the simulation does the rest. It shows what happens next, but it never changes the score. `node train/physics_test.js 6` drops it on hundreds of test spots.

![A bad landing in the giant crater: the slope rolls the lander over](docs/crash.jpg)

## Results
360 simulated landings on ground the AI never trained on, 40 in each of the first nine areas. The same sites were used for every column.

| How the spot is chosen | Safe |
|---|---|
| **Our AI**, full landing | **341 of 360 (95%)** |
| Our AI, first look only | 339 of 360 (94%) |
| Straight down to the planned spot, full landing | 160 of 360 (44%) |
| Smoothest-looking spot in the picture | 192 of 360 (53%) |
| A random spot in reach | 51% |

The three newer areas were tested the same way, 20 landings each: the AI landed safely in 59 of 60, straight down in 26 (`node train/extra_places.js far,ridge,domes`).

"First look", "smoothest" and "random" are a fair match: one picture from the hover, the same 50 m reach, and a check that the chosen spot is safe. The smoothest spot is a trap: deep shadow looks smooth. Under a low Sun, that rule was right only 10 times out of 40.

| Landing area | Our AI | Straight down | Smoothest spot |
|---|---|---|---|
| **Shiv Shakti Point (real)** | 40 of 40 | 38 of 40 | 40 of 40 |
| Quiet plain | 40 of 40 | 26 of 40 | 34 of 40 |
| Boulder field | 36 of 40 | 14 of 40 | 20 of 40 |
| Winding valley | 39 of 40 | 0 of 40 | 7 of 40 |
| Giant crater | 36 of 40 | 3 of 40 | 17 of 40 |
| Mountains | 37 of 40 | 25 of 40 | 19 of 40 |
| Collapsed tunnels | 37 of 40 | 20 of 40 | 29 of 40 |
| Recent impact | 38 of 40 | 11 of 40 | 16 of 40 |
| Low Sun | 38 of 40 | 23 of 40 | 10 of 40 |

The AI matters most in the giant crater and the winding valley. All 19 of its failures were slopes over the 10 degree limit. Every flight is listed in [train/test_flights.json](train/test_flights.json).

**Reading the real ground.** At Shiv Shakti Point the AI finds 69% of the dangerous spots, and 87% of what it marks is right. An earlier version, without real ground in its training, found 98% but only 24% of its marks were right (`node train/site_test.js 40 train/model_before_real_ground.js`). We chose fewer false alarms, because an AI that calls everything dangerous can't pick a spot.

**A second real place, and it did badly.** We tested the same AI on the Taurus-Littrow valley, where Apollo 17 landed. It never trained there. This time, safe and unsafe came only from NASA's 3 m height map, which is made from stereo pictures, so nothing was estimated from the photo the AI sees.

| One look, 360 random windows | Safe spot chosen |
|---|---|
| Our AI | 304 of 360 (84%) |
| A random spot | 82% |
| The middle | 294 of 360 (82%) |
| Smoothest-looking spot | 291 of 360 (81%) |

It found only 12% of the dangerous ground there, and 33% of its warnings were right. All 56 bad choices were on slopes that were too steep, and in 4 of those windows there was no safe spot in reach. We thought the light was the reason: the Sun was about 45 degrees up in this photo, and the AI trained on 9 to 40 degrees. So we trained a second version with 4,500 extra high-Sun sites. It found more of the danger there (22%, and 42% of its warnings were right), but it chose a safe spot in 303 of 360 windows, no better than 304. We had decided beforehand to switch only if it beat 304, so the game keeps the first version. The second one is in `train/model_high_sun.js`. The 3 m map also misses small craters, so some warnings may be right but can't be checked. For now, the AI should not be trusted far from the light and ground it trained on.

### What these numbers don't show
- Shiv Shakti Point is an easy place to land: about 98% of it is safe, because ISRO chose well. It shows the AI can read real ground, not that it saves the lander there.
- Fine detail at the real site comes from the shading in the same photo the AI looks at, so that test is not fully independent. The training ground is from the same NASA strip, at least 1 km away.
- The AI's score out of 100 includes 40 marks for orbit, braking and legs, which the autopilot always gets.
- The AI sees only the picture. The autopilot also knows its exact height, as a lander does from its altimeter.

## Limits
- The laser in the dark landings is a pretend one: it reads our own ground heights with a few centimetres of error. It landed safely in all 80 test flights, where going straight down worked in 39 (`node train/extra_places.js dark,darkcrater,darkpeaks,darkpits`). It says nothing about the camera AI.
- The descent angle you choose changes your score, and a bad one ends the flight, but braking always starts from 30 km and 1,680 m/s.
- Braking is a simplified, shortened stage. The full flight simulation starts at the 150 m hover.
- The flight is simulated. It has not been tested on real landing footage or hardware.
- At Shiv Shakti Point, rocks too small for the 1 m photo are missing, so real ground is harsher than ours.
- It uses one camera. Real landers also use lasers and radar.
- It expects sunlight from the left of the picture.

## Train it yourself
```
node train/make_data.js 5000000 800 data/val 8
node train/make_data.js 100000 16000 data/train 8
python train/strip.py                 # reads an 80 MB strip of NASA data
python train/real_blocks.py data/nasa 160 && node train/make_real.js data/nasa data/real
python train/train.py data 9000       # needs numpy and torch, uses a GPU if there is one
node train/make_data.js 7100000 4500 data/high 7 high && python train/train.py data 6500 2700 web/model.js train/model_high_sun.js   # the second version we didn't use
node train/fly.js 40 8                # flies the test landings
node train/baselines.js 40            # the two simple rules, run after fly.js
node train/one_look.js 40             # the AI's first look only
node train/site_test.js 40            # checks the AI at the real site
python train/second_strip.py && python train/second_site.py data/apollo17 360 && node train/second_site.js data/apollo17   # the second real place
python train/real_site.py data/nasa web/vikram.js   # rebuilds the real site
```

## Built with
JavaScript, three.js, Python and PyTorch, during ForgeHacks December 2026. AI coding tools (Claude) were used to build it.

## Credits
- Moon data: NASA/GSFC/Arizona State University, LROC products NAC_DTM_VIKRAMSITE1 and M1443025251, and NAC_DTM_APOLLO17_10 and M1212869689 for the second test.
- Earth: NASA Blue Marble, with computer-made clouds.
- Sound: made in the browser, no recordings.
- Fonts: B612, first made for aircraft cockpits, and Michroma (both SIL Open Font License, see `web/fonts`).
- 3D library: three.js (MIT License).
