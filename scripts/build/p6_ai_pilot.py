"""Project 6 (AI Pilot: Rocket Landing): hand-written build guide.

Numbers computed here. The burn-height search with mass loss was checked by
simulation (dt = 0.001): 1,000 kg, thrust 3mg, ve = 3,000 m/s → start at 327 m;
starting at 333 m stops the rocket about 9 m above the ground.
Run: python scripts/build/p6_ai_pilot.py
"""

import math

from common import experiment, paper, primer, step, write

G = 9.81
V_FALL = math.sqrt(2 * G * 1000)
T_FALL = math.sqrt(2 * 1000 / G)
H_BURN = 1000 / 3
V_BURN = math.sqrt(2 * G * (1000 - H_BURN))
T_BURN = V_BURN / (2 * G)
M0 = 1000.0
THRUST = 3 * M0 * G
VE = 3000.0
MDOT = THRUST / VE
FUEL_BURN = MDOT * T_BURN

S = {}

S["1"] = {
    "steps": [
        paper("paper-fall", "Paper: free fall",
              "Hand-check 1: from 1,000 m, v = √(2 g h) and t = √(2 h ÷ g).",
              f"v = {V_FALL:.2f} m/s, t = {T_FALL:.2f} s.", round(V_FALL, 2), 0.005, "Speed at the ground (m/s)"),
        step("test-fall", "Test the fall first",
             "tests/test_world.py: a rocket dropped from 1,000 m with the engine off hits the ground at 14.28 s (within 0.01 s) and 140.07 m/s (within 0.1). Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("world", "Write the world",
             "src/lander/world.py: state (x, y, vx, vy, theta, omega, m), dt = 0.02 s (trap: fixed step), your step_RK4, gravity only. Stop when y ≤ 0 and interpolate the touchdown time.",
             "The test passes.", commands=["pytest"], pytest=2,
             rungs=["Why does a plain 'stop when y < 0' give 14.30 instead of 14.28?",
                    "The step overshoots the ground by up to one dt.",
                    "Interpolate: t_hit = t_prev + dt × y_prev ÷ (y_prev − y_now)."], minutes=12),
        step("plot", "Plot height against time",
             "Height and vertical speed against time.", "A falling curve ending at 14.3 s. That is your first picture.", minutes=5),
    ]
}

S["2"] = {
    "steps": [
        step("test-up", "Test the engine first",
             "Assert: with full thrust (3 g) from the ground, the rocket goes up, and the fuel runs out at fuel ÷ mass flow seconds. Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("engine", "Add thrust, mass loss and tilt",
             "Thrust along the nose (theta from vertical), mass flow = thrust ÷ ve, no thrust when the fuel is gone. Gimbal torque changes omega.",
             "The test passes.", commands=["pytest"], pytest=3, minutes=12),
    ]
}

S["3"] = {
    "steps": [
        step("anim", "Animate one flight",
             "FuncAnimation: the rocket as a rectangle rotated by theta, a triangle flame when thrust > 0, a grey pad on the ground, text for speed, height and fuel.",
             "You can watch a flight with live numbers. That is the Done-when.", minutes=15),
    ]
}

S["4"] = {
    "primer": primer(
        "The suicide burn starts where the falling speed equals the speed full thrust can kill before the ground.",
        "Falling from 1,000 m, speed grows as you drop. Braking at 2 g, the distance needed grows with speed squared.",
        "Brake at 2 g while gravity pulls at 1 g. Which is true at the right burn height h?",
        ["v² = 2g × h", "2g × (1000 − h) = 2(2g) × h", "h = 500 m always"], 1,
        "Left: the speed² gained falling from 1,000 to h. Right: the speed² 2 g of braking removes over h. Equal at h = 333 m."),
    "experiment": experiment(
        "The burn height in your Stage 4 pilot.",
        "Drop from 1,000 m and start full thrust at 500 m (the old spec number). Print the lowest height and the speed there.",
        "Burning at 500 m, where does the rocket stop (height in m)?",
        "Stopping height (m)", 250, 15,
        "At 500 m it falls at only 99 m/s, so 2 g of braking stops it about 250 m up. That is why the spec now has hand-check 2b.",
        commands=["pytest -s"]),
    "steps": [
        paper("paper-2b", "Paper: hand-check 2b",
              "Drop from 1,000 m, thrust-to-weight 3 (net braking 2 g). Where must the burn start? Speed there? Burn time?",
              f"h = {H_BURN:.0f} m, speed {V_BURN:.0f} m/s, burn {T_BURN:.1f} s. "
              f"(Hand-check 4: the burn uses about {FUEL_BURN:.0f} kg of fuel for a 1,000 kg rocket with ve = 3,000.)",
              round(H_BURN), 1, "Burn height (m)"),
        step("test-land", "Test the landing first",
             "Assert: drop from 1,000 m, pilot 1 lands with vertical speed below 2 m/s. Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("pilot1", "Write pilot 1",
             "pilot(state) returns full thrust when y ≤ burn height, else 0. Use 333 m first and run.",
             "It stops about 9 m above the ground, then falls: the test still fails.", minutes=8),
        step("search", "Find the real burn height by halving",
             "The rocket gets lighter while it burns, so it brakes harder than the paper assumed. Search between 300 and 340 m: stopped above ground → start lower; hit the ground → start higher.",
             "About 327 m for the 1,000 kg rocket. The test passes. That is the Done-when.",
             commands=["pytest"], pytest=4,
             rungs=["Why does the paper answer stop too early?",
                    "Mass drops by about 57 kg during the burn, so thrust ÷ m grows.",
                    "Same halving as the black-hole shadow: lo hits the ground, hi stops in the air."], minutes=10),
    ]
}

