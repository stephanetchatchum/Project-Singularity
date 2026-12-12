"""Project 5 (Rocket Launch to Orbit): hand-written build guide.

All numbers computed here, with the spec's constants.
Run: python scripts/build/p5_rocket.py
"""

import math

from common import experiment, paper, primer, step, write

G, M, R = 6.674e-11, 5.972e24, 6.371e6
MU = G * M
G0 = MU / R**2
R200 = R + 200_000
VC = math.sqrt(MU / R200)
T_MIN = 2 * math.pi * math.sqrt(R200**3 / MU) / 60
E200 = 0.5 * VC**2 - MU / R200
VE = 3000.0
DV10 = VE * math.log(10)
# The example rocket for Stages 1 and 4
M0, MP, THRUST = 1000.0, 900.0, 30_000.0
MDOT = THRUST / VE
BURN = MP / MDOT
V_FLAT = DV10 - 9.81 * BURN
RHO10 = 1.225 * math.exp(-10_000 / 8500)

S = {}

S["1"] = {
    "steps": [
        paper("paper-surface", "Paper: surface gravity",
              "Hand-check 1: g = mu ÷ R², with mu = 3.986e14 and R = 6.371e6 m.",
              f"{G0:.2f} m/s².", round(G0, 2), 0.005, "g at the surface (m/s²)"),
        paper("paper-burnout", "Paper: the example rocket",
              f"Rocket: 1,000 kg at lift-off, 900 kg of it fuel, ve = 3,000 m/s, thrust 30,000 N, constant g = 9.81. "
              "Burn time = fuel ÷ (thrust ÷ ve). Burnout speed = ve × ln(m0 ÷ m1) − g × burn time.",
              f"Mass flow {MDOT:.0f} kg/s, burn {BURN:.0f} s. ve ln 10 = {DV10:.1f}, minus 9.81 × {BURN:.0f} = {9.81 * BURN:.1f}, "
              f"gives {V_FLAT:.1f} m/s.",
              round(V_FLAT, 1), 0.05, "Burnout speed (m/s)",
              rungs=["Which three numbers do you need first: mass flow, burn time, or mass ratio?",
                     "Mass flow = thrust ÷ ve = 10 kg/s. Burn time = 900 ÷ 10. Mass ratio = 1000 ÷ 100.",
                     "3000 × ln(10) − 9.81 × 90."], minutes=6),
        step("test-burnout", "Test it before the code",
             "tests/test_vertical.py: simulate the example rocket straight up and assert the burnout speed is within 1% of your paper number. Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("vertical", "Write the vertical flight",
             "src/rocket/physics.py: state (h, v, m). Acceleration = thrust ÷ m − g while fuel remains; dm/dt = −thrust ÷ ve; stop the burn when m reaches the dry mass (trap: mass cannot go negative). Reuse step_RK4.",
             f"The test passes. My number: {V_FLAT:.0f} m/s.", commands=["pytest"], pytest=2,
             rungs=["What happens to the thrust when the fuel runs out?",
                    "It becomes 0 and the mass stays at the dry mass (100 kg).",
                    "def accel(m): return (THRUST / m if m > DRY else 0.0) - G0_CONST"],
             minutes=12),
        step("plot", "Plot height against time",
             "Height and speed against time, two panels.",
             "Height curving upward during the burn, then a smooth arc. That is your Stage 1 picture.", minutes=6),
    ]
}

S["2"] = {
    "experiment": experiment(
        "The time step in your Stage 1 flight (trap: the time step).",
        "Run the flight with dt = 1 s and dt = 0.5 s and print the burnout speed each time.",
        "How much should the burnout speed change when you halve dt, in m/s?",
        "Change in burnout speed (m/s)", 0.0, 1.0,
        "Almost nothing: RK4 is accurate here. If it changes by more than 1 m/s, the burn's end is being missed: stop the step exactly at burnout.",
        commands=["pytest -s"]),
    "steps": [
        paper("paper-orbit", "Paper: speed and period at 200 km",
              "Hand-check 2: r = R + 200,000 m. v = √(mu ÷ r). T = 2π √(r³ ÷ mu). Give T in minutes.",
              f"v = {VC:,.0f} m/s and T = {T_MIN:.2f} minutes.", round(T_MIN, 2), 0.005, "Period (minutes)"),
        paper("paper-energy", "Paper: energy per kilogram",
              "Hand-check 4: E = 0.5 v² − mu ÷ r, for the 200 km circle. Give it in MJ per kg.",
              f"{E200 / 1e6:.2f} MJ/kg. It is negative: the ball is bound to the Earth.",
              round(E200 / 1e6, 2), 0.005, "E (MJ/kg)"),
        step("test-circle", "Test the circle first",
             "Assert: from (0, R + 200 km) at 7,788 m/s sideways, the ball comes back to its start angle after 88.35 min (within 0.1%), and E never changes by more than 1e-6 of its size. Run pytest; it fails.",
             "Failures for the new tests.", commands=["pytest"], red=True, minutes=6),
        step("gravity", "Write 2D gravity",
             "State (x, y, vx, vy). Acceleration = −mu (x, y) ÷ r³ (trap: r from the centre, not the height). Detect one full turn with atan2.",
             "The tests pass, and a plot shows a circle.", commands=["pytest"], pytest=4,
             rungs=["How do you know the ball has gone once around?",
                    "Its angle atan2(y, x) comes back to the start angle after increasing through 2π.",
                    "Unwrap the angle (np.unwrap) and find when it passes start + 2π; interpolate the time."],
             minutes=12),
    ]
}

