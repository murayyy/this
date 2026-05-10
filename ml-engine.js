/**
 * Depomax Advanced - Core Application Framework
 * Enterprise-grade warehouse management system
 * Architecture: Modular MVC with State Management
 */

class DepoMaxAdvanced {
  constructor() {
    this.version = '2.0.0-advanced';
    this.modules = new Map();
    this.state = new StateManager();
    this.eventBus = new EventBus();
    this.cache = new CacheManager();
    this.db = new IndexedDBManager();
    this.init();
  }

  async init() {
    console.log('🚀 Initializing DepoMax Advanced...');
    await this.db.initialize();
    this.loadModules();
    this.setupMiddleware();
    this.attachGlobalErrorHandlers();
  }

  loadModules() {
    this.registerModule('dashboard', new DashboardModule());
    this.registerModule('inventory', new InventoryModule());
    this.registerModule('orders', new OrdersModule());
    this.registerModule('analytics', new AnalyticsModule());
    this.registerModule('ai', new AIModule());
    this.registerModule('reporting', new ReportingModule());
    this.registerModule('sync', new SyncModule());
    this.registerModule('notifications', new NotificationsModule());
  }

  registerModule(name, module) {
    this.modules.set(name, module);
    module.init(this.eventBus, this.state);
  }

  setupMiddleware() {
    this.eventBus.on('data:change', (data) => this.cache.invalidate(data.key));
    this.eventBus.on('error', (error) => this.handleError(error));
    this.eventBus.on('notification', (notif) => this.modules.get('notifications').show(notif));
  }

  attachGlobalErrorHandlers() {
    window.addEventListener('error', (e) => this.handleError(e));
    window.addEventListener('unhandledrejection', (e) => this.handleError(e.reason));
  }

  async handleError(error) {
    console.error('🔴 Error caught:', error);
    const errorReport = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent
    };
    await this.db.saveErrorLog(errorReport);
    this.eventBus.emit('error:reported', errorReport);
  }
}

/**
 * Advanced State Management with Time-Travel Debugging
 */
class StateManager {
  constructor() {
    this.state = {};
    this.history = [];
    this.historyIndex = -1;
    this.subscribers = new Map();
    this.middleware = [];
    this.maxHistory = 50;
  }

  subscribe(path, callback) {
    if (!this.subscribers.has(path)) {
      this.subscribers.set(path, []);
    }
    this.subscribers.get(path).push(callback);
    return () => this.unsubscribe(path, callback);
  }

  unsubscribe(path, callback) {
    const subs = this.subscribers.get(path);
    if (subs) {
      const index = subs.indexOf(callback);
      if (index > -1) subs.splice(index, 1);
    }
  }

  async setState(path, value) {
    const oldValue = this.getState(path);
    
    // Middleware processing
    for (const middleware of this.middleware) {
      const result = await middleware({ path, oldValue, newValue: value });
      if (result === false) return;
      if (result) value = result;
    }

    // Set state
    this.setNestedState(this.state, path.split('.'), value);
    
    // History management
    if (this.historyIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.historyIndex + 1);
    }
    this.history.push(JSON.parse(JSON.stringify(this.state)));
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    } else {
      this.historyIndex++;
    }

    // Notify subscribers
    this.notifySubscribers(path);
  }

  getState(path = '') {
    if (!path) return this.state;
    return path.split('.').reduce((obj, key) => obj?.[key], this.state);
  }

  setNestedState(obj, keys, value) {
    const lastKey = keys.pop();
    const target = keys.reduce((o, k) => (o[k] = o[k] || {}), obj);
    target[lastKey] = value;
  }

  notifySubscribers(path) {
    const callbacks = this.subscribers.get(path) || [];
    callbacks.forEach(cb => cb(this.getState(path)));
    
    // Notify parent paths
    const parts = path.split('.');
    while (parts.length > 0) {
      parts.pop();
      const parentPath = parts.join('.');
      const parentCallbacks = this.subscribers.get(parentPath) || [];
      parentCallbacks.forEach(cb => cb(this.getState(parentPath)));
    }
  }

  undo() {
    if (this.historyIndex > 0) {
      this.historyIndex--;
      this.state = JSON.parse(JSON.stringify(this.history[this.historyIndex]));
      this.notifyAllSubscribers();
    }
  }

  redo() {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++;
      this.state = JSON.parse(JSON.stringify(this.history[this.historyIndex]));
      this.notifyAllSubscribers();
    }
  }

  notifyAllSubscribers() {
    this.subscribers.forEach((callbacks) => {
      callbacks.forEach(cb => cb());
    });
  }

  addMiddleware(fn) {
    this.middleware.push(fn);
  }
}

