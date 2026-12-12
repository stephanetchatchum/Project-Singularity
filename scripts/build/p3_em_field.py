"""Project 3 (3D EM Field Visualizer): hand-written build guide.

Phases 4 to 10 keep the PDF's own Goal / You'll see / Just enough / Your task
steps. This adds the missing phases 1 to 3, paper checks before phase 4,
and experiments. Run: python scripts/build/p3_em_field.py
"""

from common import experiment, paper, primer, step, write


def strength(q, r):
    return q / r**2  # the guide sets k = 1


S = {}

S["1"] = {
    "steps": [
        step("install-node", "Install Node.js",
             "Install the LTS version from nodejs.org with the default options. Reopen Git Bash and check both versions.",
             "Two version numbers, for example v22.11.0 and 10.9.0.",
             commands=["node --version", "npm --version"], minutes=6),
        step("folders", "Make the folders",
             "Inside the project folder make frontend/ and backend/, with an empty index.html, main.js and style.css in frontend/.",
             "Three empty files in frontend/.",
             commands=["mkdir -p frontend backend", "touch frontend/index.html frontend/main.js frontend/style.css",
                       "printf \"node_modules/\\n.env\\n\" > .gitignore"], minutes=3),
        step("blank", "A blank page that loads",
             "In index.html write the minimal HTML page with a <h1> and <script type=\"module\" src=\"main.js\">. Serve the folder and open it.",
             "The heading in the browser at http://localhost:8000.",
             commands=["cd frontend", "python -m http.server 8000"],
             rungs=["Why not double-click index.html?",
                    "Browsers block module scripts from file://. A local server serves them over http.",
                    "Any static server works: python -m http.server 8000 inside frontend/."],
             minutes=6),
        step("github", "First commit and GitHub",
             "Commit, create an empty GitHub repo called em-field, push.",
             "The files on GitHub.",
             commands=["git add .", "git commit -m \"chore: repo setup\"", "git remote add origin <URL>", "git push -u origin main"],
             minutes=4),
    ]
}

S["2"] = {
    "primer": primer(
        "JavaScript in a page finds an element and changes it.",
        "document.querySelector('h1') is like finding an object by name in Unity; .textContent = 'Hi' changes its text.",
        "Which line changes the heading's text?",
        ["h1.text = 'Hi'", "document.querySelector('h1').textContent = 'Hi'", "print('Hi')"], 1,
        "querySelector finds it; textContent sets its text."),
    "steps": [
        step("console", "Say hello in the console",
             "In main.js write console.log('main.js loaded'). Reload, then open the console (F12 → Console).",
             "main.js loaded in the console.", minutes=3),
        step("heading", "Change the heading from JavaScript",
             "Find the <h1> and change its text to 'EM Field Visualizer'.",
             "The new heading after a reload. That is the Done-when.", minutes=4),
        step("branch-pr", "Commit on a branch",
             "Use the guide's loop: a branch, a commit, a PR, merge.",
             "A merged PR on GitHub.",
             commands=["git switch -c feat/first-js", "git add .", "git commit -m \"feat: heading changed by main.js\"",
                       "git push -u origin feat/first-js"], minutes=4),
    ]
}

S["3"] = {
    "steps": [
        step("import", "Load Three.js",
             "Add an import map to index.html for three (https://unpkg.com/three@0.170.0/build/three.module.js), then import * as THREE in main.js and log THREE.REVISION.",
             "170 in the console.", minutes=6),
        step("scene", "Scene, camera, renderer",
             "Make a scene, a PerspectiveCamera(75, w/h, 0.1, 100) at z = 5, and a WebGLRenderer added to the page.",
             "A black canvas filling the window.",
             rungs=["What three things does every Three.js picture need?",
                    "A scene (the objects), a camera (the eye), a renderer (draws the scene from the camera).",
                    "Like Unity: Scene + Main Camera; renderer.render(scene, camera) is one frame."],
             minutes=8),
        step("cube", "A spinning cube",
             "A BoxGeometry with MeshNormalMaterial. In renderer.setAnimationLoop, rotate it a little each frame and render.",
             "A coloured cube turning.", minutes=6),
        step("charge", "A red point charge",
             "Replace the cube with a small red sphere at the origin: the charge. Store it with its charge: { mesh, q: 1 }.",
             "A red ball in the middle. That is the Done-when.", minutes=5),
    ]
}

S["4"] = {
    "steps": [],
    "before": [
        paper("paper-strength", "Paper: strength falls with distance",
              "With k = 1 and q = 1, strength = q ÷ distance². Work out the strength at distance 2.",
              f"1 ÷ 4 = {strength(1, 2)}. At distance 1 it is {strength(1, 1)}, at 3 it is {strength(1, 3):.3f}: "
              "twice as far, four times weaker.",
              strength(1, 2), 0.005, "Strength at distance 2"),
        paper("paper-dipole", "Paper: two charges add as arrows",
              "+1 at (−1, 0, 0) and −1 at (1, 0, 0). Work out the field at the origin as three numbers.",
              "From the + charge: away from it, +x, strength 1. From the − charge: toward it, +x, strength 1. "
              "Total (2, 0, 0).",
              [2, 0, 0], 0.005, "Field at the origin (x, y, z)",
              rungs=["Which way does the arrow point near a + charge? Near a − charge?",
                     "Away from +, toward −. Both point +x at the origin here.",
                     "Add the two arrows: (1, 0, 0) + (1, 0, 0)."]),
    ],
    "experiment": experiment(
        "The distance of the arrow from the charge.",
        "After step 4.2, set arrowPosition to 1, 2 and 4 and read the arrow length (log it).",
        "At distance 4, how long is the arrow (q = 1)?",
        "Arrow length at distance 4", strength(1, 4), 0.0005,
        "1 ÷ 16 = 0.0625. It shrinks fast, which is why step 4.4 caps arrow lengths: near the charge they explode.",
        tries=["Set q = 2. Which lengths double?"]),
}

S["5"] = {
    "steps": [],
    "experiment": experiment(
        "The charge slider (after step 5.2).",
        "Put an arrow at distance 2 and move the slider from 1 to −1.",
        "At q = −1 and distance 2, what is the arrow's length, and which way does it point?",
        "Arrow length", 0.25, 0.005,
        "Still 0.25 long, but now pointing toward the charge: the sign flips the direction, not the size.",
    ),
}

S["8"] = {
    "steps": [],
    "before": [
        step("paper-json", "Paper: what a saved field looks like",
             "Write on paper the JSON for a configuration of two charges: a name and a list of {x, y, z, q}.",
             "{ \"name\": \"dipole\", \"charges\": [ {\"x\": -1, \"y\": 0, \"z\": 0, \"q\": 1}, {\"x\": 1, \"y\": 0, \"z\": 0, \"q\": -1} ] }",
             reveal=False, minutes=3),
    ],
}

write("p5-em-field", S)
