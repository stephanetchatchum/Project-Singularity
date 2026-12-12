"""Project 7 (Heat and Wave Solver + Neural Surrogate, Julia): hand-written build guide.

Numbers computed here. Run: python scripts/build/p7_julia_pde.py
"""

import math

from common import experiment, paper, primer, step, write

PEAK = math.exp(-0.1 * math.pi**2)
DT_MAX = 0.02**2 / (2 * 0.1)
E1 = abs((math.sin(1.1) - 2 * math.sin(1) + math.sin(0.9)) / 0.01 + math.sin(1))
E2 = abs((math.sin(1.05) - 2 * math.sin(1) + math.sin(0.95)) / 0.0025 + math.sin(1))
DECAY_2D = math.exp(-2 * 0.1 * math.pi**2 * 0.1)

S = {}

S["1"] = {
    "steps": [
        step("install", "Install Julia",
             "Install Julia with juliaup (winget install julia -s msstore on Windows, or from julialang.org). Install the Julia extension in VS Code. Start the REPL.",
             "julia> prompt; versioninfo() prints a 1.11 or later version.", commands=["julia"], minutes=8),
        step("plots", "Add Plots.jl to the project",
             "In the project folder: julia --project=. then press ] and type add Plots (first time takes a few minutes).",
             "Plots appears in Project.toml.", commands=["julia --project=."], minutes=6),
        step("first-plot", "Plot sin(πx)",
             "In plot_sin.jl: x = range(0, 1, length=101); plot(x, sin.(π .* x)); savefig(\"sin.png\"). Compare with your NumPy version line by line.",
             "sin.png with one hump from 0 to 1. That is the Done-when.",
             commands=["julia --project=. plot_sin.jl"],
             rungs=["What does the dot in sin.(...) do?",
                    "It applies sin to every element, like NumPy does automatically.",
                    "π .* x multiplies every element; sin. applies to every element."], minutes=8),
    ]
}

S["2"] = {
    "steps": [
        paper("paper-diff", "Paper: the second difference",
              "Hand-check 1: u = [0, 1, 4, 9, 16], dx = 1. Work out (u[i+1] − 2u[i] + u[i−1]) ÷ dx² at the middle.",
              "(9 − 8 + 1) ÷ 1 = 2. The second derivative of x² is 2 everywhere.", 2, 0.005, "Second difference"),
        step("test-diff", "Test first, in Julia",
             "test/runtests.jl with using Test: @test second_diff([0, 1, 4, 9, 16], 1.0)[2] ≈ 2 (trap: Julia's middle is index 3 in a 5-array; your inner array starts at 2). Run it; it fails.",
             "An error: second_diff not defined.", commands=["julia --project=. test/runtests.jl"], red=True, minutes=6),
        step("diff", "Write second_diff",
             "src/Diff.jl: return the inner second differences for i = 2:n−1.",
             "Test Summary: Pass.", commands=["julia --project=. test/runtests.jl"], minutes=8),
        paper("paper-order", "Paper: second order",
              "Second order means halving dx makes the error 4 times smaller. If the error at dx = 0.1 is 0.00070, what should it be at dx = 0.05?",
              f"0.00070 ÷ 4 = 0.000175. (My run at x = 1: {E1:.6f} and {E2:.6f}.)", round(E1 / 4, 6), 0.000005, "Error at dx = 0.05"),
        step("order", "Measure the order",
             "For sin(x) at x = 1, compare the second difference with −sin(1) for dx = 0.1 and 0.05. Print the ratio of the errors.",
             "A ratio close to 4. That is the Done-when.", minutes=6),
    ]
}