S["3"] = {
    "steps": [
        step("earth", "Draw the Earth",
             "A filled circle of radius R (plot in km for display only).",
             "A big circle.", minutes=4),
        step("three", "Three launches, one picture",
             "From 200 km up, sideways at 6,000, 7,788 and 9,000 m/s. Stop a run when the altitude drops below 0.",
             "6,000 hits the ground, 7,788 is a circle, 9,000 is a bigger ellipse. That is the Done-when.",
             why="These are the three things a rocket can end up as: a crash, a circle, an ellipse.", minutes=10),
    ]
}

S["4"] = {
    "steps": [
        paper("paper-dv", "Paper: the rocket equation",
              "Hand-check 3: ve = 3,000 m/s and mass ratio 10. delta_v = ve × ln(m0 ÷ m1).",
              f"{DV10:,.0f} m/s, less than the 7,788 m/s needed: one stage of mass ratio 10 is not enough.",
              round(DV10), 0.5, "delta_v (m/s)"),
        step("test-nog", "Test with gravity off",
             "Same example rocket, gravity switched off for this test only. Assert the burnout speed is within 1% of 6,908 m/s. Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("thrust2d", "Thrust and mass in the 2D state",
             "State (x, y, vx, vy, m). Thrust acceleration = thrust ÷ m along the nose direction (straight up for now). dm/dt = −thrust ÷ ve. Add a switch to turn gravity off.",
             "The test passes.", commands=["pytest"], pytest=5, minutes=12),
    ]
}

S["5"] = {
    "steps": [
        paper("paper-rho", "Paper: thinner air",
              "rho = 1.225 × exp(−h ÷ 8,500). Work it out at h = 10 km.",
              f"{RHO10:.3f} kg/m³: about a third of sea level.", round(RHO10, 3), 0.0005, "rho at 10 km"),
        step("drag", "Add drag",
             "Drag acceleration = 0.5 × rho × v² × Cd × A ÷ m, opposite the velocity. Use Cd = 0.5 and A = 1 m² for the example rocket.",
             "A vertical launch: the speed curve rises more slowly.", minutes=10),
        step("loss", "Measure the drag loss",
             "Integrate the drag acceleration over the flight (add it up each step × dt) and print it in m/s.",
             "A printed drag loss, and a speed curve that peaks and dips a little in thick air. That is the Done-when.",
             rungs=["Where does the 'lost' speed go?",
                    "Each step, drag removes (drag acceleration × dt) of speed.",
                    "Keep a running total drag_loss += a_drag * dt."], minutes=8),
    ]
}

S["6"] = {
    "primer": primer(
        "A gravity turn lets gravity do the tilting: after a small nudge, the nose follows the velocity.",
        "Like a thrown ball: once it leans, gravity keeps bending its path toward horizontal.",
        "After the nudge, where does the nose point?",
        ["Straight up", "Along the velocity", "Horizontal"], 1,
        "Pointing along the velocity means no sideways force from the engine, so the rocket isn't steered against the air."),
    "steps": [
        step("pitch", "Write the pitch program",
             "pitch(t, state): straight up for t < 10 s; a small kick (start with 2°) for a few seconds; then the nose follows the velocity direction (atan2(vy, vx), trap: atan2 not atan).",
             "A function returning an angle in radians.", minutes=10),
        step("fly", "Fly it",
             "Launch with the pitch program and plot the path over the Earth.",
             "The path bends over and is nearly horizontal at the top of the climb. That is the Done-when.", minutes=8),
    ]
}

