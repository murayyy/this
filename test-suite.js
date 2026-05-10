/**
 * Advanced Reactive UI Framework
 * Features: Virtual DOM, Component System, Reactive Props
 */

class VirtualNode {
  constructor(type, props = {}, children = []) {
    this.type = type;
    this.props = props;
    this.children = Array.isArray(children) ? children : [children];
    this.key = props.key;
  }
}

class Component {
  constructor(props = {}) {
    this.props = props;
    this.state = {};
    this.watchers = new Map();
    this.computed = new Map();
    this.hooks = {
      before: [],
      after: [],
      updated: [],
      destroyed: []
    };
  }

  setState(key, value) {
    const oldValue = this.state[key];
    this.state[key] = value;
    this.notifyWatchers(key, oldValue, value);
    this.triggerComputed();
    this.hooks.updated.forEach(hook => hook());
  }

  watch(key, callback) {
    if (!this.watchers.has(key)) {
      this.watchers.set(key, []);
    }
    this.watchers.get(key).push(callback);
  }

  computed(key, computeFn) {
    this.computed.set(key, computeFn);
  }

  notifyWatchers(key, oldValue, newValue) {
    const watchers = this.watchers.get(key) || [];
    watchers.forEach(callback => callback(newValue, oldValue));
  }

  triggerComputed() {
    this.computed.forEach((fn, key) => {
      this.state[key] = fn();
    });
  }

  beforeCreate(fn) {
    this.hooks.before.push(fn);
  }

  afterCreate(fn) {
    this.hooks.after.push(fn);
  }

  onUpdated(fn) {
    this.hooks.updated.push(fn);
  }

  onDestroyed(fn) {
    this.hooks.destroyed.push(fn);
  }

  render() {
    throw new Error('render() must be implemented');
  }
}

class DOMRenderer {
  constructor() {
    this.domTree = new Map();
    this.componentTree = new Map();
  }

  render(vnode, container) {
    const domNode = this.createDOMNode(vnode);
    if (typeof container === 'string') {
      document.querySelector(container).appendChild(domNode);
    } else {
      container.appendChild(domNode);
    }
    this.domTree.set(vnode.key || container, domNode);
    return domNode;
  }

  createDOMNode(vnode) {
    if (typeof vnode === 'string' || typeof vnode === 'number') {
      return document.createTextNode(vnode);
    }

    if (vnode instanceof Component) {
      vnode.hooks.before.forEach(fn => fn());
      const rendered = vnode.render();
      vnode.hooks.after.forEach(fn => fn());
      return this.createDOMNode(rendered);
    }

    if (!(vnode instanceof VirtualNode)) {
      return document.createTextNode(String(vnode));
    }

    const element = document.createElement(vnode.type);

    // Set props
    Object.entries(vnode.props || {}).forEach(([key, value]) => {
      if (key.startsWith('on')) {
        const eventName = key.substring(2).toLowerCase();
        element.addEventListener(eventName, value);
      } else if (key !== 'key' && key !== 'ref') {
        element.setAttribute(key, value);
      }
    });

    // Add children
    vnode.children.forEach(child => {
      if (child != null) {
        element.appendChild(this.createDOMNode(child));
      }
    });

    return element;
  }

  patch(oldVnode, newVnode) {
    if (!oldVnode) {
      return this.render(newVnode, document.body);
    }

    if (typeof oldVnode === 'string' || typeof newVnode === 'string') {
      if (oldVnode !== newVnode) {
        const parent = oldVnode.parentNode;
        parent.replaceChild(this.createDOMNode(newVnode), oldVnode);
      }
      return;
    }

    if (oldVnode.type !== newVnode.type) {
      oldVnode.parentNode.replaceChild(
        this.createDOMNode(newVnode),
        oldVnode
      );
      return;
    }

    // Update props
    this.updateProps(oldVnode, newVnode);

    // Patch children
    this.patchChildren(oldVnode, newVnode);
  }

  updateProps(domElement, vnode) {
    Object.entries(vnode.props || {}).forEach(([key, value]) => {
      if (!key.startsWith('on') && key !== 'key' && key !== 'ref') {
        if (value === null || value === undefined) {
          domElement.removeAttribute(key);
        } else {
          domElement.setAttribute(key, value);
        }
      }
    });
  }

