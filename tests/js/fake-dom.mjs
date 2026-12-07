/**
 * A small fake DOM for the unit tests that run a browser script in a node:vm
 * sandbox and need more than a stub: a real tree (append, insert, remove,
 * replace), classes, attributes, listeners, and querySelector / closest for
 * simple selectors — a tag, `.class` (several), `[attr]` or `[attr="value"]`,
 * joined by a descendant space. Markup assigned to innerHTML is kept as a
 * string, with one child standing for it (ns.iconSvg reads `firstChild`).
 */

function compoundMatches(el, compound) {
  if (!el || !el.tagName) return false;
  const parts = compound.match(/(\[[^\]]+\]|\.[\w-]+|[\w-]+)/g) || [];
  return parts.every((part) => {
    if (part.startsWith('.')) return el.classList.contains(part.slice(1));
    if (part.startsWith('[')) {
      const [, name, value] = part.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/) || [];
      if (!name) return false;
      return value === undefined ? el.hasAttribute(name) : el.getAttribute(name) === value;
    }
    return el.tagName.toLowerCase() === part.toLowerCase();
  });
}

function matches(el, selector) {
  const compounds = selector.trim().split(/\s+/);
  if (!compoundMatches(el, compounds[compounds.length - 1])) return false;
  let node = el.parentNode;
  for (let i = compounds.length - 2; i >= 0; i--) {
    while (node && !compoundMatches(node, compounds[i])) node = node.parentNode;
    if (!node) return false;
    node = node.parentNode;
  }
  return true;
}

export function fakeDocument() {
  const document = { activeElement: null };

  class Element {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase();
      this.children = [];
      this.parentNode = null;
      this.attributes = {};
      this.style = {
        setProperty(name, value) { this[name] = String(value); },
        getPropertyValue(name) { return this[name] || ''; },
      };
      this.dataset = {};
      this.listeners = {};
      this.classes = new Set();
      this.textContent = '';
      this.hidden = false;
      this._html = '';
    }

    get className() { return [...this.classes].join(' '); }
    set className(value) { this.classes = new Set(String(value).split(/\s+/).filter(Boolean)); }
    get classList() {
      const classes = this.classes;
      return {
        add: (...names) => names.forEach((n) => classes.add(n)),
        remove: (...names) => names.forEach((n) => classes.delete(n)),
        toggle: (name, force) => {
          const on = force === undefined ? !classes.has(name) : !!force;
          if (on) classes.add(name); else classes.delete(name);
          return on;
        },
        contains: (name) => classes.has(name),
      };
    }

    get id() { return this.attributes.id || ''; }
    set id(value) { this.attributes.id = String(value); }
    get tabIndex() { return this.attributes.tabindex == null ? -1 : Number(this.attributes.tabindex); }
    set tabIndex(value) { this.attributes.tabindex = String(value); }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return name in this.attributes ? this.attributes[name] : null; }
    hasAttribute(name) { return name in this.attributes; }
    removeAttribute(name) { delete this.attributes[name]; }

    get innerHTML() { return this._html; }
    set innerHTML(value) {
      this._html = String(value);
      this.children.forEach((child) => { child.parentNode = null; });
      this.children = [];
      if (this._html) {
        const markup = new Element('markup');
        markup.outerHTML = this._html;
        this.appendChild(markup);
      }
    }

    get firstChild() { return this.children[0] || null; }
    get isConnected() { return true; }
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    insertBefore(child, before) {
      if (!before) return this.appendChild(child);
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.children.splice(this.children.indexOf(before), 0, child);
      return child;
    }
    removeChild(child) {
      this.children.splice(this.children.indexOf(child), 1);
      child.parentNode = null;
      return child;
    }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    replaceChildren(...nodes) {
      this.children.forEach((child) => { child.parentNode = null; });
      this.children = [];
      nodes.forEach((node) => this.appendChild(node));
    }
    replaceWith(node) {
      const parent = this.parentNode;
      if (!parent) return;
      parent.insertBefore(node, this);
      parent.removeChild(this);
    }

    addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
    removeEventListener(type, listener) {
      this.listeners[type] = (this.listeners[type] || []).filter((l) => l !== listener);
    }
    /** Fire `type` on this element; returns the event, to read defaultPrevented. */
    dispatch(type, init = {}) {
      const event = {
        type, target: this, currentTarget: this, defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...init,
      };
      (this.listeners[type] || []).forEach((listener) => listener(event));
      return event;
    }
    click() { this.dispatch('click'); }
    focus() { document.activeElement = this; }

    matches(selector) { return matches(this, selector); }
    closest(selector) {
      for (let node = this; node; node = node.parentNode) if (node.matches && node.matches(selector)) return node;
      return null;
    }
    querySelectorAll(selector) {
      const found = [];
      const walk = (node) => node.children.forEach((child) => {
        if (selector.split(',').some((s) => matches(child, s))) found.push(child);
        walk(child);
      });
      walk(this);
      return found;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  }

  Object.assign(document, {
    Element,
    readyState: 'complete',
    documentElement: new Element('html'),
    head: new Element('head'),
    body: new Element('body'),
    createElement: (tag) => new Element(tag),
    createTextNode: (text) => Object.assign(new Element('#text'), { textContent: text }),
    addEventListener() {},
    querySelectorAll: (selector) => document.body.querySelectorAll(selector),
    querySelector: (selector) => document.body.querySelector(selector),
  });
  document.documentElement.setAttribute('lang', 'en');
  document.documentElement.lang = 'en';
  return document;
}
