"""Project 8 (3D Fluid Simulator in C++): hand-written build guide.

Numbers computed here. Run: python scripts/build/p8_fluid_cpp.py
"""

import math

from common import experiment, paper, primer, step, write

TG = math.exp(-4 * 0.01 * 10)
CELLS64 = 64**3
MB64 = CELLS64 * 4 * 4 / 1e6
MB256 = 256**3 * 4 * 4 / 1e6

S = {}

S["1"] = {
    "primer": primer(
        "Semi-Lagrangian advection: to update a cell, look backwards along the flow and copy what was there.",
        "Flow of 1 cell per second to the right. After 1 s, the value at cell 10 is what was at cell 9.",
        "Which way do you look from a cell to find its new value?",
        ["Along +velocity", "Along −velocity", "Straight up"], 1,
        "Backwards: position − velocity × dt (trap: advection backwards)."),
    "steps": [
        step("grid", "Grid and drawing",
             "NumPy arrays density, u, v of 128 × 128. Draw density with imshow and FuncAnimation.",
             "A dark square.", minutes=8),
        step("advect", "Advection",
             "advect(field, u, v, dt): for each cell, back-trace to (x − u dt, y − v dt), clamp, bilinear-interpolate (scipy.ndimage.map_coordinates with order=1 is allowed here).",
             "A blob you place moves with a constant flow.", minutes=12),
        step("project", "Projection",
             "Divergence with central differences; Jacobi for ∇²p = div / dt (two arrays, 40 iterations); subtract dt ∇p.",
             "No error yet; Stage 2 tests it.", minutes=15),
        step("smoke", "Smoke and buoyancy",
             "A density source at the bottom; upward force α × density; one full step = forces, advect, project.",
             "Smoke rising and swirling, a few seconds per frame. That is the Done-when.", minutes=10),
    ]
}

S["2"] = {
    "steps": [
        paper("paper-advect", "Paper: where the blob lands",
              "Hand-check 1: a blob at cell 20 in a flow of 1 cell per second. Where is it after 10 seconds?",
              "Cell 30.", 30, 0.5, "Cell after 10 s"),
        paper("paper-tg", "Paper: Taylor-Green energy",
              "Hand-check 3: energy falls as e^(−4νt). ν = 0.01, t = 10. What fraction is left?",
              f"e^(−0.4) = {TG:.3f}.", round(TG, 3), 0.0005, "Energy fraction left"),
        step("tests", "Three tests",
             "pytest: blob centre at 30 (within 1 cell); max |div| after projection < 1e-4; Taylor-Green energy at t = 10 within 2% of 0.670.",
             "Run first: some fail. Fix the solver until three pass. That is the Done-when.",
             commands=["pytest"], pytest=4,
             rungs=["Why can't the divergence reach 1e-4 with 40 Jacobi iterations?",
                    "Jacobi converges slowly; the error left is the divergence you see.",
                    "Raise the iterations for the test (or loop until the residual is below a tolerance) and print how many it took."],
             minutes=15),
    ]
}

S["3"] = {
    "steps": [
        step("compiler", "Install the tools",
             "MSYS2 from msys2.org, then in its UCRT64 shell: pacman -S mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-cmake. Add C:\\msys64\\ucrt64\\bin to PATH. Reopen Git Bash.",
             "g++ --version and cmake --version both answer.", commands=["g++ --version", "cmake --version"], minutes=12),
        step("hello", "Hello, C++",
             "hello.cpp with main(), std::cout. Compile and run.",
             "Hello printed.", commands=["g++ -std=c++17 -O2 hello.cpp -o hello", "./hello"], minutes=5),
        step("cmake", "A CMake project",
             "CMakeLists.txt with project(fluid CXX), set(CMAKE_CXX_STANDARD 17), add_executable(fluid src/main.cpp).",
             "A build folder and a fluid executable.",
             commands=["cmake -S . -B build -G \"MinGW Makefiles\"", "cmake --build build", "./build/fluid"], minutes=8),
        step("image", "Write a picture",
             "A std::vector<float> of nx × ny, index(i, j) = i + nx × j (trap: indexing), filled with a gradient; write a PGM file (P5 header, then bytes).",
             "Open image.pgm (GIMP or IrfanView): a grey gradient. That is the Done-when.", minutes=12),
    ]
}

S["4"] = {
    "steps": [
        step("test-advect", "Test first (C++)",
             "Add doctest (one header). TEST_CASE: after 10 s in a flow of 1 cell/s, the blob's centre of mass is at 30 ± 1. Build and run; it fails.",
             "A failing test.", commands=["cmake --build build", "ctest --test-dir build --output-on-failure"], red=True, minutes=8),
        step("advect", "Advection in C++",
             "advect(const Grid& in, Grid& out, ...) with bilinear interpolation and clamping. Two grids, never in place.",
             "The test passes and the PGM sequence shows the blob moving; same place as Python. That is the Done-when.",
             commands=["cmake --build build", "ctest --test-dir build --output-on-failure"], minutes=15),
    ]
}

S["5"] = {
    "steps": [
        paper("paper-div", "Paper: divergence on a tiny grid",
              "Hand-check 2: on a 3 × 3 grid with dx = 1, u = −1, 0, 1 across x (left to right) and v = 0. Central difference at the middle: (u_right − u_left) ÷ 2.",
              "(1 − (−1)) ÷ 2 = 1: the flow spreads out. A pressure peak in the middle pushes outward, so subtracting its gradient pulls u back to 0.",
              1, 0.005, "Divergence at the middle"),
        step("project", "Projection in C++",
             "divergence(), jacobi(p, b, iterations) with two arrays (trap: reading and writing the same array), subtract_gradient().",
             "Max |div| after projection below 1e-4. That is the Done-when.", minutes=15),
    ]
}

