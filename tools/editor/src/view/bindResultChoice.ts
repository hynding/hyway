/**
 * Makes each button of `results` that controls a part of it show that part and hide the others.
 * `hearChoice` is told the id of what is shown.
 */
export function bindResultChoice(results: HTMLElement, hearChoice: (id: string) => void): void {
  const buttons = [...results.querySelectorAll("button[aria-pressed]")];
  const show = (id: string): void => {
    for (const button of buttons) {
      const controlled = button.getAttribute("aria-controls") ?? "";
      button.setAttribute("aria-pressed", String(controlled === id));
      document.getElementById(controlled)?.toggleAttribute("hidden", controlled !== id);
    }
    hearChoice(id);
  };
  for (const button of buttons) {
    button.addEventListener("click", () => {
      show(button.getAttribute("aria-controls") ?? "");
    });
  }
}
