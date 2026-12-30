/** The fields of a form that set something, those of one `name` where it is given. */
export const getSettingFields = (form: HTMLFormElement, name?: string): HTMLInputElement[] =>
  [...form.querySelectorAll("input")].filter((input) =>
    name === undefined ? input.name !== "" : input.name === name,
  );
