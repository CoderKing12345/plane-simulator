PRO FLIGHT SIMULATOR — RUNWAY + AIRCRAFT FOUNDATION UPGRADE

This is a staged replacement package. It has NOT been pushed to GitHub.
Do not replace your live files until the full package has been reviewed and tested.

Files:
- index.html: new PRO FLIGHT SIMULATOR branding and launch interface
- styles.css: refreshed responsive styling (complete stylesheet)
- main.js: simulator rendering, cockpit UI, HUD, camera and input
- aircraft.js: procedural passenger jet and cockpit with subtle paint texture
- flight.js: runway-aligned flight model, takeoff/landing approximation and animated gear stow/deploy
- world.js: textured runway 09/27, threshold markings, centreline, touchdown marks, runway lights, grass and taxiway

INSTALLATION (only when ready):
1. Back up the repository.
2. Replace all six files in the repo root with the matching files in this package.
3. Keep the Three.js import map and module script in index.html as provided.
4. Commit the files together in one commit.
5. Test on desktop and mobile after GitHub Pages finishes deploying.

CURRENT ENVIRONMENT SCOPE:
- Detailed runway and basic taxiway are included now.
- A complete terminal, apron, hangars, ATC tower systems, gates, ground vehicles and larger airport will be a later phase.
- Aircraft geometry and textures are procedural. This is not yet a photo-realistic authored aircraft asset.
- Flight dynamics are a browser-game approximation, not certified aerodynamics.

CONTROLS:
W/S pitch, A/D roll, Q/E rudder, SHIFT/CTRL throttle, G gear, F flaps, B parking brake, C camera, P/ESC pause, R reset.