S["6"] = {
    "steps": [
        step("full", "The full step",
             "Forces, advect velocity and density, project, source, boundaries (velocity 0 at the walls).",
             "PGM frames that look like the Python animation.", minutes=15),
        step("tg", "Taylor-Green in C++",
             "Start from the Taylor-Green vortex (periodic box 2π), run to t = 10 with ν = 0.01 (add diffusion), compare energy with 0.670.",
             "Within 2%. That is the Done-when.", minutes=12),
        step("speedup", "Speed against Python",
             "Time 100 steps in each with the same grid (std::chrono in C++).", "A printed speed-up.", minutes=6),
    ]
}

S["7"] = {
    "steps": [
        step("cavity", "Set up the cavity",
             "Box 1 × 1, all walls still except the top lid at u = 1; ν = 0.01 (Re = 100). Run until the velocity stops changing.",
             "A big vortex filling the box.", minutes=12),
        step("profile", "Compare with Ghia et al.",
             "Plot u along the vertical centre line x = 0.5.",
             "Minimum near −0.21 at height near 0.45. That is the Done-when.",
             why="A benchmark from a published paper proves the physics, not just the picture.", minutes=10),
    ]
}

S["8"] = {
    "steps": [
        step("timer", "Measure first",
             "Time each part of one step (advect, project, other). Build with -O2 (trap: never time -O0).",
             "Projection takes most of the time.", minutes=6),
        step("redblack", "Red-black Gauss-Seidel",
             "Update cells with (i + j) even, then odd, in place: each colour reads only the other colour.",
             "Same divergence with fewer iterations than Jacobi.", minutes=12),
        step("omp", "OpenMP",
             "find_package(OpenMP) in CMake; #pragma omp parallel for on the outer loops (trap: data races). Run with OMP_NUM_THREADS=1, 2, 4, all.",
             "A table of cores and speed-up. That is the Done-when.",
             commands=["OMP_NUM_THREADS=4 ./build/fluid"], minutes=12),
    ]
}

S["9"] = {
    "steps": [
        step("test-index", "Test the 3D index first",
             "index(x, y, z) = x + nx × (y + ny × z). Test that every (x, y, z) in a 4 × 3 × 2 grid gives a different number from 0 to 23.",
             "Red, then green.", commands=["ctest --test-dir build --output-on-failure"], minutes=6),
        step("3d", "Add the third dimension",
             "w velocity; divergence, Laplacian and advection each gain a z term; trilinear interpolation. Grid 32³.",
             "Divergence after projection below 1e-4, and a blob moves correctly in a constant flow. That is the Done-when.", minutes=15),
    ]
}

S["10"] = {
    "steps": [
        step("plume", "Hot source and buoyancy",
             "Density source near the bottom; force α × density upward.", "Numbers changing each frame.", minutes=8),
        step("vtk", "Save VTK frames",
             "Write each frame as a legacy VTK structured points file (header + float values).",
             "density_0000.vtk, density_0001.vtk, …", minutes=10),
        step("paraview", "Open in ParaView",
             "Load the series, Volume representation.", "A plume rising and curling. That is the Done-when.", minutes=8),
    ]
}

S["11"] = {
    "steps": [
        step("mask", "A solid mask",
             "A bool array: true inside a sphere. Zero velocity in solid cells; the pressure solver skips them and treats them as walls.",
             "Smoke wraps around the sphere.", minutes=12),
        step("fluid-div", "Divergence in fluid cells",
             "Max |div| over fluid cells only.", "Still tiny. That is the Done-when.", minutes=5),
    ]
}

S["12"] = {
    "steps": [
        paper("paper-mem", "Paper: memory",
              "Hand-check 5: 64³ cells × 4 bytes × 4 fields is about 4 MB. How many MB for 256³?",
              f"{MB256:.0f} MB (64 times more).", round(MB256), 1, "MB for 256³"),
        step("table", "Measure 64³ and 128³",
             "Time per step and memory (from your array sizes) with all cores.",
             "A table of size, time, memory, and one sentence on why the pressure solve dominates. That is the Done-when.",
             minutes=12),
    ]
}

S["13"] = {
    "steps": [
        step("cg", "Conjugate gradient or multigrid",
             "Replace Jacobi with CG (simplest) or a V-cycle multigrid. Stop at the same divergence.",
             "A printed table: method, iterations, time. That is the Done-when.", minutes=15),
    ]
}

S["14"] = {
    "steps": [
        step("render", "Render",
             "ParaView camera path and Save Animation, or export to OpenVDB and render in Blender.",
             "A 15 to 30 second video around the obstacle. That is the Done-when.", minutes=15),
    ]
}

S["15"] = {
    "steps": [
        step("readme", "Write the README",
             f"Hero video, the three checks (advection, {TG:.3f} energy decay, the cavity), speed-up and grid tables, what is simplified.",
             "Every finish-checklist line is covered.", minutes=12),
        step("fresh", "The friend test", "Clone, build with CMake from the README alone, run.",
             "It builds and runs. That is the Done-when.", minutes=10),
    ]
}

write("p6-fluid-cpp", S)