  patchChildren(parentDOM, newVnode) {
    const oldChildren = Array.from(parentDOM.childNodes);
    const newChildren = newVnode.children;

    const maxLength = Math.max(oldChildren.length, newChildren.length);

    for (let i = 0; i < maxLength; i++) {
      if (i >= newChildren.length) {
        oldChildren[i]?.remove();
      } else if (i >= oldChildren.length) {
        parentDOM.appendChild(this.createDOMNode(newChildren[i]));
      } else {
        this.patch(oldChildren[i], newChildren[i]);
      }
    }
  }
}

/**
 * Advanced Data Binding with Proxy
 */
class ReactiveData {
  constructor(target = {}) {
    this.target = target;
    this.watchers = new Map();
    this.computedValues = new Map();

    return this.createProxy(target);
  }

  createProxy(target, path = '') {
    return new Proxy(target, {
      get: (obj, prop) => {
        const value = obj[prop];
        if (value && typeof value === 'object') {
          return this.createProxy(value, `${path}.${prop}`);
        }
        return value;
      },
      set: (obj, prop, value) => {
        const fullPath = path ? `${path}.${prop}` : prop;
        const oldValue = obj[prop];

        if (oldValue === value) return true;

        obj[prop] = value;
        this.notifyWatchers(fullPath, oldValue, value);

        return true;
      }
    });
  }

  watch(path, callback) {
    if (!this.watchers.has(path)) {
      this.watchers.set(path, []);
    }
    this.watchers.get(path).push(callback);
  }

  notifyWatchers(path, oldValue, newValue) {
    const callbacks = this.watchers.get(path) || [];
    callbacks.forEach(cb => cb(newValue, oldValue));

    // Notify parent paths
    const parts = path.split('.');
    while (parts.length > 1) {
      parts.pop();
      const parentPath = parts.join('.');
      const parentCallbacks = this.watchers.get(parentPath) || [];
      parentCallbacks.forEach(cb => cb());
    }
  }
}

/**
 * Component Library
 */

class DataTable extends Component {
  constructor(props) {
    super(props);
    this.state = {
      sortBy: props.sortBy || null,
      sortDirection: 'asc',
      filterBy: {},
      currentPage: 1,
      pageSize: props.pageSize || 10
    };

    this.computed('paginatedData', () => {
      const filtered = this.filterData();
      const sorted = this.sortData(filtered);
      const start = (this.state.currentPage - 1) * this.state.pageSize;
      return sorted.slice(start, start + this.state.pageSize);
    });

    this.computed('totalPages', () => {
      return Math.ceil(this.filterData().length / this.state.pageSize);
    });
  }

  filterData() {
    return (this.props.data || []).filter(row => {
      return Object.entries(this.state.filterBy).every(([key, value]) => {
        return String(row[key]).toLowerCase().includes(String(value).toLowerCase());
      });
    });
  }

  sortData(data) {
    if (!this.state.sortBy) return data;

    return [...data].sort((a, b) => {
      const aVal = a[this.state.sortBy];
      const bVal = b[this.state.sortBy];
      const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return this.state.sortDirection === 'asc' ? comparison : -comparison;
    });
  }

  sort(column) {
    if (this.state.sortBy === column) {
      this.setState('sortDirection', 
        this.state.sortDirection === 'asc' ? 'desc' : 'asc'
      );
    } else {
      this.setState('sortBy', column);
      this.setState('sortDirection', 'asc');
    }
  }

  filter(column, value) {
    this.state.filterBy[column] = value;
    this.setState('filterBy', { ...this.state.filterBy });
    this.setState('currentPage', 1);
  }

  goToPage(page) {
    this.setState('currentPage', Math.min(page, this.state.computed.get('totalPages')));
  }

  render() {
    return new VirtualNode('div', { class: 'data-table' }, [
      this.renderControls(),
      this.renderTable(),
      this.renderPagination()
    ]);
  }

  renderControls() {
    return new VirtualNode('div', { class: 'table-controls' }, [
      new VirtualNode('input', { 
        type: 'text',
        placeholder: 'Search...',
        onInput: (e) => this.filter(this.props.searchField || 'name', e.target.value)
      })
    ]);
  }