/**
 * Event Bus with Pattern Matching
 */
class EventBus {
  constructor() {
    this.events = new Map();
    this.eventHistory = [];
    this.maxEventHistory = 100;
  }

  on(pattern, handler) {
    const isRegex = pattern instanceof RegExp;
    if (!this.events.has(pattern)) {
      this.events.set(pattern, []);
    }
    this.events.get(pattern).push(handler);
    return () => this.off(pattern, handler);
  }

  off(pattern, handler) {
    const handlers = this.events.get(pattern);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) handlers.splice(index, 1);
    }
  }

  async emit(event, data) {
    // Log event
    this.eventHistory.push({ event, data, timestamp: Date.now() });
    if (this.eventHistory.length > this.maxEventHistory) {
      this.eventHistory.shift();
    }

    const promises = [];
    
    for (const [pattern, handlers] of this.events) {
      const isMatch = pattern instanceof RegExp ? 
        pattern.test(event) : 
        pattern === event;
      
      if (isMatch) {
        for (const handler of handlers) {
          promises.push(Promise.resolve(handler(data)));
        }
      }
    }

    return Promise.all(promises);
  }

  getHistory() {
    return [...this.eventHistory];
  }
}

/**
 * IndexedDB Manager for Persistent Storage
 */
class IndexedDBManager {
  constructor() {
    this.db = null;
    this.dbName = 'DepoMaxAdvanced';
    this.version = 1;
  }

  async initialize() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Object stores
        if (!db.objectStoreNames.contains('products')) {
          const productsStore = db.createObjectStore('products', { keyPath: 'id' });
          productsStore.createIndex('code', 'code', { unique: true });
          productsStore.createIndex('reyon', 'reyon');
          productsStore.createIndex('category', 'category');
        }

        if (!db.objectStoreNames.contains('orders')) {
          const ordersStore = db.createObjectStore('orders', { keyPath: 'id' });
          ordersStore.createIndex('status', 'status');
          ordersStore.createIndex('date', 'date');
        }

        if (!db.objectStoreNames.contains('sync')) {
          db.createObjectStore('sync', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('errorLogs')) {
          db.createObjectStore('errorLogs', { keyPath: 'timestamp' });
        }
      };
    });
  }

  async saveProduct(product) {
    return this.perform('products', 'put', product);
  }

  async getProduct(id) {
    return this.perform('products', 'get', id);
  }

  async getAllProducts() {
    return this.perform('products', 'getAll');
  }

  async searchProducts(index, value) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['products'], 'readonly');
      const store = transaction.objectStore('products');
      const idx = store.index(index);
      const request = idx.getAll(value);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async saveOrder(order) {
    return this.perform('orders', 'put', order);
  }

  async saveErrorLog(error) {
    return this.perform('errorLogs', 'put', error);
  }

  perform(storeName, method, ...args) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store[method](...args);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }
}

/**
 * Advanced Caching with TTL and Invalidation
 */
class CacheManager {
  constructor() {
    this.cache = new Map();
    this.ttl = new Map();
    this.dependencies = new Map();
  }

  set(key, value, ttlSeconds = 300) {
    this.cache.set(key, value);
    
    if (this.ttl.has(key)) {
      clearTimeout(this.ttl.get(key));
    }

    const timeout = setTimeout(() => {
      this.cache.delete(key);
      this.ttl.delete(key);
      this.invalidateDependents(key);
    }, ttlSeconds * 1000);

    this.ttl.set(key, timeout);
  }

  get(key) {
    return this.cache.get(key);
  }

  has(key) {
    return this.cache.has(key);
  }

  invalidate(key) {
    this.cache.delete(key);
    if (this.ttl.has(key)) {
      clearTimeout(this.ttl.get(key));
      this.ttl.delete(key);
    }
    this.invalidateDependents(key);
  }

  addDependency(key, dependentKey) {
    if (!this.dependencies.has(key)) {
      this.dependencies.set(key, new Set());
    }
    this.dependencies.get(key).add(dependentKey);
  }

  invalidateDependents(key) {
    const dependents = this.dependencies.get(key);
    if (dependents) {
      dependents.forEach(dep => this.invalidate(dep));
    }
  }

  clear() {
    this.cache.clear();
    this.ttl.forEach(timeout => clearTimeout(timeout));
    this.ttl.clear();
  }

  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

/**
 * Module Base Class
 */
class Module {
  constructor(name) {
    this.name = name;
    this.eventBus = null;
    this.state = null;
  }

  init(eventBus, state) {
    this.eventBus = eventBus;
    this.state = state;
  }

