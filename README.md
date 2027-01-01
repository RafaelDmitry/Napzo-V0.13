# Napzo v0.13

A travel alarm for passengers. Open the map, allow location access if you want to centre it, then choose a destination. No destination is selected on launch. Search by name, enter latitude and longitude, or tap the map. Try simulation works without GPS.

[Open Napzo](https://rafaeldmitry.github.io/Napzo-V0.13/) · [Account](https://rafaeldmitry.github.io/Napzo-V0.13/app.html#account)

## Travel progress

Open [Progress](https://rafaeldmitry.github.io/Napzo-V0.13/profile.html), [Badges](https://rafaeldmitry.github.io/Napzo-V0.13/profile.html#badges) or [Rewards](https://rafaeldmitry.github.io/Napzo-V0.13/profile.html#rewards). Pin three earned badges, preview locked rewards and switch unlocked items. Select an equipped sound under Built-in alarm. Local files and linked videos keep their own playback settings.

A new GPS trip counts at the first ring with at least 25 measured metres and 10 seconds. Practice, time-only, backup and repeated alarms do not count. Each trip earns 20 XP, each whole kilometre 1, each badge 50 and each new identified city 100. Level n requires 5 × (n − 1) × (n + 18) XP, capped at level 99. The 21 badges track distance, travel, local arrival time, consecutive days, detected headphone output and saved places. The city register uses up to 2,000 distinct normalized destination labels. Start a trip with accurate GPS and an internet connection to sync. Progress begins with v0.13. Deleting history leaves lifetime progress intact.

Guest progress stays in this browser. Firebase stores account progress in progress13 and a restricted projection in showcase13. Profile visibility and blocks also apply to level, badges and cosmetics. A transaction checks the last counted arrival to prevent duplicates. The rules check the notebook, elapsed time, speed limits, level and unlocks. Client GPS and device reports are estimates and can be spoofed. Do not use XP for prizes with monetary value.

## Alarm sound

[Open the sound controls](https://rafaeldmitry.github.io/Napzo-V0.13/app.html#sound) or tap the sound name next to Alarm mode. Settings also has a shortcut. Use Test audio to preview sound. Test on the main ticket respects the selected Sound, Vibrate or Both mode.

- Choose one of eight built-in signals, all synthesized locally with Web Audio. No samples or third-party recordings are used. New imports accept up to 10 MB and 5 minutes per file. The first 30 seconds are selected by default. Move the start and end controls to choose up to 60 seconds without changing the original file. Looping repeats that selection. Previously saved selections remain available. The library can shuffle tracks and read supported MP3 title, artist and cover tags. A recording stops after one minute or when the tab is hidden.
- Files, recordings and links are local to the browser, including across sign-out. Remove them from My audio or Links on shared devices. No audio is sent to Firebase. Clearing site data can remove files and preferences.
- Connect earbuds in system settings first. Direct output selection and disconnect detection depend on browser permissions and support. Output choice applies to this session. System default can be a speaker. Test with the intended device and media volume before travelling.
- Use a video you are authorized to play. The [YouTube player](https://developers.google.com/youtube/terms/required-minimum-functionality) requires a visible foreground tab and a network connection. Napzo falls back to Classic on a playback error, blocked autoplay, missing audio, hidden player, or custom output selected for a video. The fallback also needs working browser audio. Keep the tab visible and the screen on.
- A Spotify link is an optional manual shortcut. [Spotify's developer policy](https://developer.spotify.com/policy) requires written approval for alarm playback. No Spotify credentials, streams or downloads are used.
- Change volume, looping, fade-in, vibration pattern or the extra snooze shortcut (1–30 minutes). The existing second reminder remains in Settings. Simulations still use short snoozes.

## Profiles and people

Open [My profile](https://rafaeldmitry.github.io/Napzo-V0.13/profile.html) from the account menu or My trips → Account. Choose a username and visibility. Profiles start private. The Google photo is optional. Changing a username releases it and changes the profile link.

- Private profiles are hidden. Existing connections are retained.
- Followers only lists a name and handle for signed-in people. Approved followers can see profile details and totals.
- Public shows profile details and totals to signed-in people. A shared link still requires sign-in.
- Blocking removes both follows and denies access to profile details. The search directory for discoverable profiles contains only name, normalized name, username and visibility. Reports go to reports11 for manual review by a Firebase administrator.

The graph and summary cover the last 100 history entries. Simulations are excluded. Time-only alarms count toward alarms only. Distance is a GPS estimate up to the first ring. Only identified cities are counted. Older trips can lack distance or duration. Changes to history in this version update the summary. Opening the profile refreshes it from the private history, including changes made on earlier versions. These self-reported statistics are for personal use.

## Google sign-in on GitHub Pages

The web client uses Firebase Authentication and Cloud Firestore. Guest mode also works without Firebase. Selecting Sign in opens the account screen. A Google popup is requested only after you choose to continue. Firebase restores the session after a reload or browser restart when site storage is available. To sign out on this browser, open My trips → Account → Sign out. Sign out before leaving a shared device. Clearing site data or revoking the session can require a new sign-in. Other tabs can refresh their account list manually.

To deploy a fork, create a Firebase web app, enable Google as an authentication provider, add the GitHub Pages hostname to the authorized domains, then create a Firestore database in production mode. Publish the included Firestore rules before enabling account writes. In web/firebase-config.js export the public Firebase web settings as firebaseConfig. Do not add private keys or service account files. GitHub Actions publishes only web/.

The private notebook lives at notebooks/{uid}. It is limited to two lists of at most 100 entries each. The notebook rules reject anonymous requests, cross-user access and collection listing. Run `npm ci` and `npm run test:rules` with JDK 21 to exercise the rules against an isolated demo project.

## My trips

Tap the bookmark beside a destination to name it. Reuse or edit saved places in My trips. An alarm adds one history entry the first time it rings, including labelled demos. A snooze does not add another. The most recent 100 places and 100 alarms are kept per list. Clearing history keeps saved places.

Browser mode stores both lists in local storage. Account mode opens separate lists for the signed-in user. Existing local data is never imported automatically. New trips can also include estimated distance, duration and destination city. Live GPS samples are discarded. Account requests require a trusted server identity and database. Browser data is separate from the signed-in account.

## Development

Use Node.js 24. Run `npm run dev` and visit [localhost:4173](http://localhost:4173/). Run `npm test` to check the alarm and storage logic. Run `npm run build` to bundle the worker.

## Optional local Node adapter

Run `npm ci` in the project root. Create a web client for [Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) and register `http://localhost:4173` as an authorized JavaScript origin. Set the environment variable `GOOGLE_CLIENT_ID` to its public client ID before running `npm run dev`. Open My trips and select Account. The Google button loads only on request. No client secret is used.

When serving behind an HTTPS reverse proxy, set `NAPZO_ORIGIN` to the exact registered origin and forward the Authorization and Origin headers. Keep `napzo.sqlite` on persistent storage outside the web directory. The Node server verifies each Google ID token using [Google's server library](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token). Sign in again after expiry. The guest and account lists stay separate.

When no Firebase web configuration is present, localhost can use the Node adapter. A deployed Pages site uses Firebase directly.

## Credits and map data

The slider is adapted from pacekit's Motion Slider (https://21st.dev/@pacekit/components/motion-slider, https://ui.pacekit.dev/r/motion-slider.json). The segmented selector and theme change are independent CSS/JS adaptations of Théo Balick's segmented control and Arunachalam's theme wipe on 21st.dev. Original vehicle artwork, ride animations and ticket layout. The Napzo Railway assets include the Zozo sprite, mark and fonts. Leaflet, Lucide and font licenses are included in web/ To rebuild component.js, run npm ci in src followed by npm run build.
Semarang vector tiles in web/tiles are an extract via https://openfreemap.org/ in OpenMapTiles format, © OpenStreetMap contributors (ODbL, https://www.openstreetmap.org/copyright). Remaining map tiles are fetched as needed. Global text searches sent on submit use Photon. GPS distances and alarms run locally and are not continuously reliable if the device is asleep or the tab is hidden. In the original Radius mode transport changes the interaction and the trigger uses straight-line distance.

## v0.4 experiment

Open the Zozo gallery from the mascot or the selected transport name. Choose an outfit and confirm to update the ticket and radius slider. The sprite sheet in web/assets/zozo-travel.webp includes seven travel outfits and two pajama poses. The original sleeping sprite appears while monitoring. Try simulation walks through sleep, approach and arrival without using GPS.

## v0.5 experiment

Select Radius for straight-line distance, Route for remaining path length (100 m to 5 km), or ETA (1 to 30 minutes). Set a destination first. Choose Set route, then use GPS, pick the origin on the map, or trace a path in travel order and enter an average speed. The bell marks the modeled trigger. An already-satisfied threshold triggers immediately. Unfold the map for more room.

OSRM via FOSSGIS (https://routing.openstreetmap.de/about.html) handles car and foot routes. Bus and motorbike use the car profile as an estimate. Train, boat and plane use user-drawn paths. No timetable or live traffic data. The browser sends endpoints on explicit automatic planning and for off-route recalculation. Server logs may contain coordinates. Manual route matching is local. Web tracking relies on foreground GPS fixes and can fail when the screen locks or connectivity drops.

The Semarang samples use OpenStreetMap geometry from OpenFreeMap rail tiles and FOSSGIS car and walking routes, © OpenStreetMap contributors (https://www.openstreetmap.org/copyright), ODbL. Rail and road example durations are simulated. A sample can only run in simulation. GPS alarms require a separate route setup. Snapping ends at the nearest routable point. Dashed endpoint connectors are excluded from distance. ETA weights per-segment time by recent GPS progress. Leaving a drawn path pauses the alarm until the user returns. The browser does not save path coordinates to local storage.

Test geometry and timing with `node src/path.test.cjs`. The browser demo runs in ten seconds, stopping where the chosen threshold is crossed.

## v0.6 · Smart Transit

Open Schedule, choose Rail or Transjakarta, and enter an origin, destination, date and earliest departure (WIB). Select a departure to preview stop times, then use that trip. Direct journeys only. Stop uses the number of stops before arrival. Smart takes whichever threshold comes first, remaining minutes or stops. Zero stops means arrival. In GPS mode the arrival trigger accepts the final 20 m along the route within 40 m of its geometry. Try simulation advances to the trigger in ten seconds, with the schedule arrival time shown. Real trips use GPS progress, segment times and estimated pace. Start when on board. GPS position alone cannot distinguish services sharing a track. There is no live vehicle, disruption, traffic or holiday feed. The difference from the planned trip is an estimate. Keep the tab visible and the screen awake.

Static data adapted 29 Dec 2026. Rebuild from the five extracted directories with python3 src/import_gtfs.py INPUT_DIRECTORY. The importer groups stop sequences, attaches stops to the route polyline and excludes inconsistent times and unusable geometries. Schedule data downloads only when opening a transit tab. No GPS position is sent to a schedule provider.

- bus/ from https://gtfs.transjakarta.co.id/files/file_gtfs.zip, GTFS Static © 2026 PT Transportasi Jakarta https://ppid.transjakarta.co.id/informasi/berkala under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Bus times are estimates from frequency intervals. 233 route codes in this snapshot.
- train/, lrt-jakarta/, lrt-jabodebek/ and lrt-palembang/ from https://modahub.petakpeta.com/gtfs/ (mrt-jakarta.zip, lrt-jakarta.zip, lrt-jabodebek.zip, lrt-palembang.zip). Community timetables. Credit ModaHub by PetakPeta and © OpenStreetMap contributors. Adapted rail database under ODbL 1.0, individual contents under DbCL 1.0. See web/transit for notices and transformed data.
- Use node src/services.test.cjs to check geometry, calendars, frequency calculations and alarm thresholds. Manual planning and Semarang simulations remain available outside these feeds.

## v0.7 · Zozo

Seven hand-coded layered SVG outfits and three pajama states with CSS motion. Open the gallery from Zozo or the selected transport name. Settings switches between vector and classic artwork. Reduced motion is supported. The transit and gallery selectors use a Motion layout transition adapted from Build UI Animated Tabs listed on 21st.dev. See web/vendor/animated-tabs.txt. The Motion Slider also supports stop and Smart triggers.

### Jakarta and Semarang examples

The location search includes Jakarta, Semarang and additional suggestions. Typed searches span cities. Enter submits global search. Jakarta starts at Bundaran HI, or Monas for bus users. Selecting a local suggestion saves only the example city preference alongside existing settings. The starting pin is an example destination. The location control uses GPS separately.

Jakarta shortcuts open the direct timetable for Lebak Bulus to Bundaran HI or Blok M to Monumen Nasional. Route and ETA support preloaded examples to Bundaran HI (MRT, car, motorbike, walking) and Monas (bus). The planner can switch examples between Jakarta and Semarang. See web/vendor/jakarta.txt for attribution. The Jakarta basemap requires an internet connection.

## v0.8 · Flight and marine tickets

Select Plane or Boat and open Timetable or Time. Choose a sample and run Try simulation, or select Manual to enter a ticket. Airport search supports IATA, ICAO where recorded, city and airport names. Port search supports port codes and names. For ships, enter up to eight intermediate calls, with a date and time at each, and optionally wake before an earlier port. Times are interpreted in each directory location's time zone. Skipped local hours are rejected. Repeated hours can be disambiguated. Enter any known delay in minutes. The flight number or ship name is a label. This version has no live airline, AIS or ferry feed. Examples, map arcs and simulated motion are illustrative only. Port coordinates can be city centroids. Check the correct terminal and time zones against the ticket.

The Time trigger uses a local timestamp and needs no GPS or internet once armed. A real ticket can also be used in Radius mode by enabling the backup time checkbox. The first trigger wins. Keep the screen on and tab awake. Browser suspension, muted audio and page closure can delay or prevent alarms. Remember this plan stores a draft on the device including trip details. Reopen the appropriate timetable to reuse the draft. Reloading or reopening never arms an alarm by itself. Settings can clear both saved plans. The full site, maps and initial directory downloads still need a connection.

The Motion Slider and Animated Tabs adaptations from 21st.dev also drive the new profile limits and flight/ship picker. Dynamic distance limits apply to Radius and Route. Limits per mode are train 100 m–25 km, bus and car 100 m–10 km, motorbike 100 m–5 km, plane 5–300 km, boat 500 m–50 km and walk 10 m–1 km. Corresponding lead times are 1–60, 1–60, 1–60, 1–30, 5–120, 5–180 and 1–15 minutes. Settings also offers the earlier classic slider ranges. Each mode stores its own preferred values.

Run node src/clock.test.cjs along with the earlier test suites. Rebuild the local directory with python3 src/import_hubs.py INPUT_DIR. The input names are airports.csv (OurAirports), air (mwgg airports.json), and ports (marchah lib/ports.json). See web/vendor/hubs.txt for licenses and provenance. The compiled directory contains 7,561 airports and 1,589 port localities with supported time zones. Coverage is incomplete.

## v0.9 · Live reports and alarm controls

The 21st.dev Build UI Animated Tabs adaptation also switches live sources. Select Plane or Boat, then Live. Pick a report and check the local dates, origin, destination and lead time. Position reports can be linked to a manually entered timetable. The map shows a separate vehicle marker where a recent position is available. Its position does not substitute for passenger GPS. Simulation remains illustrative.

- [ADSB.lol](https://www.adsb.lol/) via the public API under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Radio callsign or six airport areas including Jakarta and Bali. No inferred landing time.
- [Flight data from Avinor](https://www.avinor.no) for six Norwegian arrival boards. A matching updated estimate can adjust a linked alarm.
- [Fintraffic / Digitraffic](https://www.digitraffic.fi/en/marine-traffic/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted passenger ship reports around Finland. A fresh position alone does not verify a crew-entered ETA. Exact destination code and recent metadata required.
- Only these public sources are enabled by default. Optional Aviationstack and VesselAPI adapters are dormant without server secrets. They require independent verification and plan review before enabling. Never put keys in web assets or commit credentials.

The read-only gateway uses provider allowlists, short-lived memory caches and atomic usage limits in DB. The migration in drizzle creates counters only. No passenger locations or ticket records are stored in the database. Saved plans stay on device. Live checks send a callsign, airport or ship identifier as needed. Losing the feed keeps the last alarm time. Check the schedule independently. Sleep, tab suspension, or a muted device can prevent an alarm.

The vector Zozo preview plays the sleep, ringing clock and startled sit-up sequence. The classic art and reduced-motion setting remain available. Optional gradual volume, an unanswered alarm reminder and manual snooze are available. Simulation accelerates snooze and reminder timing. See Settings for the roadmap.

## Zozo in transit

Open /#zozo-travel to preview all seven vector scenes without changing the saved style. Choose a mode with a tap or the arrow keys, then tap Zozo or use Replay to repeat the gesture. The ticket and gallery share the same SVG. Separate poses for waiting, sleeping, waking, ringing and snoozing continue to use the existing artwork.

Each gesture confirms the selected transport. The hat tip, fare card, travel pillow, visor, paper plane, lifebuoy and folded map distinguish the trips at ticket size. Animations settle in 2–3 seconds so the distance and ETA stay easy to read. With system motion reduction or app animations disabled, the props and selected marker remain visible. Check both themes at 320px and wider, including keyboard navigation, a switch to Alarm, and a return to Travel.

Open /#zozo-sleep to see three Zs build from left to right, fade together, and repeat with each breath. Zozo's beak opens slightly with each breath. In /#zozo-wake the same beak opens wider in a yawn and closes before the eye rub. In /#zozo-alarm the bell startles the cat. Its back arches, its fur stands up and its paws and tail trail the jump out of the right edge of the frame. The camera pulls back by up to 4% and shakes briefly around Zozo. Only the portrait moves.

Use Replay or tap the portrait to repeat a gesture without sound. Settings > Animations and the device motion preference control movement. With motion off, all three Zs are visible during sleep and the alert shows Zozo after the cat has left the frame. The small gallery sample stays still to keep attention on the main portrait.
