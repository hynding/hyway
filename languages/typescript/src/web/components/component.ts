import { DOMRenderer } from "../renderers/DOMRenderer.js";
import { createComponentElement } from "./bindings/createComponentElement.js";
import type { ComponentConfig } from "./ComponentConfig.js";
import { getLocalName } from "./getLocalName.js";
import { getRegisteredTemplate } from "./getRegisteredTemplate.js";

/** The config's own template, or the one registered under its name; throws a RangeError when there is neither. */
const getTemplate = (config: ComponentConfig): HTMLTemplateElement => {
  const template =
    config.template === undefined
      ? getRegisteredTemplate(config.name)
      : DOMRenderer.getTemplate(`<template>${config.template}</template>`);
  if (template === null) {
    throw new RangeError(`No template is registered as "${config.name}"`);
  }
  return template;
};

/** Defines a custom element from `config`: its template, its state and the directives that bind them. */
export const component = (config: ComponentConfig): void => {
  const localName = config.template === undefined ? getLocalName(config.name) : config.name;
  customElements.define(localName, createComponentElement(config, getTemplate(config)));
};
