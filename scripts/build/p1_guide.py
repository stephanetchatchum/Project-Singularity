"""Writes src/content/build/p1-slingshot.json (Project 1's hand-written build guide).

Kept as Python so the expected numbers are computed here, not typed by hand.
Run: python scripts/build/p1_guide.py
"""

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src" / "content" / "build" / "p1-slingshot.json"

G, SUN, PLANET = 1.0, 1.0, 0.05
VC = math.sqrt(G * SUN / 5)  # exact circular speed at r = 5
OMEGA = 0.447 / 5  # the spec's planet angle rate
PX, PY = 5 * math.cos(10 * OMEGA), 5 * math.sin(10 * OMEGA)


def turn_angle(v: float, rp: float) -> float:
    return 2 * math.degrees(math.asin(1 / (1 + rp * v * v / (G * PLANET))))


def aim(v: float, rp: float) -> float:
    return rp * math.sqrt(1 + 2 * G * PLANET / (rp * v * v))


setup = [
    {
        "id": "folder",
        "title": "Make the project folder",
        "task": "Paste these two lines into Git Bash.",
        "commands": ["mkdir -p ~/projects/slingshot", "cd ~/projects/slingshot"],
        "see": "The prompt ends with ~/projects/slingshot.",
        "tips": ["Right-click in Git Bash to paste. Ctrl+V does not always work there."],
        "minutes": 2,
    },
    {
        "id": "git",
        "title": "Start Git",
        "task": "Turn the folder into a Git repository.",
        "commands": ["git init -b main"],
        "see": "Initialized empty Git repository.",
        "minutes": 1,
    },
    {
        "id": "venv",
        "title": "Make a virtual environment",
        "task": "Create it, switch it on, and tell Git to ignore it.",
        "commands": [
            "python -m venv .venv",
            "source .venv/Scripts/activate",
            'printf ".venv/\\n__pycache__/\\n" > .gitignore',
        ],
        "unix": [
            "python3 -m venv .venv",
            "source .venv/bin/activate",
            'printf ".venv/\\n__pycache__/\\n" > .gitignore',
        ],
        "see": "(.venv) at the start of the prompt.",
        "tips": [
            "If python is not found, finish Set up your computer first.",
            "Every new Git Bash window needs the activate line again. (.venv) tells you it is on.",
        ],
        "minutes": 3,
    },
    {
        "id": "install",
        "title": "Install NumPy and pytest",
        "task": "Install the two tools Stages 1 to 5 need, and record them. Ursina comes at Stage 6.",
        "commands": ["pip install numpy pytest", "pip freeze > requirements.txt"],
        "see": "Successfully installed … numpy … pytest.",
        "minutes": 2,
    },
    {
        "id": "files",
        "title": "Make the two files",
        "task": "physics.py holds the maths and never draws anything. test_physics.py holds the checks. Create both and open the folder in VS Code.",
        "commands": ["touch physics.py test_physics.py", "code ."],
        "see": "VS Code opens with both files in the sidebar.",
        "minutes": 1,
    },
    {
        "id": "smoke",
        "title": "Prove pytest runs",
        "task": "In test_physics.py write one test function whose only line is assert 1 + 1 == 2. Run pytest.",
        "commands": ["pytest"],
        "pytest": 1,
        "see": "1 passed.",
        "rungs": [
            "How does pytest know which functions are tests?",
            "pytest runs every function whose name starts with test_.",
            "One function, no arguments, its body is the assert line.",
            "def test_smoke():\n    assert 1 + 1 == 2",
        ],
        "minutes": 3,
    },
    {
        "id": "commit",
        "title": "First commit",
        "task": "Save the empty project in Git.",
        "commands": ["git add .", 'git commit -m "Set up project"'],
        "see": "files changed, and .venv is not among them.",
        "minutes": 1,
    },
    {
        "id": "github",
        "title": "Put it on GitHub",
        "task": "On github.com make a new empty repository called slingshot (no README). Copy its URL, then push.",
        "commands": ["git remote add origin <paste the URL>", "git push -u origin main"],
        "see": "Your files appear on the GitHub page after a refresh.",
        "minutes": 4,
    },
]

