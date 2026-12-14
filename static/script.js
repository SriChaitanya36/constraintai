let currentProblem = "map";

const $ = (id) => document.getElementById(id);

const problems = {
    map: {
        title: "Map Coloring",
        description:
            "Assign colors to Australian regions so that adjacent regions have different colors."
    },
    sudoku: {
        title: "Sudoku Solver",
        description:
            "Complete the 9 × 9 Sudoku puzzle using constraint satisfaction algorithms."
    },
    scheduling: {
        title: "Task Scheduling",
        description:
            "Assign time slots to tasks without scheduling conflicts."
    },
    custom: {
        title: "Custom CSP",
        description:
            "Define your own variables, domains and constraints using JSON."
    }
};

// Problem selection

document.querySelectorAll(".module").forEach(button => {
    button.addEventListener("click", () => {
        currentProblem = button.dataset.problem;

        document.querySelectorAll(".module").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        $("problem-title").textContent =
            problems[currentProblem].title;

        $("problem-description").textContent =
            problems[currentProblem].description;

        document.querySelectorAll(".problem-input").forEach(input => {
            input.hidden = true;
            input.style.display = "none";
        });

        const selected = $(`${currentProblem}-input`);

        selected.hidden = false;
        selected.style.display = "";

        $("results").hidden = true;
        $("results").style.display = "none";
        $("message").textContent = "";
    });
});

// Create Sudoku grid

function createSudokuGrid() {
    const grid = $("sudoku-grid");
    grid.innerHTML = "";

    for (let i = 0; i < 81; i++) {
        const input = document.createElement("input");

        input.type = "text";
        input.inputMode = "numeric";
        input.maxLength = 1;
        input.className = "sudoku-cell";

        input.setAttribute(
            "aria-label",
            `Row ${Math.floor(i / 9) + 1}, Column ${i % 9 + 1}`
        );

        input.addEventListener("input", () => {
            input.value = input.value.replace(/[^1-9]/g, "");
        });

        grid.appendChild(input);
    }
}

createSudokuGrid();

// Example Sudoku puzzle

const exampleSudoku = [
    [5,3,0,0,7,0,0,0,0],
    [6,0,0,1,9,5,0,0,0],
    [0,9,8,0,0,0,0,6,0],
    [8,0,0,0,6,0,0,0,3],
    [4,0,0,8,0,3,0,0,1],
    [7,0,0,0,2,0,0,0,6],
    [0,6,0,0,0,0,2,8,0],
    [0,0,0,4,1,9,0,0,5],
    [0,0,0,0,8,0,0,7,9]
];

$("load-sudoku").addEventListener("click", () => {
    const cells = document.querySelectorAll(".sudoku-cell");

    exampleSudoku.flat().forEach((value, index) => {
        cells[index].value = value || "";
    });
});

$("clear-sudoku").addEventListener("click", () => {
    document.querySelectorAll(".sudoku-cell").forEach(cell => {
        cell.value = "";
    });
});

// Convert comma-separated text into an array

function parseList(value) {
    return value
        .split(",")
        .map(item => item.trim())
        .filter(Boolean);
}

// Prepare API request

function getPayload() {
    const payload = {
        problem: currentProblem
    };

    if (currentProblem === "map") {
        payload.colors = [
            ...new Set(parseList($("colors").value))
        ];

        if (
            payload.colors.length < 1 ||
            payload.colors.length > 10
        ) {
            throw new Error("Enter 1 to 10 colors.");
        }
    }

    else if (currentProblem === "sudoku") {
        const cells = [
            ...document.querySelectorAll(".sudoku-cell")
        ];

        payload.grid = [];

        for (let row = 0; row < 9; row++) {
            payload.grid.push(
                cells
                    .slice(row * 9, row * 9 + 9)
                    .map(cell => Number(cell.value) || 0)
            );
        }
    }

    else if (currentProblem === "scheduling") {
        payload.tasks = parseList($("tasks").value);
        payload.slots = parseList($("slots").value);

        payload.conflicts = $("conflicts").value
            .split("\n")
            .map(line => line.trim())
            .filter(Boolean)
            .map(line => parseList(line));

        if (!payload.tasks.length || !payload.slots.length) {
            throw new Error("Enter tasks and time slots.");
        }

        if (payload.conflicts.some(pair => pair.length !== 2)) {
            throw new Error(
                "Each conflict must contain exactly two tasks."
            );
        }
    }

    else if (currentProblem === "custom") {
        try {
            payload.domains = JSON.parse($("domains").value);
            payload.rules = JSON.parse($("rules").value);
        } catch {
            throw new Error("Enter valid JSON.");
        }

        if (
            !payload.domains ||
            typeof payload.domains !== "object" ||
            Array.isArray(payload.domains) ||
            !Array.isArray(payload.rules)
        ) {
            throw new Error("Invalid domains or constraints.");
        }
    }

    return payload;
}

