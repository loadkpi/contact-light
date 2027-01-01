# Contact Light · Owner release kit

The game and repository are public. The X post and YC entry are drafts for the owner. Use the project deadline of **January 4, 2027**. Check the signed-in form and open each public link signed out before submitting.

## X draft

> Real lunar terrain. Real Apollo 11 voices. Can you land it?
>
> In Contact Light, you take control of Eagle at 410 feet. Clear West Crater, brake before the dust hides the ground, then compare your landing with Apollo 11.
>
> Play on desktop → https://loadkpi.github.io/contact-light/

Attach the approved local `data/raw/contact-light-rough.mp4` (1080p, 40.6 seconds, marker hidden). Check the first line is visible in the preview, listen for the radio at contact and check the map at the end. [Shot timings](DAY-7.md). The web preview uses the same edit at 540p. The approved cut shows SAFE LANDING. The same inputs now earn BETTER THAN ARMSTRONG under the time-based rule. Keep the master out of Git.

**Video description**

A simulated lunar descent switches between the pilot’s window and a view behind Eagle. Its shadow moves across craters. Dust hides the surface. The blue contact light comes on and the crew reports landing. A 2011 orbital image compares the two landing positions. The audio is Apollo 11 mission radio.

## YC submission draft

**Title**  Contact Light — Apollo 11, The Final Descent

**Short description**

Fly Eagle over real lunar terrain with the Apollo 11 crew on the radio. Land before fuel runs out and compare your touchdown with theirs.

**Technical description**

I built a desktop WebGL 2 game with Astra. A 47-second reconstructed approach hands you the controls at 410 feet. LROC elevation and imagery blend into broader LOLA relief. The in-game ground has the later mission hardware removed. The comparison map retains the original orbital photograph.

A fixed-step simulation checks individual landing pads against terrain and boulders. Thrust, height and drift drive the dust. Recorded air-to-ground calls stay on the mission clock until the landing edit. A crash cuts the radio before the crew can report success. The result compares position, speeds, time and total propellant at cutoff. The top grade is a game challenge to land safely in the dashed zone at or below the Apollo 11 speed estimates with more than 30 seconds to reserve.

**Instructions for judges**

Use a desktop keyboard and click Start descent for radio. Space skips to takeover. S pitches back to brake. Start levelling with W before forward drift reaches zero. Q reduces descent. Press V for chase view, M to hide the practice marker. After a result, press Space when the retry prompt appears. Open the [landing replay](https://loadkpi.github.io/contact-light/?marker=0&replay=integrated) for the recorded inputs used in the clip. Press G or click Back to game to take control at 410 feet.

## Submission links

| Destination | Value |
|---|---|
| Game URL | [Play Contact Light](https://loadkpi.github.io/contact-light/) |
| Source URL | [GitHub repository](https://github.com/loadkpi/contact-light) |
| Prompts | [Prompt history](https://github.com/loadkpi/contact-light/blob/main/docs/PROMPTS.md) |
| Sources | [Sources and credits](https://github.com/loadkpi/contact-light/blob/main/SOURCES.md) |
| X post | Copy the public status permalink after posting |

Check every link signed out before using the [YC entry form](https://astra-games.ycombinator.com/?submit=1). Use the game as the main link. Supply source and prompt history and associate the X post, editing the entry if necessary. Follow the [public YC instructions](https://astra-games.ycombinator.com/llms.txt) and the actual form. Save the confirmation and entry URL.

Credit LROC NASA / GSFC / Arizona State University, LOLA NASA / GSFC / MIT, NASA radio via DVIDS 32156 and Three.js r180. Not affiliated with NASA.