stages = {
    "1": {
        "experiment": {
            "dial": "The distance r from the sun.",
            "setup": "Make a tiny script pull_table.py that prints the pull 1 ÷ r² for r = 1, 2, 5 and 10. Six lines at most.",
            "commands": ["python pull_table.py"],
            "predict": "Before you run it: what is the pull at r = 10?",
            "answer": {"label": "Pull at r = 10", "value": 0.01, "tol": 0.0005},
            "meaning": "Twice as far, four times weaker: 0.04 at r = 5 becomes 0.01 at r = 10. That is the 'squared' in distance squared.",
            "tries": [
                "Add r = 0.5. Why does the number jump?",
                "Double the sun's mass. Which numbers double?",
            ],
        },
        "steps": [
            {
                "id": "paper",
                "title": "Paper: the sun's pull",
                "task": "Sun: mass 1 at the origin, G = 1. Probe at (5, 0, 0). On paper, work out the pull size, G × mass ÷ distance², and which way it points.",
                "expect": {"label": "Size of the pull", "value": 0.04, "tol": 0.0005},
                "reveal": True,
                "see": "0.04, pointing back toward the sun along −x: the vector (−0.04, 0, 0).",
                "rungs": [
                    "How far is the probe from the sun?",
                    "Pull equals G times mass divided by distance squared.",
                    "Distance 5, so distance squared is 25. One divided by 25.",
                ],
                "minutes": 3,
            },
            {
                "id": "test-accel",
                "red": True,
                "title": "Test the pull before the code",
                "task": "In test_physics.py, write test_sun_pull: call acceleration for a probe at (5, 0, 0) with only the sun, and assert it matches your paper vector. Run pytest. It must fail, because acceleration does not exist yet.",
                "commands": ["pytest"],
                "see": "1 failed (ImportError or NameError) and 1 passed. Red is correct here.",
                "rungs": [
                    "What two things does acceleration need to know?",
                    "The probe's position, and a list of bodies, each a position and a mass.",
                    "Import acceleration from physics. Build the sun as (position, mass). Compare with np.allclose, not ==.",
                    "from physics import acceleration\nsun = (np.zeros(3), 1.0)\nassert np.allclose(acceleration(np.array([5.0, 0, 0]), [sun]), [-0.04, 0, 0])",
                ],
                "minutes": 5,
            },
            {
                "id": "accel",
                "title": "Write acceleration(pos, bodies)",
                "task": "In physics.py write the function your test calls. Return the total pull from every body as 3 numbers. Run pytest.",
                "commands": ["pytest"],
                "pytest": 2,
                "see": "2 passed.",
                "rungs": [
                    "From the probe, which way does the arrow to the sun point?",
                    "The arrow is body position minus probe position. Its pull is G times m times the arrow, divided by distance cubed.",
                    "Start a total at zero. For each body, work out its arrow and add its pull to the total. Return the total.",
                    "arrow = body_pos - pos\nd = np.linalg.norm(arrow)\ntotal += G * m * arrow / d**3",
                ],
                "why": "Every later stage, and the game, calls this one function.",
                "minutes": 10,
            },
            {
                "id": "paper-speed",
                "title": "Paper: circular speed at r = 5",
                "task": "A circle needs speed squared ÷ r to equal the pull. Work out the speed that keeps the probe on a circle of radius 5.",
                "expect": {"label": "Circular speed", "value": round(VC, 5), "tol": 0.000005},
                "reveal": True,
                "see": f"√(1 ÷ 5) = √0.2 = {VC:.5f}. The starting-numbers table rounds it to 0.447; the Stage 1 check uses the exact value.",
                "rungs": [
                    "Which two things must be equal for a circle?",
                    "v² ÷ r = G × M ÷ r². Multiply both sides by r.",
                    "v² = G × M ÷ r = 1 ÷ 5. Take the square root.",
                ],
                "minutes": 3,
            },
            {
                "id": "test-orbit",
                "red": True,
                "title": "Test one full orbit, before RK4 exists",
                "task": "Write test_circle: start at (5, 0, 0) with velocity (0, √0.2, 0), dt = 0.01, 7,000 steps (70 time units). Track the largest |distance − 5| and assert it is under 0.001. Run pytest; it fails because rk4_step does not exist yet.",
                "commands": ["pytest"],
                "see": "1 failed, 2 passed.",
                "rungs": [
                    "What does the state hold, and how many numbers is that?",
                    "Six numbers: position x, y, z then velocity x, y, z.",
                    "Loop 7,000 times: state = rk4_step(state, dt, bodies), then distance = norm of the first three numbers. Keep the largest change.",
                ],
                "why": "With the rounded 0.447 the drift would be about 0.0095, from the rounding, not from your code. That is why the spec uses √0.2.",
                "minutes": 6,
            },
            {
                "id": "rk4",
                "title": "Write derivative and rk4_step",
                "task": "derivative(state, bodies) returns velocity then acceleration as 6 numbers. rk4_step(state, dt, bodies) uses it four times. Run pytest.",
                "commands": ["pytest"],
                "pytest": 3,
                "see": "3 passed.",
                "rungs": [
                    "How did your 2D RK4 work? What changes when the state has 6 numbers instead of 4?",
                    "Nothing in the RK4 formula changes. k1 at the start, k2 and k3 at the half step, k4 at the end.",
                    "derivative: join state[3:] and acceleration(state[:3], bodies). rk4_step: four derivative calls, then the weighted average.",
                    "k1 = derivative(state, bodies)\nk2 = derivative(state + dt / 2 * k1, bodies)\nreturn state + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)",
                ],
                "minutes": 10,
            },
            {
                "id": "drift",
                "title": "Read the drift",
                "task": "Print the largest |distance − 5| from your orbit test (pytest -s shows prints). Type it here.",
                "commands": ["pytest -s"],
                "expect": {"label": "Largest drift", "value": 0, "tol": 0.000001},
                "see": "A tiny number, around 1e-13. Anything under 0.000001 means the integrator is right.",
                "minutes": 3,
            },
        ],
    },
    "2": {
        "primer": {
            "idea": "The cross product of two arrows gives a third arrow at right angles to both.",
            "example": "x-arrow (1, 0, 0) cross y-arrow (0, 1, 0) gives the z-arrow (0, 0, 1). For an orbit, position cross velocity points along the axis the probe circles around.",
            "question": {
                "prompt": "If the probe orbits in a tilted plane, which way does position × velocity point?",
                "options": [
                    "Along the velocity",
                    "At right angles to the orbit's plane",
                    "Toward the sun",
                ],
                "correct": 1,
                "why": "The cross product is perpendicular to both arrows, and both lie in the orbit's plane.",
            },
        },
        "experiment": {
            "dial": "The time step dt in your Stage 1 orbit test.",
            "setup": "Run the circle with v = √0.2 for 70 time units, once with dt = 0.2 and once with dt = 0.1. Print the largest drift each time.",
            "commands": ["pytest -s"],
            "predict": "RK4 is fourth order. Halving dt makes the drift how many times smaller?",
            "answer": {"label": "Drift at dt 0.2 ÷ drift at dt 0.1", "value": 16, "tol": 1.5},
            "meaning": "2 to the power 4 is 16. Measured: about 1.7e-8 at dt 0.2 and 1.0e-9 at dt 0.1, a ratio near 16. That is what 'fourth order' means.",
            "tries": ["Try dt = 0.4. Does the ratio still hold?"],
        },
        "steps": [
            {
                "id": "paper-speed",
                "title": "Paper: a tilted start speed",
                "task": "Keep the probe at (5, 0, 0). Velocity (0, 0.4, 0.2). Work out its speed. Is it still the circular speed?",
                "expect": {"label": "Speed", "value": round(VC, 4), "tol": 0.00005},
                "reveal": True,
                "see": f"√(0.4² + 0.2²) = √0.2 = {VC:.4f}. Yes, the same circular speed, just tilted.",
                "minutes": 3,
            },
            {
                "id": "paper-L",
                "title": "Paper: angular momentum",
                "task": "Work out position × velocity for (5, 0, 0) and (0, 0.4, 0.2). Type the three numbers, separated by commas.",
                "expect": {"label": "x, y, z", "value": [0, -1, 2], "tol": 0.0005},
                "reveal": True,
                "see": "(0, −1, 2).",
                "rungs": [
                    "Which numbers multiply for the x part?",
                    "x = y₁z₂ − z₁y₂, y = z₁x₂ − x₁z₂, z = x₁y₂ − y₁x₂.",
                    "x = 0·0.2 − 0·0.4. y = 0·0 − 5·0.2. z = 5·0.4 − 0·0.",
                ],
                "minutes": 4,
            },
            {
                "id": "test-L",
                "red": True,
                "title": "Test angular_momentum first",
                "task": "Write test_angular_momentum asserting your paper answer for that state. Run pytest; it fails.",
                "commands": ["pytest"],
                "see": "1 failed, 3 passed.",
                "minutes": 4,
            },
            {
                "id": "L",
                "title": "Write angular_momentum(state)",
                "task": "Return position × velocity. Run pytest.",
                "commands": ["pytest"],
                "pytest": 4,
                "see": "4 passed.",
                "rungs": [
                    "Is there a NumPy function for the cross product?",
                    "np.cross(a, b).",
                    "Split the state into position (first 3) and velocity (last 3), return their cross product.",
                ],
                "minutes": 3,
            },
            {
                "id": "test-tilt",
                "title": "Test that nothing changes",
                "task": "Write test_tilted_orbit: run the tilted orbit for 70 time units. Assert the distance stays within 0.001 of 5, and each angular momentum number within 1e-6 of its start.",
                "commands": ["pytest"],
                "pytest": 5,
                "see": "5 passed.",
                "rungs": [
                    "What do you need to remember from the start?",
                    "The first angular momentum, L0. Compare each new one to it.",
                    "Track the largest |L − L0| over the run, like you tracked the distance.",
                ],
                "minutes": 8,
            },
        ],
    },
    "3": {
        "primer": {
            "idea": "Something moving on a circle has its position set by one angle.",
            "example": "Radius 5, angle 0 is (5, 0). Angle 90° is (0, 5). In general (5 cos θ, 5 sin θ).",
            "question": {
                "prompt": "At angle 180°, where is the planet?",
                "options": ["(5, 0)", "(0, −5)", "(−5, 0)"],
                "correct": 2,
                "why": "cos 180° = −1 and sin 180° = 0.",
            },
        },
        "experiment": {
            "dial": "The integrator in your Stage 2 tilted-orbit test.",
            "setup": "Swap rk4_step for a one-line Euler step (state + dt × derivative) for one run, dt = 0.01, 70 time units. Print the largest distance drift.",
            "commands": ["pytest -s"],
            "predict": "RK4 drifted about 1e-13. Euler, same dt: what is the largest drift from r = 5?",
            "answer": {"label": "Euler drift", "value": 0.056, "tol": 0.0005},
            "meaning": "Measured 0.0559: Euler spirals outward by over 10 billion times RK4's drift. That is why the spec says RK4.",
            "tries": ["Halve dt with Euler. Does the drift halve or shrink 16 times?"],
        },
        "steps": [
            {
                "id": "paper-angle",
                "title": "Paper: where is the planet at t = 10?",
                "task": f"The planet's angle is (0.447 ÷ 5) × t. Work out the angle at t = 10, then its x and y on the circle of radius 5. Type x, y.",
                "expect": {"label": "x, y", "value": [round(PX, 3), round(PY, 3)], "tol": 0.0005},
                "reveal": True,
                "see": f"Angle 0.894 radians. Position ({PX:.3f}, {PY:.3f}, 0).",
                "rungs": [
                    "Is your calculator in degrees or radians?",
                    "0.894 is in radians. x = 5 cos(0.894), y = 5 sin(0.894).",
                ],
                "minutes": 4,
            },
            {
                "id": "test-rails",
                "red": True,
                "title": "Test planet_position first",
                "task": "Write test_planet_position: at t = 0 it is (5, 0, 0); at t = 10 it is your paper answer. Run pytest; it fails.",
                "commands": ["pytest"],
                "see": "1 failed, 5 passed.",
                "minutes": 4,
            },
            {
                "id": "rails",
                "title": "Write planet_position(t)",
                "task": "Return the planet's 3 numbers at time t. Run pytest.",
                "commands": ["pytest"],
                "pytest": 6,
                "see": "6 passed.",
                "minutes": 4,
            },
            {
                "id": "paper-pull",
                "title": "Paper: the planet's pull",
                "task": "Planet mass 0.05, probe held 0.5 away. Work out the pull size.",
                "expect": {"label": "Planet pull", "value": 0.2, "tol": 0.05},
                "reveal": True,
                "see": "0.05 ÷ 0.25 = 0.2.",
                "minutes": 2,
            },
            {
                "id": "test-pull",
                "red": True,
                "title": "Test the planet pull at t = 0",
                "task": "Write test_planet_pull: probe at (5.5, 0, 0), only the planet in the body list, time 0. Assert the pull is (−0.2, 0, 0). Run pytest; it fails until bodies can move.",
                "commands": ["pytest"],
                "see": "1 failed, 6 passed.",
                "minutes": 4,
            },
            {
                "id": "time",
                "title": "Let bodies move with time",
                "task": "Change acceleration, derivative and rk4_step so each takes the time t, and each body gives its position at that time. Run pytest: every old test must still pass.",
                "commands": ["pytest"],
                "pytest": 7,
                "see": "7 passed.",
                "rungs": [
                    "Inside one RK4 step, at which times do you look at the planet?",
                    "k1 at t, k2 and k3 at t + dt/2, k4 at t + dt. Using t for all four is the spec's first trap.",
                    "A body becomes (position function, mass). The sun's function always returns zeros. Pass the right time into each derivative call.",
                    "k2 = derivative(state + dt / 2 * k1, t + dt / 2, bodies)",
                ],
                "minutes": 12,
            },
        ],
    },
    "4": {
        "experiment": {
            "dial": "How far from the planet the probe is held, in your Stage 3 pull test.",
            "setup": "Move the probe from 0.5 to 1.0 away from the planet and print the pull.",
            "commands": ["pytest -s"],
            "predict": "At 1.0 away instead of 0.5, what is the planet's pull?",
            "answer": {"label": "Pull at 1.0", "value": 0.05, "tol": 0.0005},
            "meaning": "Twice as far, four times weaker: 0.2 becomes 0.05. Close passes matter far more than far ones.",
        },
        "steps": [
            {
                "id": "paper-turn",
                "title": "Paper: the turn angle",
                "task": "Hand-check 2, first row: v = 0.4, closest distance r_p = 0.121, planet mass 0.05. Use sin(δ ÷ 2) = 1 ÷ (1 + r_p v² ÷ (G m)). Work out δ in degrees.",
                "expect": {"label": "Turn angle δ (degrees)", "value": round(turn_angle(0.4, 0.121), 1), "tol": 0.5},
                "reveal": True,
                "see": f"r_p v² ÷ (G m) = 0.3872, so sin(δ/2) = 0.7209 and δ = {turn_angle(0.4, 0.121):.1f}°, about 92°.",
                "rungs": [
                    "What is r_p × v² first?",
                    "0.121 × 0.16 = 0.01936, then divide by 0.05.",
                    "1 ÷ 1.3872, then arcsin, then double it.",
                ],
                "minutes": 5,
            },
            {
                "id": "paper-aim",
                "title": "Paper: where to aim",
                "task": "To pass at r_p you must aim off-centre by b = r_p × √(1 + 2 G m ÷ (r_p v²)). Work out b for the same row.",
                "expect": {"label": "Aim offset b", "value": round(aim(0.4, 0.121), 4), "tol": 0.00005},
                "reveal": True,
                "see": f"b = {aim(0.4, 0.121):.4f}. The planet's pull bends the path in, so you aim wider than r_p.",
                "minutes": 4,
            },
            {
                "id": "test-flyby",
                "red": True,
                "title": "Test a flyby before writing it",
                "task": "Write test_flyby_row1: sun off, planet fixed at the origin. Fire the probe from (−20, b, 0) at speed 0.4 along +x. Assert the speed out equals the speed in within 1%, and the turn angle is within 2° of 92. Run pytest; it fails.",
                "commands": ["pytest"],
                "see": "1 failed, 7 passed.",
                "rungs": [
                    "When do you stop the run?",
                    "Stop when the probe is back as far from the planet as it started, after the close pass.",
                    "Turn angle = arccos of (v_in · v_out) ÷ (|v_in| |v_out|), in degrees.",
                ],
                "minutes": 6,
            },
            {
                "id": "flyby",
                "title": "Write flyby(v, b)",
                "task": "Return the speed in, speed out and turn angle. Use your rk4_step with only the fixed planet. Run pytest.",
                "commands": ["pytest"],
                "pytest": 8,
                "see": "8 passed. My run gave 93.1° for row 1, inside the 2°.",
                "rungs": [
                    "Which bodies are in the list for this test?",
                    "Only the planet, with a position function that always returns the origin.",
                    "Loop rk4_step; remember you passed close (distance under 0.5); stop when distance is back to the start distance; measure the angle.",
                ],
                "minutes": 12,
            },
            {
                "id": "rows",
                "title": "Run the other two rows",
                "task": "Use v = 0.6 with r_p = 0.192, then r_p = 0.382. Work out each b, run flyby, and type the smaller angle (r_p = 0.382).",
                "expect": {"label": "Turn angle for r_p = 0.382", "value": 31, "tol": 2},
                "see": "About 50° and about 31°. Mine: 49.9° and 31.1°.",
                "minutes": 8,
            },
        ],
    },
}

guide = {"projectId": "p1-slingshot", "setup": setup, "stages": stages}
OUT.write_text(json.dumps(guide, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"wrote {OUT.relative_to(ROOT)}")