// Display key-value solutions

function displayAssignments(solution, problem) {
    const output = $("solution-output");

    const container = document.createElement("div");

    container.style.display = "grid";
    container.style.gridTemplateColumns =
        "repeat(auto-fit, minmax(150px, 1fr))";
    container.style.gap = "12px";

    Object.entries(solution).forEach(([key, value]) => {
        const card = document.createElement("div");

        card.style.padding = "18px";
        card.style.border = "1px solid #cbd5e1";
        card.style.borderRadius = "10px";

        const heading = document.createElement("strong");
        heading.textContent = key;

        const answer = document.createElement("p");
        answer.textContent =
            typeof value === "object"
                ? JSON.stringify(value)
                : String(value);

        card.appendChild(heading);
        card.appendChild(answer);

        if (problem === "map") {
            const color = document.createElement("div");

            color.style.width = "28px";
            color.style.height = "28px";
            color.style.borderRadius = "50%";
            color.style.border = "1px solid #94a3b8";

            if (CSS.supports("color", String(value))) {
                color.style.backgroundColor = String(value);
            }

            card.appendChild(color);
        }

        container.appendChild(card);
    });

    output.appendChild(container);
}

// Display Sudoku solution

function displaySudoku(solution) {
    const output = $("solution-output");

    let values = Array.isArray(solution)
        ? solution.flat()
        : [];

    if (values.length !== 81) {
        displayAssignments(solution, "sudoku");
        return;
    }

    const grid = document.createElement("div");

    grid.style.display = "grid";
    grid.style.gridTemplateColumns = "repeat(9, 1fr)";
    grid.style.maxWidth = "450px";
    grid.style.border = "2px solid #64748b";

    values.forEach((value, index) => {
        const cell = document.createElement("div");

        cell.textContent = value;
        cell.style.padding = "10px 0";
        cell.style.textAlign = "center";
        cell.style.fontWeight = "bold";
        cell.style.border = "1px solid #cbd5e1";

        if ((index % 9 + 1) % 3 === 0) {
            cell.style.borderRight = "2px solid #64748b";
        }

        if ((Math.floor(index / 9) + 1) % 3 === 0) {
            cell.style.borderBottom = "2px solid #64748b";
        }

        grid.appendChild(cell);
    });

    output.appendChild(grid);
}

// Display results and performance metrics

function showResults(data, problem) {
    $("results").hidden = false;
    $("results").style.display = "";

    const solved = data.status === "solved";

    $("result-status").textContent =
        solved ? "Solved Successfully" : "No Solution Found";

    $("result-status").style.color =
        solved ? "#16a34a" : "#dc2626";

    $("variable-count").textContent =
        data.variables ?? 0;

    $("step-count").textContent =
        data.steps ?? 0;

    $("backtrack-count").textContent =
        data.backtracks ?? 0;

    $("execution-time").textContent =
        `${Number(data.execution_time_ms ?? 0).toFixed(2)} ms`;

    $("solution-output").innerHTML = "";

    if (!solved || !data.solution) {
        $("solution-output").textContent =
            data.message ||
            "No valid assignment satisfies all constraints.";

        return;
    }

    if (problem === "sudoku") {
        displaySudoku(data.solution);
    } else {
        displayAssignments(data.solution, problem);
    }

    $("results").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// Connect frontend with Flask backend

$("solve-button").addEventListener("click", async () => {
    const button = $("solve-button");
    const message = $("message");

    button.disabled = true;
    button.textContent = "Solving...";

    message.textContent = "AI solver is processing...";
    message.style.color = "#2563eb";

    $("results").hidden = true;
    $("results").style.display = "none";

    try {
        const payload = getPayload();

        const response = await fetch("/api/solve", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok || data.status === "error") {
            throw new Error(
                data.message ||
                data.error ||
                "Unable to solve the problem."
            );
        }

        if (currentProblem === payload.problem) {
            showResults(data, payload.problem);

            message.textContent =
                data.status === "solved"
                    ? "Problem solved successfully!"
                    : "No valid solution found.";

            message.style.color =
                data.status === "solved"
                    ? "#16a34a"
                    : "#dc2626";
        } else {
            message.textContent = "";
        }

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "#dc2626";
    } finally {
        button.disabled = false;
        button.textContent = "Solve with AI";
    }
});

// Set initial problem

document.querySelector('[data-problem="map"]').click();