S["3"] = {
    "steps": [
        paper("paper-peak", "Paper: the exact decay",
              "Hand-check 3: peak = e^(−α π² t) with α = 0.1, t = 1.",
              f"e^(−0.987) = {PEAK:.3f}.", round(PEAK, 3), 0.0005, "Peak at t = 1"),
        paper("paper-dt", "Paper: the stable time step",
              "Hand-check 2: dt ≤ dx² ÷ (2α) with α = 0.1 and dx = 0.02.",
              f"0.0004 ÷ 0.2 = {DT_MAX}.", DT_MAX, 0.00005, "Largest stable dt"),
        step("test-heat", "Test the solver first",
             "@test the peak at t = 1 is within 0.5% of 0.373 (dx = 0.02, dt = 0.001). Run; it fails.",
             "An error or a failure.", commands=["julia --project=. test/runtests.jl"], red=True, minutes=5),
        step("heat", "Write the explicit step",
             "heat_step!(unew, u, α, dt, dx) updates only the inside cells; the ends stay 0 (trap: boundaries). Loop until t = 1, swapping arrays (trap: b = a is not a copy).",
             "The test passes, and a plot shows the curve shrinking at t = 0, 0.25, 0.5, 1.",
             commands=["julia --project=. test/runtests.jl"],
             rungs=["Why does writing into u while you read u give wrong numbers?",
                    "Each cell needs its neighbours' old values. Write into a second array.",
                    "for i in 2:n-1; unew[i] = u[i] + r * (u[i+1] - 2u[i] + u[i-1]); end, then u, unew = unew, u."], minutes=12),
        step("error", "Plot the error",
             "Plot numeric − exact at t = 1.", "A tiny curve (about 1e-4 or smaller). That is the Done-when.", minutes=5),
    ]
}

S["4"] = {
    "experiment": experiment(
        "dt, just above the stability limit.",
        "Start from a hot spot (u = 1 where |x − 0.5| < 0.05, else 0), dx = 0.02, α = 0.1. Run 200 steps with dt = 0.0021 (limit 0.002).",
        "Will it settle slowly, or blow up?",
        "Largest |u| after 200 steps is above 1? (1 = yes, 0 = no)", 1, 0,
        "It blows up (my run: about 5 million). The sharp spot contains the zig-zag mode, which grows by 10% every step above the limit. A smooth sin start hides this for longer: a nice picture is not proof.",
    ),
    "steps": [
        step("unstable", "Break it on purpose",
             "Two runs side by side from the hot spot: dt = 0.0019 and dt = 0.0025.", "Left smooth, right a growing zig-zag.", minutes=6),
        step("explain", "One sentence",
             "Write why, in one sentence, under the picture.",
             "For example: above dx²/(2α), each step overshoots and the zig-zag mode grows. That is the Done-when.", minutes=3),
    ]
}

S["5"] = {
    "steps": [
        step("gif", "Animate heat spreading",
             "Start with a hot spot in the middle. anim = @animate for k in 1:N ... end every few steps; gif(anim, \"heat.gif\", fps = 20).",
             "heat.gif: a peak flattening out. That is the Done-when.", minutes=10),
    ]
}

S["6"] = {
    "primer": primer(
        "Leapfrog uses the two previous time levels: new = 2·now − before + (c dt/dx)² × second difference.",
        "Like Verlet for a spring: position now, position before, and the acceleration.",
        "To take the first step you need 'before'. With the string at rest, what is it?",
        ["Zero everywhere", "The same as the start", "The second difference"], 1,
        "At rest, before ≈ now (or use half a step of the formula)."),
    "steps": [
        paper("paper-cfl", "Paper: the CFL limit",
              "Hand-check 4: c dt ÷ dx ≤ 1 with c = 1 and dx = 0.01. Largest dt?",
              "0.01.", 0.01, 0.0005, "Largest stable dt"),
        step("test-wave", "Test one period first",
             "@test after t = 2/c the shape matches sin(πx) within 1%. Run; it fails.",
             "A failure.", commands=["julia --project=. test/runtests.jl"], red=True, minutes=5),
        step("wave", "Write the leapfrog solver",
             "wave_step!(unew, u, uold, C², ...) with C = c dt/dx. Rotate the three arrays each step.",
             "The test passes.", commands=["julia --project=. test/runtests.jl"], minutes=12),
        step("break", "Break the CFL limit",
             "Run with dt = 0.0105.", "It explodes. That plus the passing test is the Done-when.", minutes=4),
    ]
}

S["7"] = {
    "steps": [
        step("bench", "Install BenchmarkTools",
             "] add BenchmarkTools. Measure the naive loop with @btime (trap: never time the first run; it compiles).",
             "A time in ms or μs.", minutes=6),
        step("vectorised", "A broadcast version",
             "@views unew[2:end-1] .= u[2:end-1] .+ r .* (u[3:end] .- 2 .* u[2:end-1] .+ u[1:end-2]) inside a function (trap: global scope is slow).",
             "A second time.", minutes=8),
        step("numpy", "The NumPy version",
             "Same problem in Python with NumPy slices, timed with timeit.",
             "A third time. Put all three in a table. That is the Done-when.", minutes=8),
    ]
}

