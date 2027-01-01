mod descent_problem;
mod descent_result;
mod gradient_descent;
mod gradient_descent_options;
mod motion;
mod stochastic_descent_options;
mod stochastic_descent_problem;
mod stochastic_gradient_descent;

pub use descent_problem::DescentProblem;
pub use descent_result::DescentResult;
pub use gradient_descent::gradient_descent;
pub use gradient_descent_options::GradientDescentOptions;
pub use stochastic_descent_options::StochasticDescentOptions;
pub use stochastic_descent_problem::StochasticDescentProblem;
pub use stochastic_gradient_descent::stochastic_gradient_descent;