  renderTable() {
    const headers = this.props.columns || [];
    const rows = this.state.computed.get('paginatedData') || [];

    return new VirtualNode('table', { class: 'data-table-content' }, [
      new VirtualNode('thead', {}, [
        new VirtualNode('tr', {}, headers.map(col =>
          new VirtualNode('th', { 
            onClick: () => this.sort(col.key),
            class: 'sortable'
          }, col.label)
        ))
      ]),
      new VirtualNode('tbody', {}, rows.map(row =>
        new VirtualNode('tr', {}, headers.map(col =>
          new VirtualNode('td', {}, row[col.key])
        ))
      ))
    ]);
  }

  renderPagination() {
    const totalPages = this.state.computed.get('totalPages');
    return new VirtualNode('div', { class: 'pagination' }, [
      new VirtualNode('button', { 
        onClick: () => this.goToPage(this.state.currentPage - 1),
        disabled: this.state.currentPage === 1
      }, 'Previous'),
      new VirtualNode('span', {}, `Page ${this.state.currentPage} / ${totalPages}`),
      new VirtualNode('button', { 
        onClick: () => this.goToPage(this.state.currentPage + 1),
        disabled: this.state.currentPage === totalPages
      }, 'Next')
    ]);
  }
}

class Chart extends Component {
  constructor(props) {
    super(props);
    this.canvasRef = null;
  }

  render() {
    return new VirtualNode('canvas', {
      ref: (el) => this.canvasRef = el,
      width: this.props.width || 400,
      height: this.props.height || 300
    });
  }

  afterCreate() {
    this.drawChart();
  }

  drawChart() {
    if (!this.canvasRef) return;

    const ctx = this.canvasRef.getContext('2d');
    const data = this.props.data || [];
    
    // Simple line chart implementation
    const padding = 40;
    const chartWidth = this.canvasRef.width - 2 * padding;
    const chartHeight = this.canvasRef.height - 2 * padding;

    const maxValue = Math.max(...data);
    const points = data.map((val, idx) => ({
      x: padding + (idx / (data.length - 1)) * chartWidth,
      y: padding + chartHeight - (val / maxValue) * chartHeight
    }));

    // Draw grid
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 10; i++) {
      const y = padding + (i / 10) * chartHeight;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(padding + chartWidth, y);
      ctx.stroke();
    }

    // Draw line
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach(point => ctx.lineTo(point.x, point.y));
    ctx.stroke();

    // Draw points
    ctx.fillStyle = '#2563eb';
    points.forEach(point => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

class Form extends Component {
  constructor(props) {
    super(props);
    this.state = {
      fields: props.fields || {},
      errors: {},
      touched: {}
    };
  }

  setFieldValue(fieldName, value) {
    this.state.fields[fieldName] = value;
    this.setState('fields', { ...this.state.fields });
    this.validateField(fieldName);
  }

  validateField(fieldName) {
    const field = this.props.schema[fieldName];
    const value = this.state.fields[fieldName];
    const errors = [];

    if (field.required && !value) {
      errors.push(`${field.label} is required`);
    }

    if (field.validation) {
      const validationError = field.validation(value);
      if (validationError) errors.push(validationError);
    }

    this.state.errors[fieldName] = errors;
    this.setState('errors', { ...this.state.errors });
  }

  submit() {
    Object.keys(this.props.schema).forEach(key => {
      this.validateField(key);
    });

    if (Object.values(this.state.errors).every(e => e.length === 0)) {
      this.props.onSubmit?.(this.state.fields);
    }
  }

  render() {
    return new VirtualNode('form', { class: 'form' }, [
      ...Object.entries(this.props.schema).map(([key, field]) =>
        new VirtualNode('div', { class: 'form-group' }, [
          new VirtualNode('label', {}, field.label),
          new VirtualNode(field.type, {
            name: key,
            value: this.state.fields[key] || '',
            onChange: (e) => this.setFieldValue(key, e.target.value),
            onBlur: () => {
              this.state.touched[key] = true;
              this.setState('touched', { ...this.state.touched });
            }
          }),
          ...this.state.errors[key]?.map(error =>
            new VirtualNode('span', { class: 'error' }, error)
          ) || []
        ])
      ),
      new VirtualNode('button', {
        type: 'button',
        onClick: () => this.submit()
      }, 'Submit')
    ]);
  }
}

export { VirtualNode, Component, DOMRenderer, ReactiveData, DataTable, Chart, Form };