S["5"] = {
    "steps": [
        step("target", "A target speed that shrinks with height",
             "v_target(y) = −√(2 × a × y) with a about 12 m/s² (gentler than full braking), but not slower than −1.5 m/s near the ground.",
             "A function you can plot: fast high up, slow near the pad.", minutes=8),
        step("pd", "PD controller on the speed",
             "thrust = m × (g + Kp × (v_target − vy) − Kd × ay), clipped between 0 and maximum. Start Kp = 2, Kd = 0.1.",
             "One landing under 2 m/s.", minutes=12),
        step("ten", "Ten starts",
             "10 different start heights and speeds. Print the success rate.",
             "A printed success rate (aim for 10/10). That is the Done-when.", minutes=8),
    ]
}

S["6"] = {
    "steps": [
        step("tilt-pd", "A second PD for the tilt",
             "Target tilt from the sideways error: theta_target = clip(−k1 × x − k2 × vx, ±15°). Gimbal = Kp × (theta_target − theta) − Kd × omega. Angles in radians, wrapped to ±π.",
             "From 100 m to the side, the rocket leans toward the pad and straightens up.", minutes=15),
        step("rule", "The soft-landing test",
             "is_soft(state): |vy| < 2, |theta| < 5°, |vx| < 2, |x| < 5 (hand-check 5).",
             "A function and its own small test.", commands=["pytest"], minutes=6),
        step("twenty", "Twenty random starts",
             "Seeded random starts. Count soft landings.",
             "20/20 on the pad. That is the Done-when.", minutes=8),
    ]
}

S["7"] = {
    "steps": [
        step("install", "Install Gymnasium",
             "pip install gymnasium stable-baselines3[extra].",
             "Successfully installed …", commands=["pip install gymnasium \"stable-baselines3[extra]\"", "pip freeze > requirements.txt"], minutes=4),
        step("env", "Wrap the world",
             "LanderEnv(gym.Env): observation_space (scaled: divide by typical values, trap: observation scale), action_space Box(thrust, gimbal), reset(seed) and step(action) returning obs, reward (0 for now), terminated, truncated, info.",
             "A class in env.py.", minutes=15),
        step("env-check", "Run the checker",
             "from gymnasium.utils.env_checker import check_env; check_env(LanderEnv()). Then 100 random episodes.",
             "No warnings or errors. That is the Done-when.", minutes=6),
    ]
}

S["8"] = {
    "steps": [
        step("reward", "Write the reward",
             "Shaping: −(distance + speed) change each step; +100 soft landing; −100 crash; −0.01 × fuel used per step; end after a time limit (trap: hovering forever).",
             "A reward function with each part named.", minutes=12),
        step("compare", "Hand pilot vs random pilot",
             "Average episode reward over 50 seeded episodes for each.",
             "Hand pilot far above random. That is the Done-when.",
             why="If random scores close to your pilot, the agent cannot learn what 'good' means.", minutes=8),
    ]
}

S["9"] = {
    "steps": [
        step("train", "Train PPO",
             "PPO('MlpPolicy', env, seed=0). learn(500_000) to start. Save to models/ (git-ignored).",
             "A training log with ep_rew_mean.", minutes=15),
        step("curve", "Plot the learning curve",
             "Monitor wrapper → average reward against steps. Train 3 seeds; plot the mean (trap: randomness).",
             "A rising curve.", minutes=10),
        step("test-100", "100 test landings",
             "New seeds the agent never saw. Count soft landings.",
             "More than 80%. That is the Done-when.", minutes=8),
    ]
}

S["10"] = {
    "steps": [
        step("checkpoints", "Three checkpoints",
             "Save the model at 0 steps, halfway and the end.", "Three files.", minutes=4),
        step("clip", "Side-by-side clip",
             "Render one episode per checkpoint with the same seed; place them side by side; save as a GIF or MP4.",
             "Crash, wobble, land. That is the Done-when.", minutes=12),
    ]
}

S["11"] = {
    "steps": [
        step("table", "Same 200 starts for both",
             "One list of 200 seeded starts. For each pilot: success rate, average fuel, average landing speed.",
             "A three-row table. That is the Done-when, with one honest sentence on who wins and why.", minutes=12),
    ]
}

S["12"] = {
    "steps": [
        step("harder", "Add one difficulty",
             "Wind (a random sideways force), or a random engine cut, or a pad half the size.",
             "Both pilots tested again; the table gets new rows. That is the Done-when.", minutes=15),
    ]
}

S["13"] = {
    "steps": [
        step("link", "Optional: start from your launch",
             "Take Project 5's final height and speed as the start state. Skip if you prefer.",
             "Optional.", minutes=10),
    ]
}

S["14"] = {
    "steps": [
        step("readme", "Write the README",
             f"Hero GIF, learning curve, comparison table, the three checks ({V_FALL:.0f} m/s fall, {H_BURN:.0f} m burn height for a 1,000 m drop, 80% success) and what is simplified.",
             "Every finish-checklist line is covered.", minutes=12),
        step("fresh", "The friend test", "Clone into a new folder and follow only the README.",
             "It runs. That is the Done-when.", minutes=10),
    ]
}

write("p4-ai-pilot", S)
