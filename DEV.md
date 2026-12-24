# Tiny Bug Hunter: how the code is laid out

A first-person game in the browser: you are Buck Fuggs (its working title too), 6 cm tall, hunting giant bugs in ordinary rooms. Plain files, no build
step, no libraries, nothing downloaded: `index.html` runs straight from `file://` in Chrome. A push to master puts it on GitHub Pages
(`.github/workflows/pages.yml`: only index.html, preview.jpg, js/, levels/ and the lightmaps' and textures' .js are served;
`preview.jpg` is the picture a shared link shows: a headless-Chrome shot, 1200 x 630, of the title screen over the kitchen with the panels hidden). The pictures, textures
and sounds are all made by the code.

Modes: **Campaign** (two levels: the kitchen, tools found one by one, a queen to beat; then the garage, where the Widow hangs
over the loft), the sandbox's **Hunt** in a whole house at night, the bungalow or the farmhouse, or in one room, the gamer's den, the Roach Kingdom (an attic bedroom) or the workshop (find and destroy
the nests; you start with your fists and find the weapons, and jars of bug poison, lying about the house), and the **Deathmatch**
(Greg 12-18, in Waves' place: you against three exterminators, first to 10 frags, in an arena the menu picks: the gamer's den, the Roach
Kingdom, the workshop, the kitchen or the worksite (its own level, only an arena), any room with a bots' map, `ARENAS` in js/core.js). `?mode=campaign|hunt|deathmatch`,
or the radio buttons in the menu. Until `levels/house.js` exists the sandbox modes fall back to the kitchen;
`&level=kitchen` forces that (any level's name does: `?mode=campaign&level=garage`, `?mode=hunt&level=farmhouse`, `?mode=hunt&level=den`, `?mode=hunt&level=kingdom`, `?mode=hunt&level=workshop`).
The menu (index.html's `#menu`, the title screen, the pause menu and the end of a game) has the logo and the big buttons on the left
and four tabs on the right: Game, Options, Controls and Pests (the Pest Guide, drawn by js/tilt.js) (`showTab` in `js/core.js`; `#menu`'s class is `m-title`, `m-pause`, `m-win`
or `m-over`). Its radio buttons are drawn as tiles and chips, the input hidden inside its label. The menu's two rows pick the campaign level (`S.campaign`) and the sandbox's house (`S.house`); `CAMPAIGN` and `HOUSES` in
`js/core.js` list them in order, and a campaign level that is won offers the next (`GAME.next()`: the "Next level" button, or Start on a controller; going on saves it as `S.campaign`, so the Campaign opens there next time).

## Files

Classic `<script>` files in one shared global scope, loaded in this order (ES modules do not load from `file://`).

| file | what it holds | adds to |
|---|---|---|
| `js/meshkit.js` | building meshes from code (pure maths, no drawing; also loaded by `bake.js` in Node) | `window.MeshKit` |
| `levels/<name>.js` | a level: boxes, lights, where things are | `LEVELS.<name>` |
| `levels/house-<room>.js` | the house's furniture, a room to a file (`house-living`: the living room and its piano; `house-workshop`: the synth repair bench; `house-bedroom`: the bedroom and its closet; `house-bathroom`; `house-utility`: the furnace, water heater and laundry; `house-attic`: the stored things and the hidden room; `house-crawl`: the crawl space's junk and the dug hole); `house-courses`: the jumping courses; `house-secrets`: the first three secrets and the helpers the rooms' own use; `house-wiring`: the open outlets' frayed wires and the bug zapper; `house-clutter-<room>` (living, workshop, bedroom, bathroom, utility, attic): the household things lying about (brooms, cords, shelves and what stands on them) and the old food where small bugs feed (`L.food`); `house-hollows`: the hollow things to crawl into (a cardboard box, a grocery bag, a work boot, a laundry pile, a guitar amp, a keyboard bag, a trash can) and their pockets (`L.huddles`) | `LEVELS.house` |
| `levels/farmhouse.js`, `levels/farmhouse-down.js`, `levels/farmhouse-up.js`, `levels/farmhouse-secrets.js`, `levels/farmhouse-wiring.js`, `levels/farmhouse-hollows.js`, `levels/farmhouse-walls.js` | the sandbox's second house: its shell (two storeys, a staircase, a cellar, joists to crawl between the floors), its two furniture parts (ground floor and cellar; upstairs), its three secrets, its cables and live wires, its hollow things (an apple crate, a coal scuttle, a flour sack, a work boot, a hatbox, a laundry basket), and more behind its walls (from the parlour bookcase's top up through the hall wall and the joists into the bedroom, a mouse road through the joists to a hole over the clock, a hole from the stairs to the dresser, vents inside the walls for the wall dwellers) | `LEVELS.farmhouse` |
| `levels/den.js` | the sandbox's third place, the Gamer's Den: one messy gamer's bedroom and its closet at night (a desk with three monitors, the chair, the bed, a mini fridge, a mountain of trash bags and pizza boxes, a hoodie heap), its hollow things (an energy drink case, a shipping box, a trash can, a delivery bag, the hoodie heap, a gym bag), three sealed nests for the cutter; the Megaroach lives here (`L.stalker`, `L.megaroach`) | `LEVELS.den` |
| `levels/kingdom.js` | the sandbox's fourth place, the Roach Kingdom: a gamer's attic bedroom at dawn under a sloping roof (knee walls with low crawl spaces behind them, a flat ceiling with the attic over it, the joists under the floor, and a room below), after the lore of a famously filthy streamer's room: the dead rat "alarm clock" baking in the patch of morning sun on the floor, a hole in the ceiling and one in the floor under it (a broken board leans up out of the room below), five rotten burritos, a flag on the sloping ceiling, an L-shaped corner desk; six hollow things; the Megaroach and its end fight as in the den | `LEVELS.kingdom` |
| `levels/workshop.js` | the sandbox's fifth place, the Workshop: a repair workshop in a two-car garage at night, from a 3D plan of a real shop at real size, unbranded (the parts bays over the bench, the desk, the fridge, the 3D printer, an upright piano and a reed organ on dollies, a console organ, the built-in shelves by the garage door); its Big One always the wolf spider (`L.stalker: 'mother'`), no end fight; `tools/test-workshop.js` judges it |
| `levels/worksite.js` | the Deathmatch's fifth arena, the worksite (Greg 12-21: "something like an unfinished house"): a compact two-storey house half built, at night under work lights. Bare stud walls he walks between, fresh drywall that breaks, taped drywall that hides the hollow walls round the finished room, two shafts to climb inside the walls, a stair with no railing, joists and planks upstairs. `L.site` names the things js/worksite.js works. Its header has the plan, the ways and the three prizes | tools/test-worksite.js |
| `js/megaroach.js` | the end fight of the den and the kingdom: when the last nest of a Hunt is gone the Megaroach (js/prowler.js's big one there) bursts out of the trash and the Hunt is held until it dies; its shell, its charge, its flip, its belly, its rage (flight, roaches called), its bar; the same moves for the roaming Megaroach's brawls (`Megaroach.brawl`) | `Megaroach`, `BRAINS.megaroach`, a hold on `MODES.hunt.holds` |
| `levels/garage.js` | the campaign's second level: a garage by day, a car to get into, a loft, the Widow | `LEVELS.garage` |
| `js/matriarch.js` | the garage's boss, the Widow (a spider that sleeps over the loft, crosses the ceiling, drops on a thread, spits, lets her young fall), and her young | `BRAINS.matriarch`, `BRAINS.spiderling`, `DEFS`, `BUGNAME` |
| `lightmaps/<name>.js` | that level's baked light, written by `node bake.js <name>` | `LIGHTMAPS.<name>` |
| `lightmaps/<name>-fine.js` | the same light for the realistic look: finer, and with the way it comes from; written by `node bake.js <name> --fine`, fetched by js/real.js for the level being played (not in index.html) | `FINELIGHT.<name>` until it is taken |
| `js/core.js` | settings, mode and level, the world's boxes and collision, game state, sound, input, menu, helpers | globals below |
| `js/real.js` | the realistic look: its shaders, photo textures, the mirrored room, the depth and edge passes ("Drawing", below) | `REAL`, `Photos`, `Env`, `Depth`, `Post` |
| `textures/<name>.js` | a photo texture each, packed by `tools/pack-textures.py` | `PHOTOS.<name>` until they are taken |
| `js/render.js` | WebGL: the room (in chunks), lightmaps, flashlight (his, and the exterminators': `R.lamps`, the 3 nearest (a fragment shader's uniform budget), lit by every program's `lamps()`, stopped by walls and bodies; js/bots.js fills it, empty outside the Deathmatch), per-frame boxes, meshes (drawn instanced) | `R`, `M4` |
| `js/rig.js` | legs that step, body frames, for the models | `Rig` |
| `js/bugs.js` | the original bug thinking (campaign: a bug notices the player before it comes, a few come at a time, they give up; `LEGACY` holds the numbers) and the original box look (fallback) | `BRAINS.pose`, `LEGACY` |
| `js/models-insects.js` `js/models-crawlers.js` | how the bugs look | `MODELS` |
| `js/models-gear.js` | the weapon in hand, the pickups | `VIEWMODELS`, `PICKMODELS` |
| `js/nav.js` | where bugs can crawl (floors, walls, ceilings, cracks) and how to reach the player | `Nav` |
| `js/audio.js` | sound placed in the world | `Snd` |
| `js/piano.js` | a level's piano: a key walked on plays its note | |
| `js/ai.js` | the sandbox bugs' thinking | `AI`, `BRAINS` |
| `js/carve.js` | cutting holes; the cutter tool | `Carve`, `WEAPONS.cutter` |
| `js/hands.js` | bare hands (the fists) and the bug poison; the use key at a dead bug (Greg 12-18): a leg pulled off one with legs (`Hands.leg`, swung in place of a punch, `Hands.tune.leg`: 8 swings or 30 s, a roach's 4 damage at 12 cm, a bigger bug's longer and harder), else squished flat (`Kills.squish`); the press is then not a knock (js/secrets.js). `tools/test-bodies.js` | `WEAPONS.hands`, `Hands` |
| `js/rifle.js` | the Pin Rifle: one pin straight and far, pinned kills, the scope | `WEAPONS.rifle`, `Rifle` |
| `js/rocket.js` | the Bottle Rocket Launcher: a rocket that gathers speed, a blast that throws bugs, bodies and the player | `WEAPONS.rocket`, `Rocket` |
| `js/saltrifle.js` `js/swatter.js` `js/canair.js` `js/vacuum.js` `js/bugbomb.js` | the weapons added 12-17: the Salt Rifle, Flyswatter, Canned Air, Hand Vac, Bug Bomb (each file's header says how it works) | `WEAPONS.saltrifle`, `.swatter`, `.air`, `.vacuum`, `.bomb` |
| `js/cherry.js` | the Cherry Bomb (12-20), the Deathmatch's thrown explosive: fire throws a round red firecracker, its fuse lit; it bounces off walls, floors and bodies (`bounce`, `grip`), rolls, and goes off `fuse` (1.5) s after the throw wherever it is. The tell: sparks at the fuse, a fizz that climbs in pitch, a knock at each bounce, white blinking for the last `warn` s. The blast (`Cherry.blast(x, y, z, by)`): `dmg` 20 at the middle to 4 at `radius` 30 cm, measured to a body's side, nothing through a solid (as the rocket's), and the same to whoever threw it (him: in hearts at `Bots.tune.heart`, so 5 of 6 at his feet; a death by his own is one off his own). Kills are tagged `Hit.by = 'cherry'`. 2 come with the find, 4 at most (`Ammo.tune.guns.cherry`). Deathmatch only: dealt by `T.thrown` in js/deathmatch.js; the Hunt does not deal it and lays none of its packs (`Ammo.tune.weight.cherry` 0: js/ammo.js's `weighted()` and js/secrets.js's loot leave such a kind out). The exterminators use it (js/bots.js, `Bots.tune.cherry`; not a gun in hand, so no row in `Bots.GUN`): they fetch it as a thing lying about, throw one now and then at the one they fight and see (standing about, hurt, or `chance` of the time; 60 to 220 cm off; up on a perch too), each throw picked by dry runs (`Cherry.end(x, y, z, vx, vy, vz)`: where it would be when it goes off) over the angles up, thrown only if it ends within `near` of them, in the open, `safe` from itself; and they run from a lit one within `flee` cm after their skill's `react` s (along a wall that is in the way). Not done: throws round a corner at someone out of sight. A bomb with `by` (`Cherry.lob(x, y, z, vx, vy, vz, by)`) blames that exterminator and hurts him through `Bots.hurtHim`, as a rocket does. Its models in the hand, as a find and as a pack: `js/models-kit-d.js`. `tools/test-cherry.js` | `WEAPONS.cherry`, `Cherry`, `SLOT.cherry` |
| `js/usables.js` | the engine for things worked with the Use key (G, pad Y) in the Deathmatch's arenas, through `Secrets.uses` (Greg 12-21): kinds `move`, `swap`, `fire`, `burn`, `toss`, `pull`, `dark`, `lure`; who they hurt and whose frag it is, the prompt, the bots' links shut while a way is gone (`Ways.shut`), and the exterminators working them. Its header says how a table is written. `Use.act(name)`, `.state(name)`, `.on(name)`, `.jobs`, `.tune.bots`; `?use=name,name` works things as the match starts | tools/use-kit.js, tools/test-use-<arena>.js |
| `levels/<arena>-use.js` (den, kingdom, workshop, kitchen) | that arena's table of things, `L.use`, read only in the Deathmatch. It finds the level's own boxes by region, so the level as built, its lightmap and its bots' map do not change | `L.use` |
| `js/worksite.js` | the worksite's table for js/usables.js, and its fresh drywall: drywall that cracks then breaks (`Carve.cut`; a low hit makes a way through, a high one a slot; a punch or a blast does it too), the pocket door, the loft's hatch cover and the prize room's cover (slide, and back), the plywood by the loft's doorway, the plank across the stairwell, the bundle of 2x4s and the stepladder (fall, crush who is under, and all but the bundle are put back after a while), the nail gun on the floor, the table saw, the shop vac that throws whoever is at its nozzle into the utility room, and the breaker that puts the lights out (`R.dim`). `Worksite.tune` (every number a guess), `Worksite.act(name)`, `.state(name)`, `.strike(x, y, z, hard)` | tools/test-worksite.js |
| `js/props.js` | models of the rooms' things (Greg 12-21: "some items that lose their identity when made into blocks"), drawn in the place of the boxes they are built from; the kit their files are written with (`K`); a round thing made of a plus of boxes or of slabs side by side becomes a cylinder by itself. Looks only. `?noprops` shows the boxes (and leaves out what only the models draw: the stove's flames, the saw's blade) | `Props` |
| `levels/<name>-models.js` | a level's models: `LEVELS.<name>.models = K => { K.skin({ hide: [region], parts }) ... }` (the kitchen, the bungalow (`house-models`), farmhouse, den, kingdom, workshop, worksite) | |
| `js/nailer.js` | the Brad Nailer (12-21), the worksite's own gun (`here()`: only where `L.site` is; there it adds itself to the Deathmatch's `tune.guns`): a brad every 0.16 s, dead straight; a body it hits is pinned (`p.pinT`, `p.pinK`: js/player.js walks it slower for a moment, him and the exterminators alike); a brad that misses stays standing in the wall. Its own ammo (`Ammo.tune.guns.nailer`), key 7 with the Pin Rifle, `Bots.GUN.nailer`, its model. `Nailer.tune`, `Nailer.shoot(by, ...)` | tools/test-worksite.js |
| `js/glass.js` | the Magnifying Glass: **not loaded** (no `<script>` in index.html) and not dealt or on a key, Greg's cut 12-17; kept on disk. The Bouncy Ball and the Tape Measure were deleted the same day | `WEAPONS.glass` (when loaded) |
| `js/models-kit-a.js` `js/models-kit-b.js` `js/models-kit-c.js` `js/models-kit-d.js` | those weapons' models (kit-c: the Bug Bomb's, and the unloaded glass's; kit-d: the Cherry Bomb's), built with `window.Gear` | `VIEWMODELS`, `PICKMODELS` |
| `js/ammo.js` | ammo in the sandbox: what each gun carries, packs lying about and dropped by kills, running dry | `Ammo` |
| `js/jumps.js` | help for jumping: the dark spot under the player in the air (the jump buffer and the ledge allowance are in `js/player.js`) | `Jumps` |
| `js/secrets.js` | the use key (G), the things in the house that move, knocking, finding secrets, ant trails | `Secrets` |
| `js/blueprint.js` | the house's blueprint (M): a plan of the player's floor | `Blueprint` |
| `js/traps.js` | the sandbox's traps: glue boards (T), the bug zapper, live wires that spark | `Traps` |
| `js/kills.js` | what a hit and a kill feel like: crosshair marks (his shot in an exterminator's head, by `e.headshot`: amber, a little longer, with a sound of its own, `Snd.ui('head')`), a crunch, bodies thrown and left lying, splats, chips; a bug stomped to death (`bug.squashed`, set by js/player.js) is not thrown, its splat is wider and its body is drawn pressed flat; `Kills.squish(body)` does the same to a body lying there (the use key, js/hands.js) | `Kills` |
| `js/shots.js` | sweet shots: a great kill (long, out of the air, pinned, from above, several at once; times more in a jump or from the hip) gets its name over the crosshair, and points in the Hunt (`GAME.bonus`; the Campaign and the Deathmatch: the name alone); nothing for sitting ducks. In the Deathmatch a frag of his is called out the same way (`Shots.frag(name)`: +1 FRAG and who, joined with a sweet shot of the same kill; HEADSHOT when the shot that killed was in the head, with any gun that has a `head` in `tune.arms`) | `Shots` |
| `js/signs.js` | a nest gives itself away: harmless maggots crawling near it, droppings and shed skins, a throb heard through walls | `BRAINS.maggot`, `Signs` |
| `js/player.js` | moving, climbing, hook, jetpack, stomping on bugs (`STOMP`), fall damage (`FALL`, `fall()`), shooting, pickups | |
| `js/modes.js` | the Hunt's rules, its HUD, the motion tracker; `MODES.hunt.kit`, the helpers js/deathmatch.js borrows | `MODES.hunt` |
| `js/deathmatch.js` | the Deathmatch (Greg 12-18): you against 1 to 7 exterminators (the menu's `S.bots`, `tune.bots`; 3 at first), the match (frags, the time, the end), the things lying about at the arena's find places on foot (those on the bots' map; the level's `L.arena.finds` where it has them, else `L.finds`: the kitchen keeps its own so its test Hunt still hands out every weapon) and coming back after `tune.again` (the Cherry Bomb, `tune.thrown`: at a place on foot left over, `tune.toss.start` from where he starts, at random among those farthest from the guns and tools, and each time it comes back somewhere else, trading places with an ammo pack not lying there then; where few places on foot are left over, the Kingdom, standing nodes of the bots' map too (Greg 12-20: "The cherry bombs always show up in the same place"); its own dice, `trnd`, so the game's are drawn as before; no pack in its place, so the guns and packs lie as they would without it; its slot's sort is `thrown`, which the campers do not hold spots by), his kit, the death beat then back where the exterminators cannot see him, a short safe time after a hit (the mode's `inv`), the fair rules for live players (Greg 12-20; all in `tune`, the same for him and the exterminators: his 6 hearts are an exterminator's life, `tune.hp` 24, on every difficulty (32 till Greg 12-22, "too hard to frag anyone with smaller weapons"; from full only a pin in the head, a rocket's direct hit and a poisoned punch kill) and a hit costs its real amount, `php`; no knockback but from a punch or a rocket, `noKnock` and core.js `Hit.knock`; someone killed drops the gun in hand for `tune.drop` s (25), `dropGun`; an exterminator killed drops what it had picked up, `dropAll` (Greg 12-22, "I want to be able to grab the jetpack off of the bots when they die"): its jetpack with the fuel left in it, the gun in hand with the ammo left for it (an empty one not), and with Health pickups on a small heart (`tune.heart`, 1 heart; one lying about gives 3), never its kit, while each thing's place on the map keeps its own time; a drop lies where it fell if the floor leads from there to a node of the bots' map, else at the nearest node (`landing`, `tune.land`), so one shot out of the sky never leaves it out of reach, and the exterminators go for drops as for anything lying about: `tools/test-bot-drops.js`; the rocket launcher and the Pin Rifle back slower, `tune.again`; life back slowly with Health pickups off, `tune.regain`; the safe time after coming back ends on his first shot, `safe`, `tune.hold`; the menu's line under the difficulty is the mode's own, `notes`, core.js `diffNote()`; running costs no stamina, `freeRun`; a long drop costs Normal's hearts on every difficulty, `falls`: `tools/test-dm-fair.js`), a few roaches, the frag list and the scoreboard (Tab held; the controller's Select, by the mode's `pad`, which js/pad.js reads); the exterminators are bugs (`DEFS.exterminator`, `e.bot` their row) with their brain in js/bots.js. No two places things lie are nearer than `tune.clear`: with Health pickups on, a level's heart too near a find place or a power-up's spot lies beside it instead, or, with no room there (the kitchen's high shelf), at the nearest clear node of the bots' map (`heartsAt`; the Deathmatch only): `tools/test-spots.js`. `tools/test-deathmatch.js` | `MODES.deathmatch` |
| `js/powerups.js` | the Deathmatch's timed power-ups (12-22): Extra Strength (double damage 15 s; out at 1:00, back 90 s after it is taken), the Sugar Cube (full hearts and 6 over them, one melting every 4 s; 0:30, 60 s; with Health pickups off too), the Tinfoil Suit (half of each hit till it has soaked up 3 hearts; at the start, 45 s), Cling Wrap (an exterminator sees who wears it from 60 cm at most, though it still hears them; one that wears it is all but clear; 20 s; 1:30, 90 s). The same for him and the exterminators; a death ends them. A headshot on a fresh Tinfoil Suit does not kill: half of it gets through. One fixed spot each an arena (`SPOTS`: a new arena needs its four, flat, by a node of the bots' map; test-powerups.js checks them), a ring on the floor that fills as it comes back, a sound and a line when it is out. They are slots of sort `power` among the match's (`Powerups.slots`), so js/deathmatch.js brings them back; the damage goes through the mode's `dealt` and `soak` (js/core.js dmgEnemy, hurt) and `Powerups.times` (js/bots.js hurtHim); the exterminators' wish for them is `Powerups.worth` | `Powerups.tune` (all the numbers), `.SPOTS`, `.give(body, kind)`, `.clear(body)`; on a body `strong`, `wrap` (time each lasts till), `foil` (damage left) |
| `js/ways.js` | the bots' map: a level's waypoints (`L.ways`: nodes, and links that walk, or walk to a spot and replay one of stuck-check's tries), `Ways.route(a, b, cost)` (cost: the link's cost, `Ways.cost` unless given: a bot with the jetpack counts the climbs it can fly as cheap), `Ways.near()`, and `Ways.drive(go, body)`: the keys for this frame to go along a link with the player's own movement. `levels/den-ways.js`, `levels/kingdom-ways.js`, `levels/workshop-ways.js` and `levels/kitchen-ways.js` are made by `tools/make-waypoints.js` (do not edit them; re-run after moving the room's boxes); a room with one is a Deathmatch arena. `tools/test-ways.js [arena]` drives every link and 30 random routes in each (its `ARENAS` list: node count, the room's box, the places off the map). A body within 2.5 cm of a move's spot is set exactly on it, so the move repeats the try the map was made from (a long climb begun a cm off can end elsewhere). Two of the den's hearts (the PC tower, the closet's top shelf) are off the map: no way up on foot | `Ways` |
| `js/bots.js` | the exterminators' bodies and brain: `Bots.move(e, keys, dt)` runs updPlayer on a bot (swapping `p`, `K`, `J`, `EYE`; updPlayer's `p.bot` guards keep his sounds, hurts, weapons and pickups out of it), `body()` in js/core.js gives the movement fields; `BRAINS.exterminator`: eyes, ears (the 'noise' hook, footsteps), targets (him and each other), his guns at his numbers (`Bots.GUN`, whose `speed` is what its aim leads by and must be the speed really fired; a gun's `wild`, the salt guns', makes its aim error that many times its skill's, never settling, drawn afresh each shot: Greg 12-20, "pelted far too accurately"; a gun's `off` adds radians to it on every difficulty, so that the faster shots of 12-22 hit him no more than the slow ones did; in a fight the error swings only its hand, `e.handYaw`/`handPitch`, where the shots go, and the look, `e.aimYaw`/`aimPitch`, which its body, its flashlight, its eyes and the killcam go by, stays on the one it fights: Greg 12-23, "I'd rather them not shake", "Steady everywhere"; setting out, it joins the map at the nearest node it can walk straight to, `straight`, `tune.onto`, not one behind a wall: Greg 12-23, "getting stuck in corners and walls"; up close with a short gun it plants its feet a moment about each shot, the skill's `plant` s, `tune.plant`; their shots, rockets and splash carry `by`: js/main.js, js/rocket.js, explode), items by need, the Cherry Bomb (taken, thrown, run from: `tune.cherry`), backing off, `tune.skill` by difficulty; styles (`tune.styles`, one per row's `style`, dealt in turn by js/deathmatch.js and shown on the scoreboard: a rusher roams without pausing and chases sounds twice as long; a camper holds `Bots.camps()` spots by a gun or tool's place, the one the room sees least, looking at it, fighting from it; a sniper wants the rifle most), snipers (a sniper with the Pin Rifle, pins or not, or till then a gun reaching `tune.perch.reach`, holds perches, `Bots.perches()`: the standing nodes that see most of the room, worked out at the match's start; it fights from its perch as a camper does from its spot, the rifle before the rocket at range, and leaves it for pins or the rifle; seeing someone from off its post, a sniper or camper goes to its post first unless they are within `perch.close`, Greg 12-20 "middle-of-the-room melee"; at range it fires the rifle only standing still `tune.scope` s, through the scope, a glint showing at its face: js/models-buck.js; from the hip, his spread); the jetpack (Greg 12-20, `tune.jet`: fetched as a thing it needs; up a climb whose way up and over is clear it flies, `Bots.canFly`, its routes counting those as cheap through `Ways.route`'s `cost`; bursts in a fight and now and then along the floor, its jet heard where it is: js/player.js); the dark (Greg 12-20, "can they see me better if my flashlight is on?", `tune.dark`, `Bots.plain`, `Bots.reach`: how far a body is made out goes by the light on it, his flashlight or its own on, any beam on it, how it moves and crouching, from `dark.sight` to `sight`, the same for him and them; each carries a flashlight, `e.torch`, on but out while a sniper or camper holds its post or one hides in cover, drawn as a lamp on the hat and lighting the room through `R.lamps`); cover (`tune.cover`, `Bots.coverFrom`: hit, or its slow gun just fired, off its post it goes to a node near by the other cannot see, holds it a moment, comes out); a post not reached in `tune.reach` s is left; one stuck with no headway `tune.unstick` s, out of his sight, is put back on the map; damage to him in hearts (`tune.heart`: all of it, parts of a heart too), owed through his safe time after a hit, not owed while he is safe after coming back; only its punch throws him | `Bots` |
| `js/models-buck.js` | the exterminators' third-person model (coveralls in each one's colour, hard hat, respirator, sprayer tank), its gun drawn with `window.Gear`; poses for walking, running, crouching, the air, climbing, dead; its flashlight's lamp on the hard hat while `torch` is on | `MODELS.exterminator`, `BuckModel` |
| `js/tonight.js` | tonight's conditions: the Hunt's nights (Ant Night, Moths at the Window, Cold Snap) | `Tonight` |
| `js/tilt.js` | the damage tilt (Hunt only): the right tool x1.5, the wrong x0.5 by bug family and weapon class, from a table in `Tilt.tune` (every number a guess for Greg to tune), applied in `dmgEnemy` before the bug's own `onDmg` armour, using the `Hit.by` tag; the Pest Guide (the menu's Pests tab) is made from the same table. `tools/test-tilt.js` | `Tilt` |
| `js/death.js` | the death beat (Hunt only): bug damage taking his last heart is not an instant respawn but about 1.6 s on the floor (`Death.tune`: locked and unhurtable, the camera sinks and tips toward the last hit by `p.roll`, the red edge closes in, `Snd.muffle(true)`, the chewing sound `eaten`, a fade), jump or fire skips it after 0.6 s (0.8 s if he died again within a minute), then the mode's own respawn runs. core.js `hurt()` calls `die(true, fx, fz)`; `die()` asks `Death.want()` and calls `Death.begin(fx, fz)` before the mode's `onDeath()`, which runs at once as ever (so `Remains.drop()` runs once, at the start) and whose `respawn()` is held by `Death.hold(fn)` until the end. A fall out of the house or from a height calls `die()` with no cause: no beat. Options: Death scene (`S.deathScene`); `?death=off` and `Death.off` turn it off, and tools/harness.js adds `death=off` to every test's address that does not name `death=`. `tools/test-death.js` | `Death` |
| `js/killcam.js` | the killcam (12-22, Deathmatch only): fragged by an exterminator he drops for 1 s (js/death.js, shorter), then the last 3 s and 0.7 s more play through its eyes, with its name and weapon; jump or fire skips; the match goes on meanwhile. The Options' Killcam switch (`S.killcam`); `?killcam=off`; `?death=off` has neither. Where everyone was is written down 30 times a second into fixed arrays (6 s); `Killcam.draw()` stands in for draw() (js/main.js): it sets `p`, `enemies`, `shots` and the rest to what they were, draws once, and puts them back, so nothing of the game knows. What did it comes with the hit: `Bots.hurtHim(by, d, x, z, what)` -> `MODES.deathmatch.blame(row, what)` -> `.killer()` (a new way of hurting him: name its weapon there) | `Killcam.tune`, `.on`, `.shot`, `.want()`, `.stop()` |
| `js/huddles.js` | huddles of roaches asleep in the hollow things' pockets, in the Hunt: dealt, woken, bursting out | `Huddles`, `BRAINS.huddle` |
| `js/lure.js` | Bottle Caps, a lure in the weapon wheel: fire throws one in an arc; where it lands it clinks and fires the `noise` hook at 0.55, so the stalker goes to look there (`know.by` 'lure') and the small bugs react; a huddle hears it at 0.35 and is not woken (`Lure.landing`). Caps are ammo (`Ammo.tune.guns.cap`; `Ammo.tune.rare`: kills seldom leave them, running dry never picks them), a tier 1 find | `Lure` (`.caps`, `.tune`, `.toss`), `WEAPONS.cap` |
| `js/clutter-noise.js` | clutter that clatters: walking fast into, or landing on, a thing whose colour a level names in `L.NOISE` (`livingCan: 'clank'`; also `'crinkle'`, `'rattle'`; filled in beside the `paint()` lines of the clutter parts) plays that sound and fires the `noise` hook at 0.2 to 0.5. Nothing moves. js/player.js notes `p.bumpB`/`p.bumpV` and `p.landB`/`p.landV` | `ClutterNoise` (`.tune`, `.last`, `.sound(box)`) |
| `js/stealth.js` | what the big one loose in the house can know of him (loaded before js/prowler.js; `?stealth=off` is the old all-knowing one): how visible he is (light on him, flashlight, moving, crouched), its sight and cone, its hearing of `p.noise` and the `noise` hook, what it believes (`bug.ai.know`, `aware`, `menace`), where its hunger sends it to look, the hollow things it never enters and the hiding places it remembers; the HUD's eye and light gem, the red edge, the heartbeat's level and the controller pulse | `Stealth` (`.tune` holds every number) |
| `js/loud.js` | how loud he is, made to be felt (the Hunt): the ring each noise of his sweeps over the tracker, as far as it carries (amber rim: something big heard it), and crumbs and foil that crunch underfoot unless he is crouched, some in the levels, some put down afresh each Hunt | `Loud` (`.tune`, `.patches`) |
| `js/dark.js` | the dark (the Hunt): the flashlight's battery (`p.batt`, `p.torchK`), a room or two with the lamp out (`R.unlit`), and the muzzle flash that shows him up | `Dark` (`.tune`, `.rooms`) |
| `js/pace.js` | the Hunt's pace: quiet, a warning in the walls, a swarm (or the stalker or the cat sent), rest, held off when he is badly hurt; and the late hunt's nastier kinds, broods and bursts | `Pace` (`.tune`, `.mode`, `.stress`) |
| `js/cat.js`, `js/models-cat.js` | the house cat (the Hunt, bungalow and farmhouse): asleep till his noise wakes her, then hunting him; nothing kills her. Not a bug: in no list of them. Her map of where she can stand, her states, her swat and bite; her model | `Cat` (`.tune`, `.state`, `.wake`, `.map()`) |
| `js/parts.js`, `js/models-parts.js` | the scavenger hunt (the Hunt's menu box, on at first; Greg 12-23): five parts of Buck's ship to find as well as the nests, one of them on the stalker, then a run back to the ship and lift-off; where each lies, what each gives, the clues, the ending; the parts' and the ship's looks | `Parts` (`.tune`, `.phase`, `.list`, `.ship`), `PARTMODELS` |
| `js/prowler.js` | something big loose in the house (the sandbox, when asked for, or where the level names one: `L.stalker`): the Long One roams, stalks, strikes, runs home hurt, heals, and dies only in its lair; one of four kinds (the Megaroach is the fourth; in the den's Hunt it is `undying` and js/megaroach.js ends it) | `Prowler`, `BRAINS.prowler` |
| `js/toast.js` | the pickup cards: every "you picked that up" notice as a small card at the right edge (name, a second line, a fill bar), the same thing again soon joins its card, four at most; a grey card for a refusal ("PINS FULL"). `Toast.add({ key, title, sub, color, n, bar, grey })`; `Toast.first(kind)` is true once a page load, so the long how-to goes in the bottom panel only the first time. Ammo, glue, the jar, hearts, crumbs, found weapons and tools all use it. `tools/test-toast.js` | `Toast` |
| `js/remains.js` | dying in the Hunt drops his found weapons, all his ammo and the glue boards as one pile where he fell (he keeps the fists, the cutter, the gloves, hook and jetpack), with his body beside it: a window to get it back (`Remains.tune.window`: 180 / 120 / 90 s), then it is carried off to a far find place and he is told the room. A line at the top, a yellow ring on the tracker, a pin on the blueprint (`Blueprint.pins`), a ping in the room; the nearest small bugs feed at the body; kills leave ammo for the pile's guns (`Remains.guns()`). `p.safe` is his last safe standing place (a fall out of the world drops the pile there). `tools/test-remains.js` | `Remains`, `PICKMODELS.remains` |
| `js/hud.js` | hearts, weapon, messages; the red flash of a hit (hitFx, from js/core.js flashHit: edges, and an arc toward the hit) | tools/test-hit.js |
| `js/pad.js` | a game controller (the Gamepad API; the 8BitDo SN30 Pro's layout in its header, and `LAYOUTS` for pads in their own order, such as the SN30 Pro over Bluetooth on Linux; `MODES` for the stick modes 1 to 4, the menu's Controller sticks, `S.sticks`): buttons into `K` and `J`, the sticks as `K.moveF`, `K.moveR`, `K.turnX`, `K.turnY` (read by `js/player.js`), Start plays and pauses; played from it (`Pad.inUse`) the game runs without the pointer lock; a line in the menu names it. `Pad.acts` (action -> button numbers) and `Pad.names` are what the controls page lists; a mode's `GAME.pad` gives an action another job there (`Pad.swap`: the Deathmatch's Select is the scoreboard); `Pad.rumble(strong, weak, ms)` shakes it (the menu's Controller rumble, `S.rumble`; nothing without an actuator; NOT tried on Greg's SN30 Pro yet). `tools/test-pad.js` | `Pad` (made empty in `core.js`) |
| `js/touch.js` | playing on a phone (a touch screen). Step 1: a finger's tap on Play or Restart (any tap, on a phone with no mouse) sets `Touch.inUse`, and the game runs without the pointer lock as for a controller; the same tap asks for full screen and a sideways screen (Android Chrome). Held upright, a card says to turn the phone and the game waits (`Touch.wait`, read by js/main.js). The pause button at the top (`#tpause`), a tap on the card, leaving full screen, the page hidden or the window left, Esc, the mouse's lock lost (a touch laptop), a controller's Start, or the game won, lost or at the title end it. `Touch.phone` (made in core.js: a coarse pointer and no fine one) makes the menu's Graphics on Auto mean Medium (js/render.js `GFX`: at most 1M pixels, no antialiasing); step 3 added that setting (`S.gfx`: Auto, Low 0.5M pixels, Medium, High as before) and Show frame rate (`S.fps`, bottom left). Step 2, the controls (`#tctl`, shown while played by touch): the left thumb, anywhere on the left of the screen, is a stick that starts where it lands (into `K.moveF`, `K.moveR`, as a controller's; pushed past the ring, `K.run`); the right thumb drags to look as the mouse does (`Touch.tune.look`; FIRE looks too as it drags); buttons FIRE, JUMP, HOOK, GRAB, DUCK and a small row NEXT, LIGHT, USE, MAP, TRAP press K and J as the keys do (`Touch.buttons`). Everything held is let go when play stops. `Touch.poll` runs after `Pad.poll`, so a thumb on the stick wins over an idle controller. `tools/test-touch.js` | `Touch` (made in `core.js`) |
| `js/controls.js` | the controls page: every key and controller button in one list made from `KEYMAP`, `Pad.acts` and `ACTION_TEXT` (so a new key with words shows up by itself), in the menu's Controls box and over the game on H / Select (the game waits) with a picture of the pad. `tools/test-controls.js` | `Controls` |
| `js/main.js` | one step of the game, the loop, the address-bar options; `shots` in flight: one going faster than `SWEEP` a third of a step (the Deathmatch's) is swept along its way against walls, bugs and him (`sweepShot`), the rest are tested at three points a step as ever | |
| `bake.js` | the lightmap baker (Node) | |
| `tools/` | `harness.js` (tests without a browser), `test-*.js`, `shot.sh` (pictures with headless Chrome) | |
| `versions/` | saved playable copies of earlier stages: leave alone | |

### Rules for a part file

* Wrap the whole file in `(function () { 'use strict'; ... })();`. Make **no top-level names**: add only to your own
  object (`Object.assign(Nav, {...})`) and to the registries (`MODELS`, `BRAINS`, `WEAPONS`, `DEFS`, `MODES`, hooks).
  A top-level `const`, `let`, `function` or `class` with a name another file also uses stops the later file loading.
* The objects `Rig`, `Nav`, `AI`, `Carve`, `Snd` already exist (empty, in `core.js`), so a missing or broken part
  never breaks another. Before calling into another part, check the function is there (`if (Nav.dist) ...`).
  `Snd.at`, `Snd.ui` and `Snd.hold` always exist (they do nothing until `audio.js` loads). `Snd.hold` is for a steady
  sound kept going while something runs (the Hand Vac): ask for it again every frame or so, and with vol 0 to let it go.
* Plug-in code is called inside try/catch: a hook, brain, model or mode that throws is noted in `ERRORS` (and the
  console, once) and the game carries on. Tests should end by checking `ERRORS` is empty.
* Inside hot loops keep to local variables (copy globals into locals at the top of the function): under the test
  harness global lookups are slow.
* What runs every frame or every step should not make new arrays or objects it can do without (a spare kept in the file, written
  into: js/render.js's matrices and `emitBox`, `lightAt` given an array to fill, js/core.js's `rayBox`), so the garbage collector
  has less to do. A list kept for use again is written over by index and then cut with `length = n` (as `nearQ`): emptied with
  `length = 0` and pushed onto, V8 gives it new storage each time. The lists `enemies`, `corpses`,
  `shots`, `spits`, `parts` are thinned in place each step (js/main.js `sweep`), so one held across a step is the live list, not a copy.
* No network, no files to download, no libraries. Sounds and pictures are made in code.

## The world

Units are about a centimetre. `x` right, `y` up, `z` towards the viewer. Yaw 0 looks along `-z`; the look vector
is `[sin(yaw)cos(pitch), sin(pitch), -cos(yaw)cos(pitch)]`.

The player (`p`): a box `r` 1.5 (3 wide), `h` 6, eyes at `p.y + EYE` (5.2; `EYE` is a `let`: crouched, `h` 4.2 and `EYE` 3.6); `p.x, p.z` centre, `p.y` feet.
He takes a thing lying about (`pickups`) within `PICK.r` (9) cm across, from `PICK.below` (4) cm under his feet to `PICK.above` (5) over his
head, with a clear line from his chest or his eyes to it (`js/player.js`; `tools/test-pickups.js`).
How he moves is `MOVE` in `js/player.js` (every number in it is a first guess for Greg to tune): running (Z, the pad's L3, held: 1.5 times
as fast, 3.5 s of stamina `p.stam`, then winded `p.winded` for 3 s; in a mode with `freeRun`, the Deathmatch, running costs none), crouching (C, d-pad down: a switch, `p.creep`, 0.45 of the speed;
`stand()` stands him only where there is headroom), how loud he is (`p.noise` 0..1, set every step: what the stalker hears), the flashlight
switch (X, the pad's R3: `p.torch`). `tools/test-run.js`.
`SPEED` 55 /s, `JUMP` 67, `GRAV` 160, hook `RANGE` 120, jetpack fuel 2.5 s. A gap must be at least 3.4 wide and
6.4 high to walk through. Tools: `p.gloves` (climb material W, only while `K.grab` is held: Shift, the pad's L1; `grabWall()`
takes the wood he faces within 0.8, standing or in the air, and letting go drops him; Greg 12-15: climbing is deliberate,
never automatic), `p.grapple` (hook onto W), `p.jet`;
`p.weapons` (keys in `WEAPONS`), `p.wi` the one in hand; `p.hp`, `p.maxhp`; `p.onGround`, `p.cling`.
Falling onto a bug that stands upright crushes it, harder the faster he falls (a hop kills an ant, a drop off a counter a roach; the
big ones take little), and he bounces off, as high as a jump with jump held or just pressed: `STOMP` and `stomp()` in `js/player.js`,
in any mode. `tools/test-stomp.js` tests it.

Everything solid is an axis-aligned box in `L.boxes` (`L` is the level in play):
`{ x0,y0,z0, x1,y1,z1, mat, color: [r,g,b], pat, cut, launch }`

* `mat`: `'W'` grippy (gloves and hook hold), `'S'` slick, `'H'` hot (burns), `'D'` looks only (not solid).
* `pat`: texture. 0 plain, 1 floor tiles, 2 wood, 3 small wall tiles, 4 glowing (unlit, pulses), 5 glass, 6 metal,
  7 plaster, 8 counter, 9 weave; 11 and up are the level's own (`L.textures[i]` is pattern `11 + i`).
* `cut`: what the cutter makes of it. Missing or 0: cannot be cut. 1: soft, fast (drywall, cardboard, insulation).
  2: hard, slow (wood).
* `launch: [vx,vy,vz]`: stepping on it throws you.
* `planes: [[nx,ny,nz,d], ...]`: a slope (a ramp, a leaning board, the attic roof). Each `n` is a unit vector out of the solid;
  the solid is only the part of the box where `n.p <= d` for every one, and it is that shape to everything: walking (`moveEnt`
  pushes back off the plane, so the player's step-up climbs it and a snap keeps his feet on it going down), `pointSolid`,
  `raycast`, the bugs' map (js/nav.js: its cells, and the exact measures), the baker (each plane gets its own chart of light, after
  the faces') and the drawing. `MeshKit.slope(a, u0, y0, u1, y1, below)` makes one (js/meshkit.js says how). A slope can be
  cut if its box can (`cut`): its pieces keep its planes. Never put planes on a box that moves (js/secrets.js moves only
  the box's corners, and a plane's d would stay behind). Helpers: `topAt(b, x, z)` (its top's height there), `rayBox(b, ...)`, `spaceIn(b, ...)`, `inPlanes(b, x, y, z)`.
  The house has its roof (two slopes from 268 at the eaves to 375.9 at the ridge: `L.roofUnder(z)`; `L.underRoof` are the planes
  that keep a thing under it, as the hidden room's walls), a plank up the workshop's repair bench and a yardstick up the coffee
  table. `tools/test-slopes.js` tests them.

A level (`levels/<name>.js`, see `levels/kitchen.js`): `name`, `boxes`, `sky` (clear color), `spawn {x,y,z,yaw}`,
`rooms` (boxes `[x0,y0,z0,x1,y1,z1]` covering every open space a player or bug can be in: the baker only lights
surfaces inside them, and the cutter refuses to cut out of them), `lights`, `skylight`, `pickups`, `enemies`
(campaign), `hints`, `textures`, `bake: { lm, rays }`, `killY`, and for the sandbox `nests` and `vents`
(`{x,y,z,zone}`: where bugs breed, and other spots they can come out of) and `zones`
(`{name, x0,y0,z0,x1,y1,z1}`: names of places, for the HUD), and `finds` (`{x,y,z,tier,foot}`: places a weapon, the hook, the jetpack or a jar of bug poison may
lie, `y` 3 over the surface; each sandbox game deals them afresh, tier 1 near the start to 3 far off; `foot: true` where it is
reached from the start on foot, the only places the hook and the jetpack go, checked by a walking flood in `tools/test-house.js`;
a level without any hands out everything at the start). After changing boxes or lights, both: `node bake.js <name>` and `node bake.js <name> --fine`
(half a minute to four minutes; `tools/test-real.js` says which are out of date).
A campaign level may also say `kit` (what the player starts with: `{ gloves, grapple, jet, weapons: [...] }`; without it,
nothing), `story` (`{ title, win }`: the words at the start and at the win), and give one of its `enemies` `{ boss: true }`
(killing it wins the level; its life is the bar at the top, named from `BUGNAME`); an enemy is `[type, x, y, z, opts]`, and
`opts.brain` names its brain in `BRAINS`. The garage's `widow` (`anchors` on the ceiling, `floor`, `wake`) is read by
`js/matriarch.js`. A house of more than one storey says `floors: [y, y]` (where its lowest and its top storey part from the
middle one: the modes' lure and the big bugs' floors go by it) and `plan.floors` / `plan.edge` (the blueprint's sheets: `{ name,
cut, lo, hi }`, lowest first, and the plan's outline); the bungalow's own numbers are the defaults. A house also says
`food: []` (filled by its clutter parts: `{ x, y, z, zone, what, kinds }`, old food where small bugs feed, y the surface it lies on),
`warm` (`{ x, y, z, zone, what }` like the food: the warm places the bugs crowd round on a Cold Snap, 5 to 8 of them, in open space a
bug can reach) and `storeys` (the storeys' names, lowest first: `['the crawl space', 'the house', 'the attic']`). tools/test-tonight.js checks every warm place.

### In `core.js` (all plain globals)

* `params` (the address bar's options), `S` (settings), `D` (the difficulty's numbers: `ehp, espd, aggro, spit,
  drop, inv, php`), `MODE`, `LEVELNAME`, `L`, `GAME` (the mode in force), `ERRORS`, `oops(where, err)`.
* Boxes: `solids` (all but `'D'`), `addBox(b)`, `removeBox(b)` (then call `R.rebuildWorld()` and
  `fire('world', [x0,y0,z0,x1,y1,z1])`; both note the box in `boxChanged`, box -> in the world now, which tells the renderer what to
  re-make: change a box's corners or looks only while it is out of the world), `nearQ(x0,y0,z0,x1,y1,z1)` (boxes that may touch that space: one shared
  list, use it before asking again; `near()` gives a copy), `overlap(e, b)`, `moveEnt(e, dx, dy, dz)` (move a box
  `{x,y,z,r,h}` and stop at solids; returns what it hit), `pointSolid(x,y,z)` (the box there, or null),
  `raycast(ox,oy,oz, dx,dy,dz, max)` → `{ t, b, ax, s }` or null (direction must be a unit vector; `ax` 0/1/2 is
  the axis of the face hit, `s` the way that face points; on a slope's plane the axis it faces most, and `n` its normal).
* State: `p`, `enemies`, `corpses`, `shots`, `spits`, `parts`, `pickups`, `state` (`'title' | 'play' | 'win' |
  'over'`), `time` (seconds played), `K` (keys held: `K.fire`, `K.w` ...), `J` (pressed this frame), `KEYMAP`, `ACTION_TEXT` (each action's words for the controls page: a new key needs a line here, or adds one).
* A mode's own gun numbers: `tuned(gun, field, usual)` gives `GAME.arms[gun][field]` where the mode in play has one, else `usual`
  (`shotDmg(shot)`: the same for a shot of `shots`). Only the Deathmatch has a table (`MODES.deathmatch.arms`, its `tune.arms`; Greg 12-20 and 12-22: the Zapper's
  damage and bolt speed, the Salt Shaker's grains' damage and speed (`saltShot()`, the same reach) and how much bigger his count an exterminator (`pad`, `shotPad()`),
  the Bug Spray's and a Salt Rifle grain's damage, the Hot Sauce's direct hit and splash reach, the rocket's blast (`dmg` at its middle) and reach
  and its maker's share of it, a punch's damage, the poison's time; `head`: what his shot in an exterminator's head is times, `headDmg()`, his only; what counts as the head, for these, his Pin Rifle and the exterminators' own on each other: `headHit()`), for him and the exterminators alike; the Campaign and the Hunt read the usual numbers.
  A new number for that mode: a row there and a `tuned()` where the gun reads it. `tools/test-arms.js` checks both sides.
* Doing things: `spawn(type, x, y, z, opts)` → the bug; `dmgEnemy(bug, d)` (a weapon first sets `Hit.by = '<its key>'` on the line before: who made the hit; dmgEnemy takes the tag at once so it never lingers, and `Hit.src` holds it while the hit is dealt, for the `hit` hook (not `died`: that fires later, from the main loop). Untagged damage is x1. js/tilt.js reads it); `hurt(d, fromX, fromZ)` (the player; safe after it for the mode's `GAME.inv` seconds where it has one, the Deathmatch's quarter second, else `D.inv`; in a mode with its own hearts, `GAME.php`, d is taken as it is on Easy too and may be part of a heart; in a mode with `noKnock` it throws him and breaks his climb and hook only when the caller set `Hit.knock = true` on the line before);
  `touch(bug)`; `explode(x,y,z)`; `puff(x,y,z, n, color, speed, life, gravity, size)` (particles);
  `say(title, sub, seconds)`; `sfx(freq, dur, wave, vol, slide)` (a plain beep); `lookDir()`; `mid(bug)`;
  `rayBug(ox,oy,oz, d, max, pad)` → `{ e, t }` or null (the first live bug along a ray);
  `spits.push({ x,y,z, vx,vy,vz, g, life })` (a bug's spit: hurts the player on touch);
  `pickups.push({ kind, x, y, z, taken: false, take(k) })` (`take` optional: your own effect; return false to
  leave it lying).
* Tables to add to: `DEFS[type] = { r, h, hp, dmg }`, `BUGNAME`, `WEAPONS[key] = { name, cd, color, custom(dt, ctx), scope }`,
  `PICKUP_TEXT`, `PICK_COLOR`, `KEYMAP` (keys 1 to 9 pick weapons). A weapon with `scope: true` takes the hook's button
  while in hand; `p.zoom` (1 or more) narrows the view and slows the turning by that much.
* Hooks: `on(name, fn)`; `fire(name, ...)`.

| hook | when |
|---|---|
| `reset` | the level starts over, before the mode puts bugs and pickups in |
| `update` `(dt)` | each frame while playing, after the player and bugs moved |
| `draw` | each frame after the bugs are drawn: add your own `R.box` / `R.mesh` |
| `hud` `(ctx, w, h)` | after the HUD is drawn (a 2D canvas context, in CSS pixels) |
| `lens` `(ctx, w, h)` | before the HUD is drawn: something over the whole view (a scope) |
| `world` `([x0,y0,z0,x1,y1,z1])` | the boxes inside that space changed (a cut) |
| `light` | the lightmap has loaded: `R.lightAt` is real from now on |
| `hit` `(bug, d)` | a bug was hurt: `dmgEnemy` has taken the damage off (`hp` <= 0: the killing blow) |
| `died` `(bug)` | a bug was killed |
| `wound` `(bug)` | the stalker was hurt until it ran (js/prowler.js): js/parts.js drops the paper clip then |
| `noise` `(x, y, z, loud, what)` | a noise there, `loud` 0..1 (shots, blasts, the cutter); `what` for his own: the weapon's key, `bang` `launch` `mortar` `pin` `stomp` `cough` `clutter` `underfoot` (how far each carries to the stalker and the cat: `Stealth.tune.reach`; the small bugs go by `loud`) |

## Bugs

A bug is a plain object in `enemies`:
`{ type, x, y, z, r, h, hp, maxhp, dmg, yaw, t, flash, up, fwd, brain, moving, lit, ... }`

* `(x, y, z)` is where its **feet** are. `r` half width, `h` height. `mid(bug)` gives the middle of its body
  (shots, blasts and bites are tested against a box of half width `r`, height `h`, around that).
* An upright bug (all the campaign ones) has no `up`: it stands on a floor and faces `yaw`.
* A bug on a wall or ceiling carries `up: [x,y,z]` (unit: the way its back points, away from the surface) and
  `fwd: [x,y,z]` (unit: the way it faces, along the surface). It should keep `yaw` roughly right too.
* `t` seconds alive, `flash` > 0 just after being hit, `moving` true while it walks or flies, `lit` the light on
  it (set by the renderer before it is drawn). The original thinking also keeps `ground` (on the floor), `leap`
  (> 0 during a spider's jump), `awake` (the queen), `vx, vy, vz`.
* `spawn(type, x, y, z, { brain: 'name', ... })`: each frame `BRAINS[name](bug, dt)` moves it, and nothing else
  does (no gravity, no collision: the brain does all of it). After the brain, the bug bites the player if they
  touch, unless `bug.noTouch` or its `dmg` is 0. No `brain`: the original thinking in `bugs.js` (it only runs
  within 280 cm of the player; brains always run). There a bug must notice the player before it comes at him (in its reach and in
  sight for a moment; a hit or a nearby shot at once; nothing in a level's first seconds), only `LEGACY.mob` come at once (the others
  that know hold, facing him), and one gives up when it loses him or is drawn too far from home; the queen's brood (`brood`) keeps the
  old all-at-once way. The comment above `LEGACY` in js/bugs.js has the whole of it; `tools/test-calm.js` tests it.
  To kill: `dmgEnemy(bug, d)`; to remove silently `bug.dead = true`.
* Kinds (`DEFS`): roach, brute, fly, spitter, larva, ant, spider, queen (campaign and sandbox);
  centipede, widow, silverfish, moth, nest (sandbox; `nest` is an egg sac that stays put); longone, mother, jumper (js/prowler.js: the big ones).
* A long bug may carry `segs` (`[[x, y, z], ...]`, each a box `segR` every way): rays, shots and blasts hit those too (`inBug(e, x, y, z, pad)`). The name is taken: no other part may keep anything else in `bug.segs` (the secrets' trail ants once did, and every ray hit them at no distance; theirs is `pathSegs`).
  Whatever hits a bug leaves `bug.struck = [x, y, z, time]` (where). `bug.onDmg(bug, d)`, if set, is asked first by `dmgEnemy` and gives
  back the damage to take (js/prowler.js's armour, and the floors it cannot be brought below).
* Looks: `MODELS[type] = { draw(bug), corpse: seconds }`. Without one, a bug is drawn from boxes. With `corpse`
  set, a killed bug is kept that many seconds in `corpses` and drawn with `bug.corpse` = seconds since death (it
  drops to the floor by itself and has no `up`). On a dying bug a part may set `stay` (seconds to lie there at
  least: js/kills.js makes it two minutes), `fling` ([vx, vy, vz]: thrown, it slides and stops) or `pinned` (held
  where it is, on the surface its `up` says: the Pin Rifle).

## Drawing (`R`, `M4`)

* `R.box(cx,cy,cz, hx,hy,hz, ax,az, color, pat, lit)`, `R.blob(...)`: a box or lump for this frame (centre, half
  sizes, its right-hand side turned to `(ax,0,az)`; `pat` 4 glows).
* `R.addTexture(paint, size)` → texture number. `paint(u, v, x, y)` returns a brightness or `[r,g,b]` (0..1);
  the texture tiles. `R.h2`, `R.vnoise`, `R.fbm` are tiling noise for painting. Under the test harness textures
  are 1 pixel.
* `R.addMesh(verts)` → mesh number, once at load. 8 numbers a corner: position, normal, texture spot; three
  corners a triangle, counter-clockwise seen from outside (both sides are drawn anyway).
* `R.mesh(id, M, { tex, tint, lit, gloss, glow, alpha })`: draw it this frame at matrix `M` (16 numbers). `lit`
  is the light on it (pass `bug.lit`), `gloss` 0..1 a wet shine, `glow` unlit, `alpha` < 1 see-through.
  `R.viewMesh(...)`: the same in front of the camera (x right, y up, `-z` ahead) for the weapon in hand.
  Both only queue it (the matrix and the rest are copied at once: js/kills.js hands R.mesh pressed copies of a stomped body's matrices).
  At the end of the frame the queue is drawn instanced (WebGL 1's `ANGLE_instanced_arrays`, program 3 in render.js): one draw call for
  all the copies of one mesh with one texture, each copy's matrix, tint, light, gloss, glow and alpha read from a buffer filled each
  frame; the solid ones first (by texture and mesh, each mesh's copies in the order queued), then the see-through ones in the order
  queued. The shading is the one-at-a-time program's own. Without the extension, with fewer than 10 vertex attributes, or with `?noinst`
  in the address, each mesh is drawn by its own call, as before. 40 roaches in view: about 1300 calls one at a time, 43 instanced.
  Attribute locations 3-5 are both the room's and program 3's (with a divisor): a flush puts every divisor back to 0 and disables them.
  `tools/test-instancing.js` checks it on a stand-in context that records the calls.
  Where a frame's time goes (measured 12-15 on Greg's laptop, Intel HD 4600, 1920x993, a Hunt in the house): the game's own
  update and draw about 3-4 ms; the graphics card about 21 ms (48 ms one frame in ten). Not drawing the room's boxes takes that
  to about 10 ms, and turning off the antialiasing (`antialias: true` at the top of js/render.js) to about 12 ms; without the
  bugs it is about the same as with them. So the frames that come late are the card's, not the code's.
* `R.mat()` a spare matrix for this frame. `M4.yaw(out, x,y,z, yaw, scale)`, `M4.frame(out, x,y,z, fwd, up, scale)`,
  `M4.basis(out, x,y,z, X,Y,Z, scale)`, `M4.mul(out, a, b)`. A mesh model faces `-z` with `+y` up.
* `R.lightAt(x,y,z)` → `[r,g,b]` light on the surface under a point (about 0.1 in the dark, 1 and up in bright
  light; a constant 0.8 before the lightmap loads, with `?bright`, and under the test harness): a new array each call, yours to keep
  (but the constant one is shared: do not change it). `R.lightAt(x,y,z, out)` writes into `out` instead (an array of your own) and
  returns it, or the constant. A bug's own `bug.lit` is one array per bug, filled in again each frame. It looks past the boxes
  with no charts of their own (`charted` in render.js: the small clutter, below) to the first surface under them that has some.
* Small clutter (a box 4 cm or less every way, not a slope: `SMALL` in bake.js, a level's `bake.small` to change it) gets no lightmap
  charts: its faces' rectangles in `LMAP.rects` are 0 0 0 0, so the table stays indexed by `bi * 6 + face`, and `LMAP.small` counts them.
  The room draws such a box lit by its vertices (flag 10), the light under each of its eight corners (`lightAt`) blended
  (`plainCorners`, `plainLight`); every reader of the charts (`faceLight`, `cutLight`, `planeLight`, the bevels) asks `charted` first.
  `tools/test-small.js` tests it.
* `R.visible(x,y,z, radius, maxDist)`: could it be on screen. `R.cam`: `E` eye, `F` ahead, `R` right, `U` up (only
  right after a frame was drawn; game logic should work from `p` and `lookDir()` instead). The same arrays every frame, filled in by
  each frame: copy them to keep them.
* `R.rebuildWorld()` after boxes change. A piece left by a cut keeps `src` (the baked box it came from) so its
  old faces keep their baked light.
* Chunks (render.js, above `rebuildWorld`): the world's boxes are drawn in chunks, a cell `CHUNK` (200) cm square on x and z and one
  storey (`L.floors`, as `GAME.storey`), each box in the chunk of its centre (`box.chunk`). `R.rebuildWorld()` re-makes only the chunks
  whose boxes were added or taken out (core.js's `boxChanged`) and sends only their part of the vertex buffer (a cut: one or two chunks,
  about a tenth of a whole rebuild); `R.rebuildWorld(true)`, a call with nothing noted, and the lightmap's arrival re-make them all. In the
  buffer each texture's chunks lie side by side with room to spare (a slot outgrowing it moves to the free room at the end; when that is
  full the buffer is laid out afresh), and a frame draws a texture's slots in runs (`worldRuns`: with every chunk in view, one draw call a
  texture, as before). Each frame a chunk wholly outside the view is skipped (`cullChunks`: the view's six planes taken from the matrix
  that draws it, a chunk's bounding box tested against them; `world.stat.seen` how many were drawn). Next step, not done yet: portals
  through the doorways, so that the rooms behind the walls in view are skipped too (now a view along the house draws nearly all of it).
  `tools/test-chunks.js` tests it.
* Models in the place of boxes (render.js "skins", js/props.js; 12-21): `R.skin(boxes, parts, near)` leaves the boxes as they are for walking,
  shots, the baker, the bugs and the bots' map, so no bake and no make-waypoints is needed after changing a model, and draws the parts instead.
  A model is written into the chunk of its first box and lit from its boxes' baked light. A cut in one of its boxes shows the boxes again till
  they are mended; a thing on the move draws its models with `R.skinsMoving`. Keep a model to its boxes' shape: he walks on the boxes. A moved
  or changed box is found by region: one that finds nothing warns in the console and fails `tools/test-props.js`. Lit parts are `K.GLOW`;
  what turns or swings is a `K.live`, what is only there with the Use things a `K.using`.
* The flashlight: a cone along the view, strongest where the baked light is dim. X switches it (`p.torch`, the shaders' `uTorch`): off,
  only a faint glow 20 cm round him is left, `AI.beam()` gives nothing, and it wakes no huddle. It shines from his own eye, so nothing
  he sees of it can be in a shadow.
* What stops the exterminators' flashlights (render.js `SHADE_GLSL`, `shadePass`; Greg 12-23: "the flashlight shows through walls"). While
  `R.lamps.shade` is set (js/bots.js in a match, js/killcam.js), a frame first draws a picture from each lamp (`SHN` pixels square) of how
  far ahead the first solid thing is: the room's chunks and the solid meshes its cone reaches, but not what glows, or the wearer's
  own body (`R.lamps.who`; `wearer` marks the queue's meshes). A surface is lit where nothing in the picture is nearer than it is, and not at all where it faces
  away. Only lamps whose cone can be in view. That is a second set of the three programs, made at a match's first frame (about 30 ms);
  with no such lamp in view, and in every other mode, the plain ones draw and none of this runs. So draw() queues what moves before it
  draws the room. A body off screen can still throw a shadow on it, so what is drawn by `R.visible` asks `R.casts` too (`Rig.lod`,
  the props' live parts, the guns on the floor). What is drawn with `R.box` or see-through casts no shadow, and nor does he (he has no body to draw).
  `?shade=off`, `?shade=walls` (no bodies' shadows) to compare. The bots go by it too: a beam with a wall between does not show a body
  up (`plain` in js/bots.js). HD 4600, 1920x993, three lamps on: about 2 to 3 ms a frame. Write its shader out lamp by lamp: a loop with a `continue`
  over the uniform arrays cost 9 ms more. `tools/test-lamps.js`.
* The look (after the old Half-Life engine, Greg's ask): each surface has its own painted texture (`PAINT` in render.js, the level's
  `textures`), about 2 to 4 pixels a cm, every texture (the bugs' and the gear's too) cut to its own 256 colours by `quantise`, smooth
  (bilinear) when close. A painter's kit for level textures: `PK.ss`, `PK.tile`, `PK.tint`, `PK.crack` (render.js, above `PAINT`).
  Grime toward the floor on every upright face of a box standing on a floor, and a painted baseboard on plaster walls (`trimOf`): drawn
  by the shader from the height over the floor, so nothing solid is added and the bake does not change. Mesh gloss is drawn at 0.65 of
  what a model asks for.
* The realistic look (js/real.js; Greg 12-23: "as realistic as possible while running as fast as possible on older hardware"). A level has it
  when it carries `L.real`, described at the top of js/real.js; all eight do. Photos with relief and roughness (`LIB`: one file each,
  `textures/<name>.js`, a level fetches only those its boxes use) in place of the painted textures, by the box's pattern (`PATS`, `L.real.pats`)
  or its color (`looks`: only the kitchen has them). A pattern that is a design (wallpaper, taped drywall, pegboard, concrete blocks) is painted
  over a photo (`overPhoto`). `box.pat` and `box.color` stay as they were for everything else, `patOf` and `lookOf` in render.js say what is
  drawn. A film-like response to light, a shine by roughness, each room mirrored (`Rooms`: from `L.plan.rooms`, `L.real.more` and `L.lights`, the one the
  eye is in; `Env`: one small picture of each, taken once, a room a frame). Buck, his guns and the bugs keep their painted skins, with relief worked
  out from the paint. Off, and all as before: Low graphics, a phone on Auto, `?painted`, a card that lacks the two extensions or cannot build
  the shaders, and the test harness. The setting counts from the next load. Until the photos arrive, or if one does not, the painted textures
  are drawn; putting them in is one stall of 0.3 to 0.9 s (HD 4600). Fetched, gzipped: 2 MB (garage, den) to 3.9 MB (house), the finer light 0.2 to 1.2 MB of it.
  The light: the room is drawn with a lightmap of its own (`Fine`, `DMAP` in render.js), lumels 1.3 to 2 cm in place of 4 to 6, and a second
  picture of the way the light comes from at each spot. The relief is lit from there, not from the room's one lamp, and only what
  stands in one lamp's light gets that lamp's highlight (`lean`, `one` in `realRoomFS`). It is fetched and put in with the photos. Everything else goes
  by the plain lightmap (`LMAP`, `lightAt`): the bugs' eyes, the bots, what moves, and the corners of bevels, models and cuts, so nothing in the
  game changes with it. Missing, or of a level with another number of boxes, slopes or charts: a line in the console, and the plain one
  stays. A box only moved or a lamp only changed the game does not notice (nor does it with the plain one): `tools/test-real.js` does.
  A card is tried first (`realFits`: both shaders must build). A box on the move takes its photo and its own spots of it along (`R.photoBox`).
  Speed: each pixel's shading costs about three times the painted look's, so the room's depth is drawn first (`Depth`) and no pixel is shaded
  twice, and the edges are smoothed by a last pass (`Post`) in place of the card's antialiasing. HD 4600, 1920x993, GPU ms a frame, painted then
  realistic: kitchen counter 15.1, 10.2; bungalow workshop 16.7, 11.7, hall 18.3, 14.3, attic 17.0, 13.1; farmhouse kitchen 14.3, 12.2; garage
  9.7, 9.5; den 11.8, 10.2; loft 13.1, 10.8; workshop 11.6, 10.7; worksite 13.8, 10.6. Without the depth pass the counter took 35.
  New photos: `tools/pack-textures.py`; where they came from: `textures/CREDITS.md`. `tools/test-real.js` checks the levels against the library.
* Bevels (looks only: a box stays a box to moving, the baker, the cutter and the bugs): a level lists in `square` the colors whose
  boxes stay square (walls, floors, the frame); the renderer bevels the edges of the other boxes of the level as baked (12% of the least
  size, at most 0.9) and draws upright posts eight-sided (`bevOf`, kept as `box.bev`). The shapes are cut the way the old map compilers
  made brushes (`boxPlanes`, `bevelPlanes`, `brushPolys`: planes `[nx, ny, nz, d, kind]`, each face a big square clipped by the others),
  their vertices kept (`BLK`, by box) until the box or its src moves; the bevel faces take light from the baked faces beside them. A cut piece is
  its src's shape clipped to the piece. A slope (`planes`, above) is drawn by the same code, with its planes added and no bevel.

## The damage tilt

`js/tilt.js` (Greg 12-17; Hunt only; the Deathmatch and the Campaign never see it). A hit's damage is multiplied by `Tilt.tune.right` (1.5) when
the weapon's class is one the bug family is soft to, `wrong` (0.5) when it is one it is tough to, else 1. Classes (`Tilt.tune.classes`,
the tag a weapon sets -> its class): shock = `blaster` (the Zapper); salt = `scatter`, `saltrifle`; chem = `spray`, `bomb` (the fog's own
sting, which hurts by hand, calls `Tilt.apply` itself); pin = `rifle`; blast = `rocket`; swat = `swatter`; crush = `hands`, `stomp`. Tags
with no class are x1: `plasma` (Hot Sauce's blast), `vacuum`, `cutter`, `wire`, `lamp`, `glue`, `script`. Families (`Tilt.tune.bugs`): ant,
grub, silverfish soft to chem, tough to blast; roach salt / shock; fly, moth shock and swat / salt; spider, centipede, queen, widow pin /
chem; spitter crush / chem; brute (the stag beetle) blast / salt and shock. The big ones (`e.prowler`, `e.mr`) and nests are outside it.
To tag a new weapon: `Hit.by = 'key'` before its `dmgEnemy`, and give the key a class in `Tilt.tune.classes`. `?tilt=off` or
`Tilt.tune.on = false` turns it off. The Pest Guide (`Tilt.guide()`) is drawn into `#pestguide`, the menu's Pests tab.

## The sandbox parts

Each part documents its own names in the comment at the top of its file; read that before using it. What is not
obvious from there:

* **Baker** (`bake.js`, header lists every field): `node bake.js <name> [lumel] [rays] [--quick] [--threads=N]`, and with `--fine` the realistic look's
  lightmap (`--fine --check`: is it of the level as it is now?). `bake.fine`: its lumel size, a third of `lm` if not given.
  A level may set `bake: { lm, rays, ambient, tight, small }` (`tight: true` stops light leaking through seams: the house
  uses it, the kitchen does not; `small`: the clutter with no charts, 4 cm if not given) and `parts: ['house-attic', ...]` (further `levels/<part>.js` files, run in that
  order; the page must load them in the same order). Level files run bare in the baker: no game globals.
* **Cutter** (`js/carve.js`): only what lies inside `L.rooms` and has `cut` 1 or 2 can be cut, and a hole may touch
  the edge of the rooms only where something solid stands behind it. So `rooms` must cover every wall and floor
  meant to be cut. `Carve.cut(hole, { force, quiet })`, `Carve.holeAt(...)`, `Carve.restore()`, `Carve.ring`.
  Anything else that changes boxes must `fire('world', box)`.
* **House** (`levels/house.js`, header has the plan and the recipe for a furniture part file): `L.B` (add a box),
  `L.C` colours, `L.T` patterns, `L.AUTO`, `L.CUT`, `L.plan.rooms.<room>`, `L.keep` (55 boxes that must stay
  empty: doorways, mouse holes, hatches, registers), `L.parts`, `L.shell`. The gloves (grab held) catch the edge of a hole in
  a wooden floor: line such a hole with `'S'` boxes. Furniture changes the box count, so re-bake after adding any.
  Furnished so far: the living room (`levels/house-living.js`) and the workshop (`levels/house-workshop.js`, which adds the lamp
  over its bench to `L.lights`). Its piano is a place to get into as much as furniture (its
  header lists the ways in) and its keys play (`L.piano`, read by `js/piano.js`). A furniture part adds its own colors, its own
  textures (pushed onto `L.textures`: pattern `11 +` the place), zones (put first with `unshift`: the more particular ones win),
  nests, vents, hearts, finds and keep boxes. `tools/test-house.js` judges the furnished house; `tools/test-piano.js` the piano.
* **Farmhouse** (`levels/farmhouse.js`, its header has the plan, the heights and the ways through): built like the bungalow, with
  its own copies of the wall, hole, door and window builders that take a storey (`y: 0` or `L.UP`). For its parts: `L.put`
  (a box by two corners), `L.paint` (a new color, its pattern, how it cuts), `L.kit` (`round`, `lying`, `table`, `chair`), and
  `L.UP`, `L.TOP`, `L.CELLAR`, `L.SHELF`. It borrows the bungalow's thirteen textures (patterns 11-23) and adds three (24-26).
  Its sloping walks (the stair's side wall, the cellar plank) are `'S'`: on a wooden slope the gloves (grab held) catch at every step.
  `L.where` is the Hunt's title line for the house ("in its walls, between its floors and down in the cellar").
  Its secrets (`levels/farmhouse-secrets.js`: a loose stone in the cellar, the clock's weight in the parlour, a board at the back
  of the bedroom wardrobe; an ant trail to the stone) and its wiring (`levels/farmhouse-wiring.js`: cables behind the two
  coverless outlets and down a cellar post, three frayed ends) are read by js/secrets.js and js/traps.js as the bungalow's are;
  the secrets part has its own `cutOut`, which keeps `L.shell` right, and lends it to the parts after it as `L.cutOut`. It has no zapper.
  `levels/farmhouse-walls.js` (loaded last) cuts its holes with it; `tools/test-farmhouse-walls.js` walks its ways and checks the
  wall dwellers come out of its vents inside the walls (`wall: true`).
  `tools/test-farmhouse.js` judges it: the bungalow's checks and floods, its ways walked, a Hunt, the bugs' map,
  the three big bugs and the blueprint played in it, and each secret opened and each wire sparking.
* **The Gamer's Den** (`levels/den.js`, its header has the plan and the ways through): one room, 420 by 460 and 250 high, and its
  closet; built like the farmhouse (hollow walls with studs, a `plate()` builder for walls with holes), its own 13 + 3 textures.
  A level may give the Hunt its own words: `L.heading` (the title, "THE DEN AT NIGHT"), `L.scene` (the win screen's line),
  `L.quiet` (the win's title). `L.stalker: 'megaroach'` puts the Megaroach loose in every Hunt there (js/prowler.js: kind
  `megaroach`; with `L.megaroach` set it is `undying` in a Hunt: brought down it only runs home and heals. In the other houses
  it is one of the four big ones and dies in its lair like the others).
  When the last nest goes, js/megaroach.js takes it over (or makes it, with `stalker=off`) at `L.megaroach.from`: it holds the
  Hunt's win (`MODES.hunt.holds`: functions, any true holds it) until it is dead. The fight: its shell lets `Megaroach.tune.armor`
  of a hit through; it tracks him over a floor grid of where its body fits (made when it comes out), stops, hisses and charges;
  a charge into anything taller than it climbs, or a rocket blast, throws it on its back (`up` [0, -1, 0]) and its belly takes
  `tune.belly` times; under half its life it rages, flies at him and calls roaches out of `L.megaroach.piles`; it also flies up
  when he stays out of its reach. The model is the roach drawn four times over (`MODELS.megaroach`; `bug.wings` spreads its
  hind wings). `tools/test-den.js` judges the room and the fight.
  The roaming Megaroach has the same moves (Greg 12-16): in js/prowler.js, striking or fighting with him in sight on a floor, it
  calls `Megaroach.brawl(bug)` and its brain is `megaroach` for `Prowler.tune.brawl` seconds (`bug.brawl`, `bug.mr.roam`: a grid
  `Megaroach.tune.roam` round it, no roaches called, no bar). Its damage stays js/prowler.js's (armour, floors, wounds), but on
  its back every hit counts as its weak spot and a blast throws it over; hurt twice it rages (flies every `fly.wait`). Between
  moves `Prowler.brawling` ends it (lost him `tune.lost` s, he hid, the time is up) and `Prowler.unbrawl` puts it back on the
  crawl map; any mood change (a wound: flee) ends it at once. A brawl starts only where its body is clear of every solid: hugging
  a wall on the crawl map it is first set a few cm off it, on its own side (`clear()`; core.js `moveEnt` would put a body that starts
  inside a wall's box out on that wall's far side), and with no such room it does not start. `tools/test-prowler.js` checks it.
  In the walls (Greg 12-18: "stuck in the wall ... by one of the outlets"): the crawl map takes it where a roach goes, through an
  outlet and along a wall's bays, where its body (40 long, 14 high) does not fit. `Prowler.fits(bug, x, y, z, up)` asks whether a kind
  with `room` (`Prowler.tune.kinds.megaroach.room`, cm) has that much free along each axis round its middle there. It never picks a
  place to stop where it does not fit (wander targets, the wall dwellers' vents, patrol, sneak and cut-off spots, js/stealth.js's
  search places). Every Big One (Greg 12-18: "it's too easy to see it in the walls"): in a gap narrower than `kind.tight` any way
  round its middle (12 cm, the Megaroach 14; a wall's bay is 10 between the drywalls) for `Prowler.tune.hide` s it is `bug.unseen`
  (js/render.js does not draw it; it is still heard and on the tracker, unless it has gone quiet: `bug.hush`, below) until it has been out that long, or at once when it strikes,
  fights, brawls or leaps. `tools/test-squeeze.js`.
* **The Roach Kingdom** (`levels/kingdom.js`, its header has the cut across the roof, the plan and the ways through): an attic
  bedroom 400 by 480 between knee walls 100 high; the roof's underside is y = 100 + x on the west and 500 - x on the east, the
  ridge at x 200, 300 high, a flat ceiling at 230 over x 132-268. Slopes are boxes with `planes` (the roof, the drywall under it,
  the rafters, the knee walls' tops, the gable walls cut off under the roof's top, the flag and the stains as decals just under the
  drywall, the blanket, the board in the hole). Its own words, `L.stalker` and `L.megaroach` as the den's, with
  `L.megaroach.ceiling` 200 (how high the boss flies); js/megaroach.js keeps the boss from walking off the edge of a hole in its
  floor. The baker's `rooms` step up under the roof, 20 at a time. `tools/test-kingdom.js` judges it (its own kept-space check
  counts a slope only where its planes have it).
* **The Workshop** (`levels/workshop.js`, its header has the plan and the ways through): one room, 668 by 648 and 278 high, hollow
  drywall walls on studs (the back, west and east walls; the house door in a 45-degree corner wall, a `planes` block), the garage
  door metal with two gaps under its seal. Its mouse holes and coverless outlets are on `L.plan.rooms.shop` (`mouseholes`,
  `outlets`) for the Big One to wait inside (Prowler's `ways`). `L.stalker: 'mother'`, no `L.megaroach`. The piano's keys are its
  `piano` (js/piano.js). Six hollow things in its own `huddles`. `tools/test-workshop.js` judges it.
* **The worksite** (`levels/worksite.js`, its header has the plan; `js/worksite.js`): 560 by 420, two storeys (floors at 0 and 268,
  ceiling joists at 512-526, roof deck at 600). `L.site` holds the boxes the Use key works (`fresh`, `door`, `hatch`, `cover`, `ply`,
  `bridge`, `bundle`, `ladder: { up, down }`, `jet`, `blade`, `pedal`, `nailer`, `breaker`, `vacSwitch`). A fresh sheet is `fresh: true,
  cut: 1` (Carve mends them at a new match); taped drywall has no `cut`. A find place with `want: 'rocket'` (or `'poison'`, a gun, a
  tool) always holds that thing in a Deathmatch (js/deathmatch.js `deal`): the three prizes, on the stepladder's cap, in the prize
  room at the top of the north wall's climb, and on a ceiling joist over the stairwell. A prize place holds its prize even off the
  bots' map: the shafts' ledges are too small to hold nodes, so the prize room is his alone (the exterminators leave what they
  cannot reach; `air` in tools/test-ways.js). The map takes about 2.5 hours of stuck-check on one core. Other parts' answers to the Use key go on
  `Secrets.uses` (`fn(hit, dir)`; true: it took the press). `R.dim` (1; the breaker: 0.06) scales the room's light and `R.lightAt`.
  `Ways.shut` (`{ link number: true }`, or null) keeps `Ways.route` off links a moved thing blocks. The exterminators work the
  things too (Greg 12-21: "make the bots use the Use key too"): `jobs()` in js/usables.js lists each thing's spots and when a bot
  wants it (`Use.jobs`; numbers in `Use.tune.bots`), and sets `e.errand` (`{ x, y, z, until }`), which js/bots.js walks to
  before anything else. `act(name, at, by)` takes who worked it, so a trap's frag is its worker's. Their flashlights are switched for
  what they gain (`lamp()` in js/bots.js, `Bots.tune.torch`; the room's light there counts `R.dim`). After changing its boxes: bake,
  `node tools/make-waypoints.js worksite`, `node tools/test-worksite.js`.
* **Things for the Use key in the other arenas** (Greg 12-21: "add usable features to the map like we've done for the worksite";
  `levels/<arena>-use.js`, each header says what its things are). Den: power strip (dark), keyboard (the subwoofer throws), shaken
  can, chair's gas lift, pizza boxes, the bed's blanket, live cables. Roach Kingdom: towel over the window (dark), the board down the
  hole, the dead rat's gas, alarm clock (a decoy), gas lift, pizza boxes, blanket. Workshop: power strip (dark), shop vac, the cart
  that rolls with who is on it, the printer shelf's board, paint can, piano lid, organ treadles (a lift). Kitchen: light switch,
  burners, tap, plank, pot, cutting board, pantry door. Only a Deathmatch has them. To add one: a row in the table, then the count
  (and `prey`) in tools/test-use-<arena>.js. A slope is `swap`ped, not `move`d under the floor. Look at it with
  `?play&mode=deathmatch&level=den&use=ramp&t=2` (without `t` a picture is taken before it has run).
  A press must be easy to see and to reach (Greg 12-21: "a button should be round and perhaps glow"): `button` in a row draws a round glowing
  one, and the key and its words then answer from close by, roughly facing it, not only with the crosshair on it (`near: true` gives that alone;
  `Use.tune.near`, `face`). A mark's ninth entry makes it a ball. Its real shape goes in `levels/<arena>-models.js`.
* **The kitchen as an arena** (Greg 12-19: "I want it to be a deathmatch arena, too"; after the giant-kitchen deathmatch maps, its own layout): the
  Campaign's first level is also a Deathmatch arena. Added to it (`levels/kitchen.js`, after the table): a second chair on the table's north side
  with two cookbooks stacked on its seat (steps up to the table), a third knocked over on its back by the left wall (cover), a loose plank laid from
  the counter down to the table (a slope: a bridge, the floor under it open), a cutting board stood on end at the counter's right end (the gap by
  the stove is then one climb from the floor to the wall cabinet's top), a baker's rack against the front wall (walk under it; each shelf has a gap
  at one end with two cookbooks as steps to the next, the low one in front; the shelf at 82 a hop from the table), and the corridor in the right
  wall runs on under the filling to the doorway on the pantry side of the door (the pantry is no dead end). None is a way off the floor without the
  gloves, so the Campaign keeps its order of tools; the fridge top and the glass cabinet stay hook-or-jetpack only (in the Deathmatch: off the
  bots' map). Its Deathmatch places are `L.arena.finds`. Its snipers' perches are its own, `L.arena.perches` (Greg 12-19: "put more sniper
  perches up high in the kitchen"): spots 6 cm in from the front edges of the wall cabinet, the hood, the spice shelf and the rack's top, the
  counter's lip, the plank, and one on the floor, since the map's nodes up there sit too far back to see down. js/bots.js `perches()` takes a
  level's own list where it has one (each perch then has `at`, its spot, reached from its nearest node by a few straight steps); a bot taking
  those steps or holding such a perch keeps its keys (the idle wait and wander would walk it off the edge). Since Greg 12-20 ("the bots are
  back to middle-of-the-room melee") every holder keeps its keys, in every arena, so a sniper or camper on its post scans along `perch.yaw`
  (test-bots' minutes still pass). `tools/test-kitchen.js` walks the new ways and sends a sniper to each perch.
* **Modes** (`js/modes.js`): one tuning table, `GAME.tune`; `arm()` gives the start's kit and deals the hook, the jetpack, the weapons
  and jars to `L.finds` (`tune.finds`); a bug with `maggot`
  set (js/signs.js) is scenery: the modes do not count it and the tracker does not show it; `GAME.game` holds the running numbers, `GAME.tracker`
  the motion tracker, `GAME.zone()` the name of the place the player is in.
  The Hunt puts its loose bugs a room at a time, and small bugs feeding at a share of the level's old food (`L.food`: `{ x, y, z, zone, what, kinds }`,
  laid by the clutter parts `levels/house-clutter-*.js`; `tune.hunt.feed`): a bug with `bug.food` goes back to it whenever it is minding its own
  business (js/ai.js `feed`), and a small bug that comes out later goes to the nearest food. tools/test-feed.js tests it.
  `tune.hunt.feed.extra` (more feeding places, all of them fed: a night's lamps or warm places) and `feed.pull` (the kinds that go
  to those in place of food) are null but on a night. `GAME.storey(y)` is the storey a height is on (0, 1, 2, by `L.floors`).
  The Hunt keeps points (`tune.hunt.points`: kills by `tune.cost`, nests, secrets found, a quick finish, less for being squished),
  shown by the nests on the HUD with what was just earned under them; the best for each difficulty is kept in `S.huntBest`.
* **Tonight's conditions** (`js/tonight.js`, its header has the whole of it): each Hunt is dealt a night (`Tonight.tune.nights`, by
  weight, a plain one as likely as each): Ant Night (more ants, the food feeds ants, the nests hatch ants by `AI.hatch`, the ant trails
  twice as busy), Moths at the Window (flies and moths round every lamp, the level's point lights but the zapper's; the zapper draws
  from further off) or Cold Snap (the bugs slower, by a copy of `D`, and crowded round `L.warm`). A night only changes numbers of the
  other parts, each noted and put back on the next `reset`; `Tonight.night` is the one in force, said at the Hunt's start, in its title,
  pause and end words. `tonight=` in the address forces one, and tools/harness.js adds `tonight=none` to every test's address that
  does not name it. tools/test-tonight.js tests it. (Waves' twists went with Waves, 12-18.)
* **The scarier Hunt** (Greg 12-22; the headers of js/loud.js, js/dark.js, js/pace.js and js/cat.js have the whole of it): his noise is what brings
  things to him, so each noise says what made it; the stalker's own hints about where he is are rarer and vaguer (`Stealth.tune.hint`,
  `Prowler.tune.again`), a loud one (`Stealth.tune.loud`) draws it out of hiding or back from giving up, and it goes dead quiet when it hears
  one (`bug.ai.deadT`). Its footfalls are `Prowler.tune.feet`. Late in a Hunt `Pace.gone()` (0..1, the nests destroyed) turns everything up.
  tools/harness.js adds `dark=off`, `litter=off`, `pace=off`, `cat=off` and `parts=off` to every test's address that does not name them. Tests:
  tools/test-loud.js, test-dark.js, test-pace.js, test-cat.js. None of it runs in the Campaign or the Deathmatch.
* **The scavenger hunt** (`js/parts.js`, its header has the whole of it; Greg 12-23): a thimble (the nose cone) by the sleeping cat, or in a hollow
  thing where there is no cat; a paper clip (the aerial) on the stalker, dropped when it is hurt until it runs (`wound`), so there is a stalker in every
  scavenger hunt; a button battery (the power cell) in a room with the lamp out; a birthday candle (the booster) in the last nest not in a wall; a marble
  (the window) up high. Found: a heart more, the nearest nest on the blueprint, twice the flashlight's time (`p.cell`), full guns, half as much jetpack
  again. The Hunt is held (`MODES.hunt.holds`) until all five are on the ship; `Parts.busy()` keeps the house filling when the nests are gone first.
  Places come from `L.finds`, which the levels' tests have walked, and a part that falls loose is pinned on the map, so none can be lost. The clues show
  beside the blueprint (`Blueprint.left`). A new stalker needs its row in `BACK` (how high the clip hangs). tools/test-parts.js tests it.
* **Hollow things and huddles** (`levels/house-hollows.js`, `levels/farmhouse-hollows.js`, the den's in `levels/den.js`, the kingdom's in `levels/kingdom.js`, `js/huddles.js`; the headers have the
  whole of it): things lying about at real size that the player walks into (a way in, a turn or a second way out, something to
  climb, and a find, a heart or old food inside), each a named zone. `L.huddles` lists them: `{ what, zone, thing, pocket, way, out }`
  (`thing` its box; `pocket` the box deep inside where a huddle packs, its `y0` the floor; `way` the points from the pocket out of the
  mouth, the last just outside; `out` the way the mouth faces). A Hunt deals 3, 4 or 5 of the pockets (easy, normal, hard) a huddle
  of 4 to 6 roaches (ants, twice as many, on Ant Night); the Deathmatch and the Campaign none. Asleep (`bug.huddled`, `brain: 'huddle'`,
  `noTouch`) they hold still, so the tracker never shows them, and the modes do not count them (nor does a nest's brood cap). A
  huddle wakes all at once (the player within 35 cm, his beam on one within 120, a noise of 0.4 or louder heard as the temper hears
  one, something hurt near it, one moved or gone): `Snd 'rush'`, each runs the `way` out and on to one side, then gets its kind's
  brain and `AI.rouse` (awake as if it had just noticed him). `Huddles.tune` holds the numbers. `huddles=` in the address:
  `none`, `all`, a number, `deal` (the usual deal even with `noe`); tools/harness.js adds `huddles=none` to every test's address
  that does not name it. tools/test-huddles.js tests it; a new hollow thing needs a clear run from its pocket out of its mouth for
  a roach (10 wide, 5 high; lips up to 3 are climbed) and room for the player (3.4 wide, 6.4 high) the same way in.
* **The night's sounds** (`js/audio.js`): the hum, the clock, creaks and drips in the floor and ceiling round the player, the heartbeat;
  and a level's own `sounds` (in `levels/house.js`), each from its place: `{ name, at or along, every, first, vol, pitch, then }`
  (`then`: a few more after it about the place, as the ducts tick after the furnace). All of them go through `Snd.at`: heard only
  within `Snd.tune.far`, dull through walls.
* **Jumping courses** (`levels/house-courses.js`): slick things hung high in a room (the gloves get no grip, the hook no hold), a
  find at the end (tier 3, `course` set). `L.courses` lists each one's standing places in order and where its start is climbed
  from; tools/test-courses.js has a bot climb there and make every hop, walking at the next place and jumping at the edge.
  The player jumps about 14 up and 45 across; a ledge up to `LEDGE` (3.5) over the feet is got onto from the air.
* **Secrets** (`js/secrets.js`, `levels/house-secrets.js`): `L.secrets` (a space: being in it finds it; its loot is stocked each game
  on the `start` hook), `L.movers` (boxes of the level that slide through steps when the use key, G, is pressed at them: out of the
  world while they move, drawn as meshes, put back moved, keeping their baked light; back where they were on `reset`; marked
  `.mover`, never cut), `L.trails` (scenery ants walking a path). G at anything else (but a dead bug: js/hands.js), or a punch (`knock`
  hook from js/hands.js), knocks: hollow within `Secrets.tune.hollow` of a secret's space. A secret's space must be sealed but for its mover (or the cutter):
  tools/test-house.js's flood counts a mover as a way in. The Hunt says the tally (`Secrets.found` of `Secrets.total`).
  `tools/test-secrets.js` opens each one (the farmhouse's: `tools/test-farmhouse.js`). Add a room's secrets in that room's part file, the same way.
* **Blueprint** (`js/blueprint.js`): a plan drawn as a cut through the player's floor (crawl space -40, the house 120, the attic 262; or the level's own `plan.floors`):
  solid what the cut goes through, outlined what stands lower. Built from `L.boxes` when first asked, again after `world`.
* **Traps** (`js/traps.js`, the sandbox only): T lays a glue board on the floor ahead (`p.glue`; the Hunt lays packs by the
  hearts' places). A crawler on a board gets `e.brain = 'glued'` and dies slowly; a brute or the queen tears free; a fresh board
  draws small crawlers that can see it (`'baited'`). `L.zappers` draw the flyers that can see them (`'lured'`) and kill them.
  `L.wires` spark (kill small bugs, hurt the player, make `noise`), and the cutter through one of `L.cables` sets its cut ends
  sparking. `Traps.tune` holds the numbers; tools/test-traps.js tests it.
* **Ammo** (`js/ammo.js`): in the sandbox `p.ammo` holds each gun's count (`Ammo.tune.guns`: most, found with, a pack); the
  Campaign leaves it null and nothing runs out. A weapon fires only if `spend(key)` (core.js) says yes; one with no count (the
  fists, the cutter) always may. Out of ammo fires the `dry` hook (a click, the next gun with ammo in hand). `Ammo.pack(of, x, y, z)`
  is a pack; the sandbox lays some out at its start (`Ammo.scatter`: loose ones by the heart places, the find places and the old food,
  and stashes of three at far find places the deal left over), kills drop them (`Ammo.tune.drop`, likelier the emptier the guns in hand,
  always with every one empty; `tune.many` for the big ones and nests). tools/test-ammo.js tests it and the Bottle Rocket Launcher.
  A weapon may fire another's ammo: its def's `ammo: 'scatter'` (the Salt Rifle shares the Salt Shaker's packets); `ammoOf(key)` in
  core.js gives the kind, and spend, the count, the drops and the supplies all go by it (`Ammo.hungry()` lists kinds of ammo, not guns).
* **Weapon keys** (core.js `SLOT`, 12-17): in the sandbox each number key holds a group, and pressing it again goes to the next of that group
  the player has (1 fists, swatter; 2 Zapper; 3 Salt Shaker, Salt Rifle; 4 Hot Sauce; 5 spray, canned air, vac; 6 cutter;
  7 Pin Rifle; 8 rockets, bug bomb, cherry bomb (js/cherry.js adds its own: `SLOT.cherry = 8`); 9 caps). `keyOf(key)` is the key a weapon is on, for the messages. The Campaign keeps keys 1-9
  as the weapons in the order they came. The weapons added 12-17 (`T.finds.extra` in modes.js) are dealt after the others, in a new order
  each game, to the find places left once the jars have theirs, so a small house has only some of them; a def's `here()` false keeps
  one out of a level.
* **A weapon's models in a file of its own**: `window.Gear` (the end of js/models-gear.js) has what they need (`Gear.gun(key, def)`,
  `Gear.pickup`, `Gear.world`, `Gear.put`, the mesh colours). `js/models-kit-a.js`, `-b`, `-c` hold the 12-17 weapons' models.
* **Something loose in the house** (`js/prowler.js`, the sandbox only): the menu's "Something's loose in the house" (`S.loose`), or the address, puts
  one big bug in the house, in one of the level's `L.lairs` (`{ x, y, z, zone, via }`: via, the ways to it from the house's own floor, places to go by
  in turn, because the bugs' way-finding gives up on long ways between floors). One of four kinds, at random: the Long One (`longone`: the house
  centipede's model at 2.6 times, `MODELS.longone`), the Mother (`mother`: the wolf spider's at 2.4, `MODELS.mother`, both in js/models-crawlers.js),
  the Jumper (`jumper`: a camel cricket, `MODELS.jumper` in js/models-insects.js), the Megaroach (`megaroach`: the roach at 4 times, `MODELS.megaroach`). Its header has the whole of how it behaves; `Prowler.tune` every number. It hunts by
  itself, not on a schedule; the modes do not count it, the tracker shows it as a big red blip from further off. `tools/test-prowler.js`.
  With js/stealth.js it hunts what it believes, not him: moods `alert`, `investigate`, `search`, `camp` (at the mouth of a hollow thing he is in:
  it shuns every spot inside `L.huddles[i].thing`, and does not lunge, pounce or hop there) and `giveup` are added, `stalk` chases the last place it
  had him, and the tracker shows it only while it moves or for 2 s after he hears it (`bug.heardT`), grey / amber / red by mood. Its own sounds go
  through `Snd.big` (placed all round his head, HRTF, three at once at most). `tools/test-stealth.js`.
  Since 12-16: seen from a calm mood it goes `spotted` first (a beat, `tune.spot`, with `Stealth.spotted`: sting, red flash, big eye with
  "!", rumble); searching, it sniffs him out within `Stealth.tune.sniff`; losing him as he runs it may come out ahead of him through the
  walls (`tune.cut`); after a hunt in which it saw him it patrols near there (`tune.patrol`, `bug.ai.patrol`). `Stealth.diff(name)` scales
  its senses and those by the menu's difficulty (`Stealth.diffs`).
  Since 12-18 (Greg: "scarier ... the way that it hunts"), every kind: hunting him (stalk, investigate, search) within `tune.hush` cm,
  waiting at a way in, or coming back on the quiet it is `bug.hush`: no scratching or tapping, no footsteps (js/audio.js), off the
  tracker (js/modes.js). In a wall ahead of him as he looks its way it may go round through the walls and come out behind his back
  (`tune.flank`, `sneak(..., behind)`; `sneak` prefers behind his back anyway). Stalking him out of sight it (not the Megaroach: it does not fit in a wall) may wait just inside a hole
  near where he is going (`tune.lurk`, `bug.ai.lk`): the holes on `L.plan` (mouse holes, outlets, pipe holes, floor registers), each
  with the crawl map's spot inside it (`Prowler.ways()`), bursting out when he comes within reach of it or of the hole. Giving up after
  a hunt in which it had him it may go off, heard going, and come back on the quiet to where it lost him (`tune.double`, `bug.ai.dbl`,
  `bug.ai.sly`) in place of patrolling. `tools/test-hunt.js`.
* **Brains and map** (`js/ai.js`, `js/nav.js`): `AI.spawn`, `AI.emerge`, `AI.brainFor`, `AI.rouse` (a bug awake now, as if it had
  just noticed the player: js/huddles.js); `Nav.dist`, `Nav.nearest`. `AI.kit`: the pieces of
  js/ai.js's brains for another part's brain (js/prowler.js).
  A mode with `temper: true` (the Hunt) gets the Hunt's temper (js/ai.js has the whole of it): the small bugs run from the
  player once they notice him, the big ones hunt him `AI.hunters` at a time and give it up, and a bug with `bug.home` (a nest)
  guards it. `AI.temper = false` turns it off (tools/test-ai.js tests the plain ways); `AI.tune` holds its
  numbers, `AI.hunting` how many are hunting now; tools/test-temper.js tests it. `AI.hatch` is the kind a nest hatches (null: a grub
  7 times in 10, else an ant; js/tonight.js sets it for Ant Night).
  The map is built only when somebody asks, so the Campaign never pays for it.
* **Models** (`js/rig.js` header, and the roach in `js/models-insects.js` as the worked example). Keep paint
  values inside 0..1.

## Checking your work

* `tools/test-all.sh` runs every `tools/test-*.js` (about five minutes). A few tests time themselves, so run it
  with nothing else heavy going on: a busy machine can fail one of them.
* `node tools/test-campaign.js` must keep printing `all 30 passed`; `node tools/test-calm.js` checks how the campaign's bugs come at you; `node tools/test-garage.js` judges the second level (its ways walked, the Widow's fight).
* After moving boxes, `node tools/stuck-check.js <level> [--gloves]` looks for places he can get into on foot and not out
  again (no jetpack, no hook): it walks, jumps and climbs from the start to everywhere it can, then checks each spot still
  has a way back. Slow (minutes to an hour a level, so not in the suite); houses and the garage start with the gloves, so
  check those with `--gloves`. Fix a trap with a way out (a gap, a step, a notch), then add it to `tools/test-stuck.js`.
  In an arena (the den, the Roach Kingdom, the workshop, the kitchen, the worksite), re-run `node tools/make-waypoints.js <level>` too (it runs stuck-check `--gloves --graph` itself;
  `--graph=<file>` takes a saved run instead), then `node tools/test-ways.js <level>`: the bots' map is made from the same reach data.
  After moving a box one of an arena's things works (`levels/<arena>-use.js`), run `node tools/test-use-<arena>.js`: a region that no longer finds its box fails there.
  A new arena: make its map, add its `<script>` after the level's in index.html, and its row to test-ways.js's `ARENAS` (and to the arena
  lists in test-deathmatch.js and test-bots.js).
* Write your own `tools/test-<part>.js` with `tools/harness.js` (read its header). It runs the real game code in
  Node with a stand-in page: logic only. `stDraw(n)` also runs the drawing code against the stand-in, which
  catches models that throw. Put `process.env.TBH_ONLY = '<your parts>'` first, so that a part somebody else is
  writing cannot break your tests. `boot(query, { gl })` hands the game your own stand-in WebGL context (one that records the calls:
  `tools/test-instancing.js`).
* Pictures: `tools/shot.sh out.png '?play&all&at=300,0,215&look=-60,8' 800,450` (software rendering: up to a
  minute each, so take few, small, at most two at a time; write them to your scratch folder, not the project).
* Address options: `play` (no menu, runs without the mouse), `all` (every tool and weapon; in the sandbox, every weapon from the start instead of finding them), `noe` (no campaign
  bugs), `god` (cannot be hurt), `at=x,y,z`, `look=yawDeg,pitchDeg`, `mode=`, `level=`, `t=seconds` (run that
  long before the first picture), `bright` (even light, no shadows), `bugs=type@x,y,z@opt...;...` (stand bugs
  somewhere: options `walk` or `walk=radius`, `up=x,y,z`, `yaw=deg`, `speed=n`, `brain=name`, `dead`; default brain
  `pose` stands still or walks a circle), `meshtest`, `cut=x0,y0,z0,x1,y1,z1;...` (holes cut at every start),
  `wi=cutter` (or a number: that weapon in hand at the start), `stalker` (something loose in the house, whatever the menu says; in the sandbox:
  `stalker=longone` (or `mother`, `jumper`, `megaroach`; `centipede`, `spider`, `cricket` too) that kind, `stalker=mother,now` hunting at once instead of after half a minute or more, `stalker=off` none), `stealth=off` (the stalker always knows where he is, as before js/stealth.js),
  `tonight=ants` (or `moths`, `cold`; `none`: a plain night) that night for the Hunt (js/tonight.js),
  `huddles=all` (a huddle in every hollow thing's pocket; or a number of them, `deal` the usual deal even with `noe`, `none`) in the Hunt (js/huddles.js),
  `dark=off`, `litter=off`, `pace=off`, `cat=off`, `parts=off` (those parts of the Hunt off), `parts=on` (the scavenger hunt, whatever the menu says), `cat=awake` (she is up from the start),
  `noinst` (the meshes drawn one call each, not instanced: to compare), `shade=off` or `shade=walls` (the exterminators' flashlights through walls
  as before 12-23, or stopped by walls and not by bodies).