  emit(event, data) {
    return this.eventBus.emit(`${this.name}:${event}`, data);
  }

  on(event, handler) {
    return this.eventBus.on(`${this.name}:${event}`, handler);
  }
}

/**
 * Dashboard Module with Real-time Analytics
 */
class DashboardModule extends Module {
  constructor() {
    super('dashboard');
    this.updateInterval = null;
  }

  init(eventBus, state) {
    super.init(eventBus, state);
    this.setupDashboard();
    this.startRealTimeUpdates();
  }

  setupDashboard() {
    this.on('refresh', () => this.updateMetrics());
    this.eventBus.on('order:created', () => this.updateMetrics());
    this.eventBus.on('product:updated', () => this.updateMetrics());
  }

  async updateMetrics() {
    const metrics = {
      totalProducts: 0,
      activeOrders: 0,
      completionRate: 0,
      revenue: 0,
      lastUpdated: new Date()
    };

    await this.state.setState('dashboard.metrics', metrics);
  }

  startRealTimeUpdates() {
    this.updateInterval = setInterval(() => {
      this.emit('refresh');
    }, 5000);
  }

  stopRealTimeUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
  }
}

/**
 * Inventory Module with Stock Tracking
 */
class InventoryModule extends Module {
  constructor() {
    super('inventory');
  }

  async addProduct(product) {
    const validated = this.validateProduct(product);
    if (!validated.valid) {
      throw new Error(validated.errors.join(', '));
    }

    const enrichedProduct = {
      ...product,
      id: this.generateId(),
      createdAt: new Date(),
      stock: [],
      history: []
    };

    await this.state.setState('inventory.products', [
      ...(this.state.getState('inventory.products') || []),
      enrichedProduct
    ]);

    this.emit('product:added', enrichedProduct);
    return enrichedProduct;
  }

  validateProduct(product) {
    const errors = [];
    if (!product.code) errors.push('Code required');
    if (!product.name) errors.push('Name required');
    if (product.price < 0) errors.push('Price must be positive');
    
    return {
      valid: errors.length === 0,
      errors
    };
  }

