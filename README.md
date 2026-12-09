# SUMI FLIGHT — Alpha 0.3

A browser-based Three.js flight-simulator prototype.

## Run locally
Serve this folder with a local static server, for example:
`python -m http.server 8000`
Then open `http://localhost:8000`. Three.js is loaded from jsDelivr, so internet access is needed.

## Controls
W/S pitch · A/D roll · Q/E yaw · Shift/Ctrl throttle · G gear · F flaps · B brakes · C camera · P/Esc pause · R reset.

## Honest build status
This alpha improves the aircraft silhouette, airport scene, HUD, camera handling, and adds touch-screen control buttons. It remains a procedural prototype. Aircraft and terrain are not production-grade assets; the aerodynamic model is simplified; cockpit interior, real terrain streaming, authentic airport data, weather, sound, and fully tested mobile gameplay are not yet implemented. It is not equivalent to Microsoft Flight Simulator.

## Next milestones
1. Integrate a high-quality, appropriately licensed aircraft glTF model.
2. Build an actual cockpit with live instruments.
3. Replace placeholder world geometry with licensed terrain/airport assets and level-of-detail streaming.
4. Validate a more complete aerodynamic and landing model.
5. Add weather, sound, and broader device testing.
