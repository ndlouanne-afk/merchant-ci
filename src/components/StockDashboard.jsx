import React, { useState, useEffect, useCallback } from "react";
import { NouchiTerms, formatCurrencyFCFA, formatNumberCI } from "../modules/stock/nouchi";
import { createStockApp } from "../modules/stock";

export function StockDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "",
    purchasePrice: "",
    salePrice: "",
    stock: "",
    minStock: "5",
    unit: "pièce",
    description: "",
  });
  const [categories, setCategories] = useState([]);
  const [toast, setToast] = useState(null);

  const tenantId = (typeof localStorage !== "undefined" && localStorage.getItem("merchant_tenant")) || "default";
  const stockApp = createStockApp(tenantId);
  const { stockService, events } = stockApp;

  useEffect(() => {
    loadDashboardStats();

    const alertHandler = (alert: any) => {
      setAlerts((prev) => {
        const existing = prev.find((a) => a.id === alert.id);
        if (existing) {
          return prev.map((a) => (a.id === alert.id ? alert : a));
        }
        return [alert, ...prev];
      });
      showSuccess(NouchiTerms.nouchi.alertAcknowledged);
    };

    const movementHandler = (movement: any) => {
      setMovements((prev) => [movement, ...prev.slice(0, 9)]);
    };

    const lowStockHandler = (product: any) => {
      console.log("Low stock alert:", product);
    };

    events.on("stock:alert", alertHandler);
    events.on("stock:movement", movementHandler);
    events.on("stock:low_stock", lowStockHandler);

    return () => {
      events.off("stock:alert", alertHandler);
      events.off("stock:movement", movementHandler);
      events.off("stock:low_stock", lowStockHandler);
    };
  }, [stockService, events]);

  const loadDashboardStats = useCallback(async () => {
    setLoading(true);
    try {
      const dashboardStats = await stockService.getDashboardStats();
      setStats(dashboardStats);
    } catch (error) {
      console.error("Erreur chargement stats tableau de bord:", error);
    } finally {
      setLoading(false);
    }
  }, [stockService]);

  const showSuccess = (msg) => {
    setToast({ type: "success", message: msg });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    const product = {
      id: Date.now().toString(),
      ...newProduct,
      purchasePrice: parseInt(newProduct.purchasePrice),
      salePrice: parseInt(newProduct.salePrice),
      stock: parseInt(newProduct.stock),
      minStock: parseInt(newProduct.minStock),
    };
    setProducts([...products, product]);
    setShowAddProduct(false);
    setNewProduct({ name: "", category: "", purchasePrice: "", salePrice: "", stock: "", minStock: "5", unit: "pièce", description: "" });
    showSuccess(NouchiTerms.nouchi.productAdded);
  };

  const handleMovement = (productId: string, type: string, quantity: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    stockService.recordMovement(productId, type, quantity, type === "entree" ? "Entrée manuelle" : "Sortie manuelle").then(() => {
      loadDashboardStats();
      showSuccess(type === "entree" ? "Entrée enregistrée!" : "Sortie enregistrée!");
    }).catch(() => {
      showSuccess("Stock insuffisant!");
    });
  };

  const handleAcknowledge = (alertId: string) => {
    setAlerts(alerts.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)));
    showSuccess(NouchiTerms.nouchi.alertAcknowledged);
  };

  const getStockStatus = (product) => {
    if (product.stock <= 0) return { label: "Rupture", class: "rupture", nouchi: "Y'a plus rien!" };
    if (product.stock <= product.minStock * 0.5) return { label: "Critique", class: "critical", nouchi: "Ça chauffe grave!" };
    if (product.stock <= product.minStock) return { label: "Bas", class: "warning", nouchi: "Ça sent le roussi" };
    if (product.stock <= product.minStock * 1.5) return { label: "Surveiller", class: "info", nouchi: "Garde l'œil ouvert" };
    return { label: "OK", class: "ok", nouchi: "C'est bon chef!" };
  };

  const getAlertClass = (level) => {
    switch (level) {
      case "rupture": return "rupture";
      case "critical": return "critical";
      case "warning": return "warning";
      default: return "info";
    }
  };

  useEffect(() => {
    const allCategories = [...new Set(products.map(p => p.category))];
    setCategories(allCategories);
  }, [products]);

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const statsFromState = stats || {
    totalProducts: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    stockValue: 0,
    recentAlerts: [],
    recentMovements: [],
  };

  const lowStockCount = statsFromState.lowStockCount || 0;
  const outOfStockCount = statsFromState.outOfStockCount || 0;
  const stockValue = statsFromState.stockValue || 0;

  if (loading) {
    return <div className="stock-loading">Chargement...</div>;
  }

  return (
    <div className="stock-dashboard">
      <header className="stock-header">
        <div className="stock-header-content">
          <h1>{NouchiTerms.stock.title}</h1>
          <p className="stock-subtitle">{NouchiTerms.stock.subtitle}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddProduct(true)}>
          + {NouchiTerms.stock.product}
        </button>
      </header>

      {toast && (
        <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>
          {toast.message}
        </div>
      )}

      <nav className="stock-tabs">
        <button className={activeTab === "dashboard" ? "active" : ""} onClick={() => setActiveTab("dashboard")}>
          {NouchiTerms.dashboard.title}
        </button>
        <button className={activeTab === "products" ? "active" : ""} onClick={() => setActiveTab("products")}>
          {NouchiTerms.stock.products} <span className="badge">{products.length}</span>
        </button>
        <button className={activeTab === "alerts" ? "active" : ""} onClick={() => setActiveTab("alerts")}>
          {NouchiTerms.alerts.title} <span className={`badge badge-${alerts.filter((a) => !a.acknowledged).length > 0 ? "danger" : "success"}`}>{alerts.filter((a) => !a.acknowledged).length}</span>
        </button>
        <button className={activeTab === "movements" ? "active" : ""} onClick={() => setActiveTab("movements")}>
          {NouchiTerms.movements.title}
        </button>
      </nav>

      {activeTab === "dashboard" && (
        <div className="stock-tab-content">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📦</div>
              <div className="stat-info">
                <span className="stat-value">{statsFromState.totalProducts}</span>
                <span className="stat-label">{NouchiTerms.dashboard.totalProducts}</span>
              </div>
            </div>
            <div className="stat-card warning">
              <div className="stat-icon">⚠️</div>
              <div className="stat-info">
                <span className="stat-value">{lowStockCount}</span>
                <span className="stat-label">{NouchiTerms.dashboard.lowStockCount}</span>
              </div>
            </div>
            <div className="stat-card danger">
              <div className="stat-icon">🚨</div>
              <div className="stat-info">
                <span className="stat-value">{outOfStockCount}</span>
                <span className="stat-label">{NouchiTerms.dashboard.outOfStockCount}</span>
              </div>
            </div>
            <div className="stat-card success">
              <div className="stat-icon">💰</div>
              <div className="stat-info">
                <span className="stat-value">{formatCurrencyFCFA(stockValue)}</span>
                <span className="stat-label">{NouchiTerms.dashboard.stockValue}</span>
              </div>
            </div>
          </div>

          <div className="dashboard-sections">
            <section className="dashboard-section">
              <h3>{NouchiTerms.dashboard.lowStockProducts}</h3>
              <div className="product-list compact">
                {products.filter(p => p.stock > 0 && p.stock <= p.minStock).map(p => {
                  const status = getStockStatus(p);
                  return (
                    <div key={p.id} className={`product-row ${status.class}`}>
                      <div className="product-info">
                        <span className="product-name">{p.name}</span>
                        <span className="product-category">{p.category}</span>
                      </div>
                      <div className="product-stock">
                        <span className="stock-value">{p.stock} / {p.minStock}</span>
                        <span className={`stock-status ${status.class}`}>{status.nouchi}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="dashboard-section">
              <h3>{NouchiTerms.dashboard.outOfStockProducts}</h3>
              <div className="product-list compact">
                {products.filter(p => p.stock <= 0).map(p => (
                  <div key={p.id} className="product-row rupture">
                    <div className="product-info">
                      <span className="product-name">{p.name}</span>
                      <span className="product-category">{p.category}</span>
                    </div>
                    <div className="product-stock">
                      <span className="stock-value">0 / {p.minStock}</span>
                      <span className="stock-status rupture">RUPTURE TOTALE!</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="dashboard-section">
              <h3>{NouchiTerms.dashboard.recentMovements}</h3>
              <div className="movement-list">
                {statsFromState.recentMovements.slice(0, 5).map((m) => (
                  <div key={m.id} className="movement-item">
                    <span className={`movement-type ${m.type}`}>
                      {NouchiTerms.movements.nouchiTypes[m.type] || m.type}
                    </span>
                    <span className="movement-product">{m.productName}</span>
                    <span className="movement-qty">{m.quantity} {m.type === "entree" ? "+" : "-"}</span>
                    <span className="movement-date">{new Date(m.date).toLocaleDateString("fr-CI")}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === "products" && (
        <div className="stock-tab-content">
          <div className="products-toolbar">
            <input
              type="text"
              placeholder={NouchiTerms.stock.search}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="category-filter">
              <option value="all">{NouchiTerms.stock.allCategories}</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="products-table">
            <table>
              <thead>
                <tr>
                  <th>{NouchiTerms.stock.product}</th>
                  <th>{NouchiTerms.stock.category}</th>
                  <th>{NouchiTerms.stock.purchasePrice}</th>
                  <th>{NouchiTerms.stock.salePrice}</th>
                  <th>{NouchiTerms.stock.currentStock}</th>
                  <th>{NouchiTerms.stock.minStock}</th>
                  <th>Statut</th>
                  <th>{NouchiTerms.stock.actions}</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(p => {
                  const status = getStockStatus(p);
                  return (
                    <tr key={p.id} className={status.class}>
                      <td>{p.name}</td>
                      <td>{p.category}</td>
                      <td>{formatCurrencyFCFA(p.purchasePrice)}</td>
                      <td>{formatCurrencyFCFA(p.salePrice)}</td>
                      <td><strong>{formatNumberCI(p.stock)}</strong> {p.unit}</td>
                      <td>{formatNumberCI(p.minStock)}</td>
                      <td><span className={`status-badge ${status.class}`}>{status.nouchi}</span></td>
                      <td>
                        <div className="action-buttons">
                          <button className="btn-icon" onClick={() => handleMovement(p.id, "entree", 1)} title="Ajouter 1">➕</button>
                          <button className="btn-icon" onClick={() => handleMovement(p.id, "entree", 10)} title="Ajouter 10">➕10</button>
                          <button className="btn-icon" onClick={() => handleMovement(p.id, "sortie", 1)} title="Retirer 1">➖</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "alerts" && (
        <div className="stock-tab-content">
          <div className="alerts-list">
            {alerts.filter((a) => !a.acknowledged).map((a) => (
              <div key={a.id} className={`alert-card ${getAlertClass(a.level)}`}>
                <div className="alert-header">
                  <span className="alert-level">{NouchiTerms.alerts.level[a.level]}</span>
                  <span className="alert-product">{a.productName}</span>
                </div>
                <div className="alert-message">{a.message}</div>
                <div className="alert-nouchi">"{a.messageNouchi || NouchiTerms.alerts.nouchiMessages[a.level]}"</div>
                <div className="alert-stock">Stock: {a.currentStock} / Min: {a.minStock}</div>
                <button className="btn btn-sm" onClick={() => handleAcknowledge(a.id)}>
                  {NouchiTerms.alerts.acknowledge}
                </button>
              </div>
            ))}
            {alerts.filter((a) => a.acknowledged).map((a) => (
              <div key={a.id} className="alert-card acknowledged">
                <div className="alert-header">
                  <span className="alert-level acknowledged">{NouchiTerms.alerts.acknowledged}</span>
                  <span className="alert-product">{a.productName}</span>
                </div>
                <div className="alert-message">{a.message}</div>
                <div className="alert-nouchi">"{NouchiTerms.alerts.nouchiMessages[a.level]}"</div>
              </div>
            ))}
            {alerts.filter((a) => !a.acknowledged).length === 0 && (
              <div className="no-alerts">
                <span className="no-alerts-icon">✅</span>
                <p>{NouchiTerms.alerts.noAlerts}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "movements" && (
        <div className="stock-tab-content">
          <div className="movements-table">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>{NouchiTerms.stock.type}</th>
                  <th>{NouchiTerms.stock.product}</th>
                  <th>Quantité</th>
                  <th>Raison</th>
                </tr>
              </thead>
              <tbody>
                {statsFromState.recentMovements.map((m) => (
                  <tr key={m.id}>
                    <td>{new Date(m.date).toLocaleDateString("fr-CI")}</td>
                    <td><span className={`movement-badge ${m.type}`}>{NouchiTerms.movements.nouchiTypes[m.type]}</span></td>
                    <td>{m.productName}</td>
                    <td className={m.type === "entree" ? "positive" : "negative"}>
                      {m.type === "entree" ? "+" : "-"}{formatNumberCI(m.quantity)}
                    </td>
                    <td>{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showAddProduct && (
        <div className="modal-overlay" onClick={() => setShowAddProduct(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{NouchiTerms.stock.addProduct}</h3>
            <form onSubmit={handleAddProduct}>
              <div className="form-group">
                <label>{NouchiTerms.stock.name}</label>
                <input type="text" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>{NouchiTerms.stock.category}</label>
                <select value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})} required>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  <option value="Nouvelle">{NouchiTerms.stock.category} +</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>{NouchiTerms.stock.purchasePrice}</label>
                  <input type="number" value={newProduct.purchasePrice} onChange={e => setNewProduct({...newProduct, purchasePrice: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label>{NouchiTerms.stock.salePrice}</label>
                  <input type="number" value={newProduct.salePrice} onChange={e => setNewProduct({...newProduct, salePrice: e.target.value})} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>{NouchiTerms.stock.currentStock}</label>
                  <input type="number" value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: e.target.value})} required />
                </div>
                <div className="form-group">
                  <label>{NouchiTerms.stock.minStock}</label>
                  <input type="number" value={newProduct.minStock} onChange={e => setNewProduct({...newProduct, minStock: e.target.value})} />
                </div>
              </div>
              <div className="form-group">
                <label>{NouchiTerms.stock.unit}</label>
                <input type="text" value={newProduct.unit} onChange={e => setNewProduct({...newProduct, unit: e.target.value})} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddProduct(false)}>{NouchiTerms.common.cancel}</button>
                <button type="submit" className="btn btn-primary">{NouchiTerms.common.save}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StockDashboard;