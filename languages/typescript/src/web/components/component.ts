import { DOMRenderer } from "../renderers/DOMRenderer.js";
import { createComponentElement } from "./bindings/createComponentElement.js";
import type { componentConfig } from "./componentConfig.js";
import { Registry } from "./registry.js";

/** The config's own template, or the one registered under its name; throws a RangeError when there is neither. */
const getTemplate = (config: componentConfig): HTMLTemplateElement => {
  const template =
    config.template === undefined
      ? Registry.lookup(config.name)
      : DOMRenderer.getTemplate(`<template>${config.template}</template>`);
  if (template === undefined || template === null) {
    throw new RangeError(`No template is registered as "${config.name}"`);
  }
  return template;
};

/** Defines a custom element from `config`: its template, its state and the directives that bind them. */
export const component = (config: componentConfig): void => {
  const localName =
    config.template === undefined ? Registry.getLocalName(config.name) : config.name;
  customElements.define(localName, createComponentElement(config, getTemplate(config)));
};
