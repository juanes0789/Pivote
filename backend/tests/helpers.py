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
