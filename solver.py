
from collections import deque
from time import perf_counter


class CSP:
    def __init__(self, variables, domains, constraints):
        self.variables = list(variables)
        self.domains = {v: list(domains[v]) for v in variables}
        self.constraints = {}
        self.neighbors = {v: set() for v in variables}

        for a, b, rule in constraints:
            self.constraints.setdefault((a, b), []).append(rule)
            self.constraints.setdefault((b, a), []).append(
                lambda x, y, r=rule: r(y, x)
            )
            self.neighbors[a].add(b)
            self.neighbors[b].add(a)

        self.steps = 0
        self.backtracks = 0

    def compatible(self, a, x, b, y):
        return all(
            rule(x, y)
            for rule in self.constraints.get((a, b), [])
        )

    def consistent(self, var, value, assignment):
        return all(
            self.compatible(var, value, n, assignment[n])
            for n in self.neighbors[var]
            if n in assignment
        )

    def revise(self, domains, a, b):
        old = domains[a][:]
        domains[a] = [
            x for x in old
            if any(
                self.compatible(a, x, b, y)
                for y in domains[b]
            )
        ]
        return old != domains[a]

    def ac3(self, domains):
        queue = deque(self.constraints.keys())

        while queue:
            a, b = queue.popleft()

            if self.revise(domains, a, b):
                if not domains[a]:
                    return False

                for n in self.neighbors[a] - {b}:
                    queue.append((n, a))

        return True

    def select_variable(self, assignment, domains):
        remaining = [
            v for v in self.variables
            if v not in assignment
        ]

        return min(
            remaining,
            key=lambda v: (
                len(domains[v]),
                -sum(
                    n not in assignment
                    for n in self.neighbors[v]
                )
            )
        )

    def order_values(self, var, assignment, domains):
        def conflicts(value):
            return sum(
                not self.compatible(var, value, n, x)
                for n in self.neighbors[var]
                if n not in assignment
                for x in domains[n]
            )

        return sorted(domains[var], key=conflicts)

    def forward_check(self, var, value, assignment, domains):
        for n in self.neighbors[var]:
            if n not in assignment:
                domains[n] = [
                    x for x in domains[n]
                    if self.compatible(var, value, n, x)
                ]

                if not domains[n]:
                    return False

        return True

    def backtrack(self, assignment, domains):
        if len(assignment) == len(self.variables):
            return assignment.copy()

        var = self.select_variable(assignment, domains)

        for value in self.order_values(var, assignment, domains):
            self.steps += 1

            if not self.consistent(var, value, assignment):
                continue

            assignment[var] = value
            new_domains = {
                v: d[:] for v, d in domains.items()
            }
            new_domains[var] = [value]

            if self.forward_check(
                var, value, assignment, new_domains
            ):
                if self.ac3(new_domains):
                    result = self.backtrack(
                        assignment, new_domains
                    )

                    if result is not None:
                        return result

            del assignment[var]
            self.backtracks += 1

        return None

    def solve(self):
        start = perf_counter()
        self.steps = 0
        self.backtracks = 0

        domains = {
            v: d[:] for v, d in self.domains.items()
        }

        solution = None

        if all(domains.values()) and self.ac3(domains):
            solution = self.backtrack({}, domains)

        return {
            "status": "solved" if solution is not None
                      else "unsatisfiable",
            "solution": solution,
            "variables": len(self.variables),
            "steps": self.steps,
            "backtracks": self.backtracks,
            "execution_time_ms": round(
                (perf_counter() - start) * 1000, 4
            )
        }


def solve_map_coloring(colors=None):
    if colors is None:
        colors = ["Red", "Green", "Blue"]

    regions = ["WA", "NT", "SA", "Q", "NSW", "V", "T"]

    edges = [
        ("WA", "NT"), ("WA", "SA"),
        ("NT", "SA"), ("NT", "Q"),
        ("SA", "Q"), ("SA", "NSW"),
        ("SA", "V"), ("Q", "NSW"),
        ("NSW", "V")
    ]

    domains = {v: colors[:] for v in regions}

    constraints = [
        (a, b, lambda x, y: x != y)
        for a, b in edges
    ]

    return CSP(regions, domains, constraints).solve()


def solve_sudoku(grid):
    if len(grid) != 9 or any(len(row) != 9 for row in grid):
        raise ValueError("Sudoku must be a 9x9 grid")

    if any(
        type(x) is not int or not 0 <= x <= 9
        for row in grid for x in row
    ):
        raise ValueError("Use integers from 0 to 9")

    variables = [
        (r, c) for r in range(9) for c in range(9)
    ]

    domains = {
        (r, c): [grid[r][c]] if grid[r][c]
        else list(range(1, 10))
        for r, c in variables
    }

    constraints = []

    for i, a in enumerate(variables):
        for b in variables[i + 1:]:
            same_row = a[0] == b[0]
            same_col = a[1] == b[1]
            same_box = (
                a[0] // 3 == b[0] // 3
                and a[1] // 3 == b[1] // 3
            )

            if same_row or same_col or same_box:
                constraints.append(
                    (a, b, lambda x, y: x != y)
                )

    result = CSP(variables, domains, constraints).solve()

    if result["solution"] is not None:
        assignment = result["solution"]
        result["solution"] = [
            [assignment[(r, c)] for c in range(9)]
            for r in range(9)
        ]

    return result


def solve_scheduling(tasks, slots, conflicts):
    domains = {task: list(slots) for task in tasks}

    constraints = [
        (a, b, lambda x, y: x != y)
        for a, b in conflicts
    ]

    return CSP(tasks, domains, constraints).solve()


def solve_custom(domains, rules):
    operations = {
        "!=": lambda x, y: x != y,
        "==": lambda x, y: x == y,
        "<": lambda x, y: x < y,
        ">": lambda x, y: x > y,
        "<=": lambda x, y: x <= y,
        ">=": lambda x, y: x >= y
    }

    constraints = []

    for rule in rules:
        a = rule["a"]
        b = rule["b"]
        op = rule["operator"]

        if a not in domains or b not in domains:
            raise ValueError("Unknown variable")

        if a == b:
            raise ValueError("Choose different variables")

        if op not in operations:
            raise ValueError("Invalid operator")

        constraints.append((a, b, operations[op]))

    return CSP(
        list(domains), domains, constraints
    ).solve()


if __name__ == "__main__":
    import json

    print("ConstraintAI - Map Coloring Test")
    print(json.dumps(solve_map_coloring(), indent=4))
