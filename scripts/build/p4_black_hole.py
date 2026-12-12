"""Project 4 (Black Hole Ray Tracer): hand-written build guide.

Numbers were checked with an RK4 run in C (dφ = 0.001):
flat b = 10 bend 0; b = 100 bend 0.0412; b = 5.0 falls; b = 5.3 bends 3.56 rad;
shadow 5.19615; shadow half-angle at r = 50 is 5.84°.
Run: python scripts/build/p4_black_hole.py
"""

import math

from common import experiment, paper, primer, step, write

S = {}

S["1"] = {
    "primer": primer(
        "u = 1/r turns the path of light into a wave equation, the same shape as your spring.",
        "Spring: x'' = −x. Light in flat space: u'' = −u. Same code, different letters.",
        "In flat space, u = sin(φ) ÷ b. Where is u biggest, so the ray is closest?",
        ["φ = 0", "φ = π/2", "φ = π"], 1,
        "sin is largest at π/2: the ray is closest halfway, at r = b."),
    "steps": [
        paper("paper-flat", "Paper: flat space",
              "Hand-check 1: u = sin(φ) ÷ b with b = 10. At which φ does u return to 0? (Answer in radians.)",
              "At φ = π = 3.1416. The bend φ − π is exactly 0.", round(math.pi, 4), 0.0005, "φ where u returns to 0"),
        step("test-flat", "Test flat space first",
             "tests/test_rays.py: trace_ray(b=10, dphi=0.001, bend_on=False) returns (status, phi_end); assert status == 'escaped' and abs(phi_end − π) < 0.001. Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=6),
        step("trace", "Write trace_ray()",
             "src/blackhole/rays.py: state (u, du/dφ), your step_RK4, acceleration −u (+3u² only when bend_on). Start u = 0, du/dφ = 1/b. Stop when u goes back below 0 (escaped) or reaches 0.5 (fell in), or after a maximum number of steps.",
             "The test passes.", commands=["pytest"], pytest=2,
             rungs=["What plays 'position' and 'velocity' here?",
                    "Position is u, velocity is du/dφ, and the 'time' is φ.",
                    "Loop: state = step_RK4(state, dphi); phi += dphi; check u < 0 → escaped, u ≥ 0.5 → fell in.",
                    "def accel(u, bend_on):\n    return -u + (3 * u**2 if bend_on else 0.0)"],
             minutes=12),
        step("draw", "Draw the straight line",
             "Keep the (u, φ) pairs and plot x = cos φ ÷ u, y = sin φ ÷ u (skip u = 0). Add a dot at the centre.",
             "A straight line passing 10 from the centre. That is the Done-when.", minutes=8),
    ]
}

S["2"] = {
    "experiment": experiment(
        "The step size dφ, near the shadow (trap: steps too big near b = 5.2).",
        "Trace b = 5.3 with the bend on, once with dφ = 0.01 and once with 0.001. Print both bends.",
        "With dφ = 0.001, what bend does b = 5.3 give (radians)?",
        "Bend for b = 5.3", 3.558, 0.01,
        "My run: 3.558 rad. If the two step sizes disagree in the second decimal, the bigger step is too big.",
        commands=["pytest -s"]),
    "steps": [
        paper("paper-weak", "Paper: the weak bend",
              "Hand-check 2: far rays bend by about 4 ÷ b radians. Work it out for b = 100, in radians.",
              "4 ÷ 100 = 0.04 rad (2.3°). The full equation gives a little more: about 0.041.",
              0.04, 0.0005, "Weak bend for b = 100"),
        step("test-bend", "Test the three rays first",
             "Assert: b = 100 bends by 0.041 (within 0.0005); b = 5.0 falls in; b = 5.3 escapes with a bend above 3. Run pytest; it fails until the bend is on.",
             "Failures for the new tests.", commands=["pytest"], red=True, minutes=6),
        step("bend", "Switch the bend on",
             "Add the 3u² term. Bend = φ_end − π. Run pytest.",
             "All pass. My run: 0.0412 for b = 100, 3.56 for b = 5.3.", commands=["pytest"], pytest=5,
             rungs=["When the ray escapes, how much did it turn beyond a straight line?",
                    "A straight line sweeps φ = π. Anything beyond is the bend.",
                    "Find the exact crossing by interpolating the last step where u changed sign, then subtract π."],
             minutes=10),
    ]
}

S["3"] = {
    "steps": [
        step("fan", "Trace 30 rays",
             "b from 4 to 8 (np.linspace), bend on. Keep each path.",
             "30 paths in a list.", minutes=6),
        step("plot", "Draw the fan",
             "Plot every path in x, y, with circles at r = 2 (filled black) and r = 3 (dashed), equal axis scale.",
             "Rays near b = 5.2 wrap around; rays below 5.19 end at the black circle. That is the Done-when.",
             rungs=["Why does the picture look squashed?",
                    "Matplotlib stretches axes unless you ask for equal scale.",
                    "ax.set_aspect('equal'); plt.Circle((0, 0), 2, color='k')."],
             minutes=10),
        step("save", "Save the README picture",
             "Save it to docs/fan.png.", "A PNG you can open.", minutes=2),
    ]
}

S["4"] = {
    "steps": [
        paper("paper-shadow", "Paper: the shadow edge",
              "b = 3 × √3. Work it out to three decimals.",
              "5.196.", 5.196, 0.0005, "Shadow edge b"),
        step("test-shadow", "Test the search first",
             "Assert find_shadow(5.0, 5.4) is within 0.01 of 5.196. Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=4),
        step("bisect", "Write find_shadow() by halving",
             "Keep lo (falls in) and hi (escapes). Trace the middle; replace lo or hi. Stop when hi − lo < 0.001.",
             "The test passes. My run: 5.19615.", commands=["pytest"], pytest=6,
             rungs=["After one trace of the middle, which half do you keep?",
                    "If the middle falls in, the edge is above it: lo = middle. Otherwise hi = middle.",
                    "while hi - lo > 1e-3: mid = (lo + hi) / 2; ..."],
             minutes=8),
    ]
}

S["5"] = {
    "steps": [
        paper("paper-camera", "Paper: a camera ray in flat space",
              "Hand-check 3: camera at r = 50, pixel at α = 30° from the black hole. In flat space, at what φ (degrees) does the ray escape?",
              "180° − 30° = 150°. Also b = 50 × sin 30° = 25, and du/dφ starts at cot 30° ÷ 50 = 0.0346.",
              150, 0.5, "Escape angle (degrees)"),
        step("test-camera", "Test the camera ray first",
             "Assert camera_ray(r_cam=50, alpha=30°, bend_on=False) escapes at 150° (within 0.1°). Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("camera", "Write camera_ray()",
             "Start at u = 1/50 with du/dφ from the spec's formula, sign chosen so the ray first moves inward (du/dφ > 0 for α < 90°). Trace until it escapes or falls in.",
             "The test passes.", commands=["pytest"], pytest=7,
             rungs=["Which start values does a camera ray need?",
                    "u = 1/r_cam and du/dφ from (du/dφ)² = 1/b² − u²(1 − 2u).",
                    "Flat space check: with the bend off, du/dφ = cot α ÷ r_cam."],
             minutes=12),
        step("direction", "Turn the escape angle into a 3D direction",
             "With d1 pointing from the black hole to the camera and d2 sideways in the ray's plane, the direction far away is cos φ·d1 + sin φ·d2 (at the escape φ).",
             "For the flat-space test the direction makes 30° with the camera's view axis.", minutes=8),
    ]
}

HALF = math.degrees(math.asin(3 * math.sqrt(3) * math.sqrt(1 - 2 / 50) / 50))
S["6"] = {
    "steps": [
        paper("paper-disc", "Paper: how big the black disc looks",
              "Camera at r = 50. The edge of the shadow is the camera angle α where b reaches 5.196: sin α = 5.196 × √(1 − 2/50) ÷ 50. Work out α in degrees.",
              f"sin α = 0.1018, α = {HALF:.2f}°, about 5.8°.", round(HALF, 1), 0.05, "Half-angle (degrees)"),
        step("pixels", "Pixels to angles",
             "100 × 100 pixels, field of view about 60°. For each pixel make a direction, and its angle α from the direction of the black hole.",
             "An array of α values, smallest at the centre.", minutes=8),
        step("checker", "Paint a checkerboard sky",
             "Turn each escape direction into longitude and latitude; colour = (floor(lon / 10°) + floor(lat / 10°)) mod 2. Fell-in pixels are black.",
             "Bend off: a straight checkerboard. Bend on: warped squares and a black disc about 5.8° across the half. That is the Done-when.",
             minutes=12),
    ]
}

S["7"] = {
    "steps": [
        step("time-before", "Time the slow way",
             "Time a 200 × 150 image with one trace per pixel (time.perf_counter).",
             "A number of seconds. Write it down for the README.", minutes=4),
        step("table", "Build the lookup table",
             "Trace 2,000 rays with α from 0 to 180° once. Store escape φ (or NaN for fell in).",
             "Two arrays of 2,000 numbers.", minutes=8),
        step("lookup", "Look up every pixel",
             "np.interp(alpha_pixels, alpha_table, phi_table) for all pixels at once; NaN becomes black.",
             "800 × 600 in seconds. Compare with Stage 6 side by side: same picture. That is the Done-when.",
             why="Because the black hole is a sphere, the answer depends only on α.", minutes=10),
    ]
}

S["8"] = {
    "steps": [
        paper("paper-disk", "Paper: where the ray hits the disk",
              "Hand-check 4: camera straight above the disk at r = 50, pixel at α = 10°. Flat space. Where does the ray hit the disk plane?",
              f"50 × tan 10° = {50 * math.tan(math.radians(10)):.2f} from the centre.",
              round(50 * math.tan(math.radians(10)), 2), 0.005, "Distance from the centre"),
        step("test-disk", "Test the crossing first",
             "Assert disk_hit(r_cam=50, alpha=10°, camera above, bend off) returns r ≈ 8.82 (within 0.01). Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("crossing", "Detect the crossing",
             "At each step compute the 3D position r(cos φ·d1 + sin φ·d2). When its height above the disk plane changes sign between two steps, interpolate the crossing and return its r.",
             "The test passes.", commands=["pytest"], pytest=8, minutes=12),
        step("ring", "Draw the ring",
             "Colour pixels whose ray crosses the disk between r = 3 and r = 10.",
             "Bend off, camera above: a perfect ring. That is the Done-when.", minutes=6),
    ]
}

S["9"] = {
    "steps": [
        step("colour", "Colour by radius",
             "Map crossing radius 3 → white-yellow, 10 → deep red (a matplotlib colormap such as 'inferno' reversed, or your own).",
             "A glowing ring.", minutes=6),
        step("tilt", "Look almost edge-on",
             "Put the camera about 5–10° above the disk plane. Bend on.",
             "The disk's far side appears bent over the top and under the shadow. That is the Done-when.", minutes=8),
    ]
}

S["10"] = {
    "steps": [
        step("stars", "A star sky",
             "Random bright dots in longitude/latitude (or a free star-map image) looked up from each escape direction.",
             "Stars near the shadow stretch into arcs. That is the Done-when.", minutes=10),
    ]
}

S["11"] = {
    "steps": [
        step("frames", "Save the frames",
             "Move the camera around the black hole in 90 steps; save frames/0000.png onward.",
             "90 pictures.", minutes=10),
        step("video", "Join them with ffmpeg",
             "9 frames per second for a 10-second loop.",
             "A 10-second video. That is the Done-when.",
             commands=["ffmpeg -framerate 9 -i frames/%04d.png -c:v libx264 -pix_fmt yuv420p loop.mp4"], minutes=4),
    ]
}

S["12"] = {
    "steps": [
        step("readme", "Write the README",
             "Hero image, the fan picture, the three checks (150°, 0.041, 5.196) with your numbers, the render times before and after the table, and what is simplified (non-spinning black hole, no redshift, thin disk).",
             "Every finish-checklist line is covered.", minutes=12),
        step("fresh", "The friend test",
             "Clone into a new folder and follow only the README.",
             "It runs without help. That is the Done-when.", minutes=10),
    ]
}

write("p2-black-hole", S)