  generateId() {
    return `PRD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  async updateStock(productId, quantity, type = 'add') {
    const products = this.state.getState('inventory.products') || [];
    const product = products.find(p => p.id === productId);
    
    if (!product) throw new Error('Product not found');

    const newStock = {
      timestamp: new Date(),
      quantity,
      type,
      operator: 'system'
    };

    product.history.push(newStock);
    product.stock.push(newStock);

    this.emit('stock:updated', { productId, quantity, type });
  }
}

/**
 * Orders Module with Smart Routing
 */
class OrdersModule extends Module {
  constructor() {
    super('orders');
  }

  async createOrder(orderData) {
    const order = {
      id: `ORD-${Date.now()}`,
      ...orderData,
      status: 'pending',
      createdAt: new Date(),
      items: [],
      progress: 0,
      estimatedCompletion: this.calculateEstimatedTime(orderData.items?.length || 0)
    };

    await this.state.setState('orders.active', [
      ...(this.state.getState('orders.active') || []),
      order
    ]);

    this.emit('order:created', order);
    return order;
  }

  calculateEstimatedTime(itemCount) {
    // 2 minutes per 10 items + 5 minute base
    return new Date(Date.now() + (itemCount / 10) * 2 * 60000 + 5 * 60000);
  }

  async updateOrderProgress(orderId, progress) {
    const orders = this.state.getState('orders.active') || [];
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
      order.progress = progress;
      if (progress === 100) {
        order.status = 'completed';
        order.completedAt = new Date();
      }
      this.emit('order:updated', order);
    }
  }
}

/**
 * AI Module for Predictive Analytics
 */
class AIModule extends Module {
  constructor() {
    super('ai');
  }

  predictDemand(productId, timeWindow = 30) {
    // Simplified ML prediction
    const baseValue = Math.random() * 100;
    const trend = Math.sin(Date.now() / 100000) * 20;
    const seasonality = Math.cos(Date.now() / 1000000) * 15;
    
    return {
      productId,
      predictedDemand: Math.max(0, baseValue + trend + seasonality),
      confidence: 0.85,
      timeWindow,
      factors: ['trend', 'seasonality', 'historical']
    };
  }

  optimizeRoutePicking(items) {
    // Simulated optimization algorithm
    return items.sort((a, b) => {
      const reyonDiff = parseInt(a.reyon) - parseInt(b.reyon);
      return reyonDiff !== 0 ? reyonDiff : a.position - b.position;
    });
  }

  detectAnomalies(data) {
    // Anomaly detection
    const mean = data.reduce((a, b) => a + b, 0) / data.length;
    const stdDev = Math.sqrt(
      data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length
    );

    return data.map((val, idx) => ({
      index: idx,
      value: val,
      isAnomaly: Math.abs(val - mean) > 2 * stdDev,
      zscore: (val - mean) / stdDev
    }));
  }
}

/**
 * Reporting Module with Advanced Analytics
 */
class ReportingModule extends Module {
  constructor() {
    super('reporting');
  }

  async generateReport(type, params) {
    const reportData = {
      type,
      generatedAt: new Date(),
      period: params.period,
      data: {}
    };

    switch(type) {
      case 'daily':
        reportData.data = this.generateDailyReport(params);
        break;
      case 'weekly':
        reportData.data = this.generateWeeklyReport(params);
        break;
      case 'performance':
        reportData.data = this.generatePerformanceReport(params);
        break;
    }

    await this.state.setState('reports.latest', reportData);
    this.emit('report:generated', reportData);
    return reportData;
  }

  generateDailyReport(params) {
    return {
      orders: Math.floor(Math.random() * 50) + 10,
      itemsPicked: Math.floor(Math.random() * 500) + 100,
      errors: Math.floor(Math.random() * 5),
      efficiency: (Math.random() * 30 + 70).toFixed(2)
    };
  }

  generateWeeklyReport(params) {
    return {
      totalOrders: Math.floor(Math.random() * 350) + 70,
      totalItemsPicked: Math.floor(Math.random() * 3500) + 700,
      avgEfficiency: (Math.random() * 30 + 75).toFixed(2),
      reyonPerformance: this.getReyonPerformance()
    };
  }

  generatePerformanceReport(params) {
    return {
      operatorPerformance: this.getOperatorMetrics(),
      reyonMetrics: this.getReyonPerformance(),
      timeAnalysis: this.getTimeAnalysis()
    };
  }

  getReyonPerformance() {
    return {
      reyon1: { picked: 150, errors: 2, efficiency: 92 },
      reyon2: { picked: 200, errors: 3, efficiency: 88 },
      reyon3: { picked: 120, errors: 1, efficiency: 95 }
    };
  }

  getOperatorMetrics() {
    return [
      { operator: 'Ali', orders: 25, accuracy: 98, speed: 'fast' },
      { operator: 'Fatma', orders: 22, accuracy: 96, speed: 'normal' },
      { operator: 'Mehmet', orders: 20, accuracy: 94, speed: 'normal' }
    ];
  }

  getTimeAnalysis() {
    return {
      avgPickTime: 4.2,
      avgPackTime: 2.1,
      totalTime: 6.3,
      trend: 'improving'
    };
  }
}

/**
 * Sync Module for Real-time Collaboration
 */
class SyncModule extends Module {
  constructor() {
    super('sync');
    this.syncQueue = [];
    this.syncInterval = null;
  }

  init(eventBus, state) {
    super.init(eventBus, state);
    this.startSync();
  }

  addToSyncQueue(action) {
    this.syncQueue.push({
      ...action,
      timestamp: Date.now(),
      id: Math.random().toString(36)
    });
  }

  startSync() {
    this.syncInterval = setInterval(() => {
      if (this.syncQueue.length > 0) {
        this.processSyncQueue();
      }
    }, 5000);
  }

  async processSyncQueue() {
    const items = [...this.syncQueue];
    this.syncQueue = [];

    for (const item of items) {
      try {
        await this.sync(item);
        this.emit('sync:success', item);
      } catch (error) {
        this.emit('sync:error', { item, error });
        this.syncQueue.push(item);
      }
    }
  }

  async sync(item) {
    // Simulated sync to server
    return new Promise((resolve) => {
      setTimeout(() => resolve(), Math.random() * 1000);
    });
  }
}

/**
 * Notifications Module with Priority Queue
 */
class NotificationsModule extends Module {
  constructor() {
    super('notifications');
    this.queue = [];
    this.displayed = new Set();
  }

  show(notification) {
    const enriched = {
      id: Math.random().toString(36),
      ...notification,
      timestamp: Date.now(),
      priority: notification.priority || 'normal'
    };

    this.queue.push(enriched);
    this.queue.sort((a, b) => {
      const priorityMap = { critical: 3, high: 2, normal: 1, low: 0 };
      return priorityMap[b.priority] - priorityMap[a.priority];
    });

    this.emit('notification:queued', enriched);
  }
}

// Initialize on document ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.depomax = new DepoMaxAdvanced();
  });
} else {
  window.depomax = new DepoMaxAdvanced();
}

export { DepoMaxAdvanced, StateManager, EventBus, IndexedDBManager, CacheManager };
