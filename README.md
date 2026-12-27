# Safe Landing

Land where Chandrayaan-3 landed. You fly the same steps, on ground rebuilt from NASA orbiter data, with 22 seconds to find a safe spot. Then an AI lands on the same site and gets the same marks.

![Welcome screen](docs/welcome.jpg)

**Track:** Open Innovation, ForgeHacks December 2026

## Try it
Open `web/index.html` in a browser. Nothing to install.

- **Fly it yourself:** keep the thrust in the green zone while braking (up and down keys, or drag the gauge), unfold the legs (L), tap a landing spot within 22 seconds, then match the fall speed down to a soft touchdown. You get a score out of 100.
- **Watch the AI land:** danger shows in red, and the target moves as the AI gets a better look.
- **AI help:** see what the AI sees while you fly. It costs 10 points.
- **Shiv Shakti Point:** the real ground around Chandrayaan-3's landing site, from NASA's Lunar Reconnaissance Orbiter.
- **Eight more areas:** quiet plain, boulder field, winding valley, giant crater, mountains, collapsed lava tunnels, a recent impact, and a low Sun with long shadows. Every visit builds new ground.

![Choosing a landing spot, with the AI's danger map](docs/hover.jpg)
![Rough braking, with Earth behind](docs/braking.jpg)

- **Same marks for both:** the AI is scored out of 100 with the same rules as you, on the same site.
- **Your own photo:** test the AI on a real Moon picture (experimental).

## Why
A Moon lander has seconds to find safe ground, and no pilot. In September 2019, India's Vikram lander crashed. Chandrayaan-3 landed in August 2023 with cameras to help it avoid hazards. Many new missions are headed for the south pole, where the Sun stays low and shadows hide the ground.

## The mission
| Step | In the game | Chandrayaan-3 |
|---|---|---|
| Rough braking | 1,680 to 358 m/s, 30 to 7.4 km | same figures |
| Hold steady | tilt held, height measured | 10 seconds |
| Fine braking | turn upright, unfold the legs | down to 800 m |
| Hover and look | 150 m, 22 seconds to choose | up to 22 s at 150 m, looking for a safe spot |
| Final descent | slows to 1 m/s | 1 m/s from 10 m |

Figures come from published accounts of the landing ([arXiv 2605.29412](https://arxiv.org/abs/2605.29412) and press reports). Braking is shortened from minutes to seconds, and the step where the legs unfold is the game's own choice.

## How it works
1. **Ground** (`web/moon.js`): builds hills, craters and boulders, lit by the Sun with cast shadows. Shiv Shakti Point (`web/vikram.js`) is real: large shapes come from NASA's 3 m height map, and detail smaller than about 25 m is estimated from the shading in a 1 m photo (`train/real_site.py`).
2. **AI** (`web/ai.js`, `web/model.js`): a 10-layer U-Net sees a 128 x 128 m camera picture, never the heights. It gives a danger score to every square metre. It runs in plain JavaScript in its own thread.
   It trained on 16,000 computer-made sites and 4,000 pieces of real ground cut from a NASA strip 23 km wide.
3. **Pilot** (`web/pilot.js`): picks the reachable spot with the most safe ground around it, looks again all the way down, and switches only when the new spot is clearly better. It locks the target at 16 m.
4. **Flight:** Moon gravity, engine limits and fuel. A landing fails if the ground tilts over 10 degrees, a bump is over 50 cm, or the lander touches down too fast.

## Results
**At Shiv Shakti Point.** The AI trained on real ground too, but never on anything within about 1 km of the landing point. On that unseen ground it finds 69% of the dangerous spots, and 87% of what it marks really is dangerous. An earlier version, trained only on computer-made ground, was right just 24% of the time there.

**On computer-made ground.** On 800 separate pictures it finds 80% of dangerous ground, and 89% of what it marks is right.

Full test landings are running, and their results will be added here.

## Limits
- Braking is a simplified, shortened stage. The full flight simulation starts at the 150 m hover.
- The flight is simulated. It has not been tested on real landing footage or hardware.
- At Shiv Shakti Point, rocks too small for the 1 m photo are missing, so real ground is harsher than ours.
- Our "true danger" at the real site comes from that rebuilt ground, not from a survey on the Moon.
- It uses one camera. Real landers also use lasers and radar.
- It expects sunlight from the left of the picture.

## Train it yourself
```
node train/make_data.js 5000000 800 data/val 8
node train/make_data.js 100000 16000 data/train 8
python train/strip.py                 # reads an 80 MB strip of NASA data
python train/real_blocks.py data/nasa 160 && node train/make_real.js data/nasa data/real
python train/train.py data 9000       # needs numpy and torch, uses a GPU if there is one
node train/fly.js 40 8                # flies the test landings
node train/site_test.js 40            # checks the AI at the real site
python train/real_site.py data/nasa web/vikram.js   # rebuilds the real site
```

## Built with
JavaScript, three.js, Python and PyTorch, during ForgeHacks December 2026. AI coding tools (Claude) were used to build it.

## Credits
- Moon data: NASA/GSFC/Arizona State University, LROC products NAC_DTM_VIKRAMSITE1 and M1443025251.
- Earth: NASA Blue Marble, with computer-made clouds.
- Fonts: B612, first made for aircraft cockpits, and Michroma (both SIL Open Font License, see `web/fonts`).
- 3D library: three.js (MIT License).