S["7"] = {
    "steps": [
        step("perigee", "Compute perigee and apogee",
             "After the engine stops, from r and v: a = 1 ÷ (2/r − v²/mu); e from the eccentricity vector; perigee = a(1 − e) − R.",
             "Two numbers printed in km after every flight.",
             rungs=["Which two numbers fix an orbit's shape?",
                    "Its size a and its eccentricity e. Energy gives a; the eccentricity vector gives e.",
                    "e_vec = ((v² − mu/r) r_vec − (r_vec · v_vec) v_vec) ÷ mu."], minutes=10),
        step("tune", "Tune by hand",
             "Change one thing at a time (kick angle, kick time, thrust, fuel). Write each try in a table: what changed, perigee, apogee.",
             "A perigee above 100 km.", minutes=15),
        step("one-orbit", "One full orbit",
             "Run one full orbit after the burn.",
             "It never touches the ground. That is the Done-when.", minutes=5),
    ]
}

S["8"] = {
    "steps": [
        paper("paper-circ", "Paper: the circularising burn",
              f"At apogee 200 km the rocket moves at 7,600 m/s. The circle needs {VC:,.0f} m/s. How big is the burn?",
              f"{VC:,.0f} − 7,600 = {VC - 7600:.0f} m/s, sideways.", round(VC - 7600), 1, "delta_v (m/s)"),
        step("test-circ", "Test the result first",
             "Assert the final orbit has e < 0.01 and height 200 km within 5 km. Run pytest; it fails.",
             "1 failed.", commands=["pytest"], red=True, minutes=5),
        step("burn", "Burn at apogee",
             "Detect apogee (radial speed changes sign). Burn sideways until the speed reaches √(mu ÷ r) at that radius.",
             "The test passes. That is the Done-when.", commands=["pytest"], pytest=6, minutes=12),
    ]
}

TWO_STAGE = 3000 * math.log(1000 / 400) + 3000 * math.log(300 / 50)
S["9"] = {
    "steps": [
        paper("paper-two", "Paper: why two stages win",
              "Stage 1: 1,000 kg → 400 kg, then drop its 100 kg empty tank. Stage 2: 300 kg → 50 kg. ve = 3,000. Total delta_v = the sum of the two rocket equations. (Fuel used: 600 + 250 = 850 kg, less than the single stage's 900.)",
              f"3,000 ln 2.5 + 3,000 ln 6 = {TWO_STAGE:,.0f} m/s: more than one stage's 6,908, with less fuel. Dropping dead weight is the whole trick.",
              round(TWO_STAGE), 1, "Total delta_v (m/s)"),
        step("staging", "Drop the empty tank",
             "When stage 1's fuel is gone: subtract its dry mass, switch thrust and ve to stage 2.",
             "A jump down in the mass plot.", minutes=10),
        step("compare", "Compare fuel",
             "Reach orbit with two stages; record total fuel. Try one stage with the same total mass.",
             "Two stages reach orbit with less fuel. That is the Done-when.", minutes=10),
    ]
}

S["10"] = {
    "steps": [
        step("budget", "Add up the losses",
             "Keep running totals: ideal delta_v (from the rocket equation per stage), gravity loss (∫ g sin(flight angle) dt), drag loss (Stage 5).",
             "Three numbers.", minutes=10),
        step("add-up", "Do they add up?",
             "Ideal − gravity loss − drag loss should equal the final orbital speed. (While the nose is kicked away from the velocity, a little thrust is wasted sideways: a small steering loss.)",
             "Within 1%. That is the Done-when. If not, a loss is missing: add the steering loss, thrust × (1 − cos(nose − velocity angle)) ÷ m × dt.", minutes=6),
    ]
}

S["11"] = {
    "steps": [
        step("sphere", "Earth as a sphere",
             "matplotlib 3D: plot_surface of a sphere of radius R (km for display).",
             "A blue ball.", minutes=8),
        step("path", "Trajectory and rocket",
             "The path as a bright line in its plane; a small cone at the last point, along the nose.",
             "Two saved views: from the side and from space. That is the Done-when.", minutes=12),
    ]
}

S["12"] = {
    "steps": [
        step("frames", "Save frames",
             "A picture every few seconds of flight time, with a text overlay: time, altitude, speed.",
             "Hundreds of numbered PNGs.", minutes=10),
        step("video", "Join with ffmpeg",
             "Choose the frame rate so the video lasts 20 to 30 seconds.",
             "A 20 to 30 second video. That is the Done-when.",
             commands=["ffmpeg -framerate 30 -i frames/%04d.png -c:v libx264 -pix_fmt yuv420p launch.mp4"], minutes=5),
    ]
}

S["13"] = {
    "steps": [
        step("readme", "Write the README",
             f"Hero image, the checks ({G0:.2f}, {VC:,.0f}, {T_MIN:.2f} minutes, {DV10:,.0f}) with your numbers beside them, the delta_v budget table, and what is simplified.",
             "Every finish-checklist line is covered.", minutes=12),
        step("fresh", "The friend test",
             "Clone into a new folder and follow only the README.", "It runs. That is the Done-when.", minutes=10),
    ]
}

write("p3-rocket-orbit", S)
