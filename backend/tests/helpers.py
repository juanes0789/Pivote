from app.domain.problem import ConstraintIn, ProblemIn


def make_problem(sense, objective, constraints) -> ProblemIn:
    """constraints: lista de (coeficientes, relación, lado derecho) con números como texto o int."""
    return ProblemIn(
        sense=sense,
        objective=[str(c) for c in objective],
        constraints=[
            ConstraintIn(coefficients=[str(a) for a in coefs], relation=rel, rhs=str(rhs))
            for coefs, rel, rhs in constraints
        ],
    )


P2 = make_problem(
    "min",
    [4, 1],
    [([3, 1], "=", 3), ([4, 3], ">=", 6), ([-1, -2], ">=", -4)],
)

P1 = make_problem("max", [50, 80], [([2, 1], "<=", 100), ([1, 3], "<=", 90), ([0, 1], "<=", 40)])
P3 = make_problem(
    "max",
    [3, 2, 5],
    [([1, 2, 1], "<=", 430), ([3, 0, 2], "<=", 460), ([1, 4, 0], "<=", 420)],
)
P4 = make_problem("max", [1, 1], [([1, 1], "<=", 2), ([1, 1], ">=", 5)])
P5 = make_problem("max", [1, 1], [([1, -1], "<=", 1), ([-1, 1], "<=", 2)])
P6 = make_problem("max", [2, 4], [([1, 2], "<=", 5), ([1, 1], "<=", 4)])
P7 = make_problem("max", [3, 9], [([1, 4], "<=", 8), ([1, 2], "<=", 4)])


def standard(p):
    from app.domain.problem import parse_problem
    from app.standardize.standard_form import to_standard_form

    return to_standard_form(parse_problem(p))