S["8"] = {
    "steps": [
        paper("paper-2d", "Paper: 2D decay",
              "u = sin(πx) sin(πy) decays as e^(−2απ²t). α = 0.1, t = 0.1. What factor is left?",
              f"e^(−0.197) = {DECAY_2D:.3f}.", round(DECAY_2D, 3), 0.0005, "Factor left at t = 0.1"),
        step("heat2d", "2D heat",
             "u[i, j] update with both second differences; dt ≤ dx²/(4α) (2D is stricter). Loop i fastest inside j (trap: column-major).",
             "The peak shrinks by the exact factor within 1%. That is the Done-when.", minutes=12),
        step("plots", "Colour map and surface",
             "heatmap(u) and surface(u) of a hot spot.", "Two pictures for the README.", minutes=6),
    ]
}

S["9"] = {
    "steps": [
        step("pond", "Drop in a pond",
             "2D leapfrog with a Gaussian bump in the middle and fixed edges. GIF.",
             "Ripples spreading and reflecting from the walls.", minutes=12),
        step("slits", "Two slits",
             "A wall of fixed cells with two gaps; a wave from one side.",
             "Interference stripes behind the slits. That is the Done-when.", minutes=12),
    ]
}

S["10"] = {
    "steps": [
        step("threads", "Threaded loops",
             "Threads.@threads on the outer (j) loop. Start Julia with julia -t 1, 2, 4, auto.",
             "Four times.", commands=["julia -t 4 --project=. bench2d.jl"], minutes=10),
        step("table", "Speed-up table",
             "Speed-up = time(1 thread) ÷ time(n threads).", "A table for 1, 2, 4, all. That is the Done-when.", minutes=5),
    ]
}

S["11"] = {
    "steps": [
        paper("paper-grid", "Paper: how much work?",
              "Hand-check 5: 200 × 200 grid; t = 1 with dt = 0.00005. How many time steps?",
              "40,000 points and 20,000 steps. For t = 0.1 that is 2,000 steps per example.", 20000, 0.5, "Time steps"),
        step("data", "Generate 5,000 examples",
             "Random blobs as starts (sums of Gaussians), run to t = 0.1, save start and result arrays to HDF5 (HDF5.jl) or .npy (NPZ.jl).",
             "A data file and a 3 × 3 plot of random examples. That is the Done-when.", minutes=15),
    ]
}

S["12"] = {
    "steps": [
        step("load", "Load the data in Python",
             "PyTorch Dataset returning (start, result) as 1 × H × W tensors. Split 80/10/10 by example (trap: data leakage).",
             "Three loaders.", minutes=10),
        step("model", "A small CNN",
             "A few Conv2d layers with padding (or a tiny U-Net). MSE loss, Adam.",
             "Training loss falling.", minutes=15),
        step("test-error", "Test error and pictures",
             "Print the test MSE; plot prediction, truth, error side by side.", "That is the Done-when.", minutes=8),
    ]
}

S["13"] = {
    "steps": [
        step("speed", "Time both",
             "Solver time per example (Julia, @btime) and network time per example (PyTorch, no grad).",
             "Two numbers.", minutes=8),
        step("unseen", "Test where it fails",
             "New shape families (squares, rings) and a different α.",
             "A table with speed and error, and one honest sentence on where it fails. That is the Done-when.", minutes=10),
    ]
}

S["14"] = {
    "steps": [
        step("physics-loss", "Add a physics term",
             "Extra loss: (total heat of prediction − total heat of start)², or the residual of the heat equation. Retrain.",
             "Unseen-shape error before and after, or one sentence on why it did not help. That is the Done-when.", minutes=15),
    ]
}

S["15"] = {
    "steps": [
        step("readme", "Write the README",
             f"Hero GIF, the checks ({PEAK:.3f}, the wave period, the 2D rate), the speed tables, the surrogate results, what is simplified.",
             "Every finish-checklist line is covered.", minutes=12),
        step("fresh", "The friend test", "Clone into a new folder and follow only the README.",
             "It runs. That is the Done-when.", minutes=10),
    ]
}

write("p7-julia-pde", S)
