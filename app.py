
from flask import Flask, render_template, request, jsonify
from solver import (
    solve_map_coloring,
    solve_sudoku,
    solve_scheduling,
    solve_custom
)
import os

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "ConstraintAI API is running",
        "solver": "CSP Engine"
    })

@app.route("/api/solve", methods=["POST"])
def solve():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            raise ValueError("Invalid JSON request")

        problem = data.get("problem")

        if problem == "map":
            colors = data.get(
                "colors", ["Red", "Green", "Blue"]
            )

            if not isinstance(colors, list) or not 1 <= len(colors) <= 10:
                raise ValueError("Provide 1 to 10 colors")

            if not all(isinstance(c, str) for c in colors):
                raise ValueError("Invalid colors")

            result = solve_map_coloring(colors)

        elif problem == "sudoku":
            grid = data.get("grid")
            result = solve_sudoku(grid)

        elif problem == "scheduling":
            tasks = data.get("tasks", [])
            slots = data.get("slots", [])
            conflicts = data.get("conflicts", [])

            if not tasks or not slots:
                raise ValueError("Tasks and slots are required")

            if len(tasks) > 10 or len(slots) > 10:
                raise ValueError("Maximum 10 tasks and slots")

            if len(set(tasks)) != len(tasks):
                raise ValueError("Task names must be unique")

            for a, b in conflicts:
                if a not in tasks or b not in tasks or a == b:
                    raise ValueError("Invalid task conflict")

            result = solve_scheduling(
                tasks, slots, conflicts
            )

        elif problem == "custom":
            domains = data.get("domains", {})
            rules = data.get("rules", [])

            if not isinstance(domains, dict) or not domains:
                raise ValueError("Domains are required")

            if len(domains) > 10 or len(rules) > 45:
                raise ValueError("Problem size exceeds demo limit")

            if any(
                not isinstance(d, list) or not 1 <= len(d) <= 10
                for d in domains.values()
            ):
                raise ValueError("Each domain needs 1 to 10 values")

            result = solve_custom(domains, rules)

        else:
            return jsonify({
                "error": "Invalid problem type"
            }), 400

        return jsonify(result)

    except (ValueError, TypeError, KeyError) as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 400

    except Exception:
        app.logger.exception("Solver error")
        return jsonify({
            "status": "error",
            "message": "An internal error occurred"
        }), 500

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))

    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )