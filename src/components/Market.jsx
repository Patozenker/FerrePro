import React, { useMemo, useState } from 'react'
import {
  Store,
  Search,
  ShoppingCart,
  ArrowLeft,
  Building2,
  Package,
  Wrench,
  Hammer,
  Zap,
  Droplets,
  PaintBucket,
  Layers,
  DoorOpen,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ClipboardList,
  Settings2,
  Plus,
  Edit3,
  Pause,
  Play,
  ChevronRight,
} from 'lucide-react'
import { DEMO_USERS, MARKET_COMPANIES } from '../market/companies'
import { OBRA_RESOURCES_REFERENCE } from '../market/gestCatalogRef'
import { UNIT_DIMENSIONS, formatMinorUnits, toMinorUnits } from '../market/unitConversions'
import { upsertCompanyOffer } from '../market/marketService'
import { DEFAULT_ORG_ID } from '../market/marketSeed'
import {
  addToCart,
  confirmTestOrder,
  groupCartByProvider,
  removeFromCart,
  TEST_ORDER_NOTICE,
  updateCartQty,
} from '../market/cartService'
import './Market.css'

const STATUS_LABEL = {
  published: { label: 'Publicada', color: '#16a34a', bg: '#dcfce7' },
  paused: { label: 'Pausada', color: '#4b5563', bg: '#f3f4f6' },
}

function CategoryPlaceholderIcon({ familia, resourceType }) {
  const f = (familia || '').toLowerCase()
  if (resourceType !== 'material' || f.includes('mano de obra') || f.includes('subcontrato')) {
    return <Hammer size={36} color="#ea580c" strokeWidth={1.6} />
  }
  if (f.includes('electric')) return <Zap size={36} color="#ea580c" strokeWidth={1.6} />
  if (f.includes('plomer')) return <Droplets size={36} color="#ea580c" strokeWidth={1.6} />
  if (f.includes('pintur')) return <PaintBucket size={36} color="#ea580c" strokeWidth={1.6} />
  if (f.includes('abertura')) return <DoorOpen size={36} color="#ea580c" strokeWidth={1.6} />
  if (f.includes('herramienta')) return <Wrench size={36} color="#ea580c" strokeWidth={1.6} />
  if (f.includes('acero') || f.includes('seco') || f.includes('encofrado')) {
    return <Layers size={36} color="#ea580c" strokeWidth={1.6} />
  }
  return <Package size={36} color="#ea580c" strokeWidth={1.6} />
}

function OfferMedia({ offer }) {
  const [imgError, setImgError] = useState(false)
  if (offer.foto && !imgError) {
    return (
      <img
        src={offer.foto}
        alt={offer.descripcion}
        onError={() => setImgError(true)}
        loading="lazy"
      />
    )
  }
  return (
    <div className="mkt-card-placeholder">
      <CategoryPlaceholderIcon familia={offer.familia} resourceType={offer.resourceType} />
      <span style={{ fontSize: 11, fontWeight: 700 }}>{offer.familia || 'Catálogo'}</span>
    </div>
  )
}

function formatTotalsMap(totalsByCurrency) {
  return Object.entries(totalsByCurrency || {})
    .map(([cur, minor]) => formatMinorUnits(minor, cur))
    .join(' + ') || '$ 0'
}

export default function Market({
  offers,
  setOffers,
  cart,
  setCart,
  orders,
  setOrders,
  activeCompanyId,
  setActiveCompanyId,
  onBackToErp,
}) {
  // Vistas: 'portada' | 'detalle' | 'carrito' | 'confirmacion' | 'exito' | 'pedidos' | 'admin'
  const [view, setView] = useState('portada')
  const [selectedOfferId, setSelectedOfferId] = useState(null)
  const [detailQty, setDetailQty] = useState(1)
  const [search, setSearch] = useState('')
  const [familiaFilter, setFamiliaFilter] = useState('Todas')
  const [tipoFilter, setTipoFilter] = useState('todos')
  const [companyFilter, setCompanyFilter] = useState('Todas')
  const [toast, setToast] = useState('')
  const [buyerForm, setBuyerForm] = useState({
    nombre: 'Comprador de Prueba',
    email: 'comprador.prueba@zencio.local',
    notas: '',
  })
  const [lastCreatedOrder, setLastCreatedOrder] = useState(null)
  const [checkoutError, setCheckoutError] = useState('')
  const [formModal, setFormModal] = useState(null)
  const [formError, setFormError] = useState('')

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(t => (t === msg ? '' : t)), 2800)
  }

  const publishedOffers = useMemo(
    () => offers.filter(o => o.status === 'published'),
    [offers]
  )

  const familias = useMemo(
    () => ['Todas', ...new Set(publishedOffers.map(o => o.familia).filter(Boolean))],
    [publishedOffers]
  )

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return publishedOffers.filter(o => {
      if (tipoFilter === 'material' && o.resourceType !== 'material') return false
      if (tipoFilter === 'labor' && o.resourceType === 'material') return false
      if (familiaFilter !== 'Todas' && o.familia !== familiaFilter) return false
      if (companyFilter !== 'Todas' && o.companyId !== companyFilter) return false
      if (q) {
        const compName = MARKET_COMPANIES.find(c => c.id === o.companyId)?.nombre.toLowerCase() || ''
        const hit =
          o.descripcion.toLowerCase().includes(q) ||
          (o.marca || '').toLowerCase().includes(q) ||
          (o.familia || '').toLowerCase().includes(q) ||
          (o.ferreSku || '').toLowerCase().includes(q) ||
          (o.zencioCode || '').toLowerCase().includes(q) ||
          compName.includes(q)
        if (!hit) return false
      }
      return true
    })
  }, [publishedOffers, search, tipoFilter, familiaFilter, companyFilter])

  const selectedOffer = useMemo(
    () => offers.find(o => o.id === selectedOfferId) || null,
    [offers, selectedOfferId]
  )

  const cartSummary = useMemo(
    () => groupCartByProvider({ cart, companies: MARKET_COMPANIES }),
    [cart]
  )

  const activeCompany = useMemo(
    () => MARKET_COMPANIES.find(c => c.id === activeCompanyId) || MARKET_COMPANIES[0],
    [activeCompanyId]
  )

  const activeDemoUser = useMemo(
    () => DEMO_USERS.find(u => u.companyId === activeCompanyId) || DEMO_USERS[0],
    [activeCompanyId]
  )

  const myCompanyOffers = useMemo(
    () => offers.filter(o => o.companyId === activeCompanyId),
    [offers, activeCompanyId]
  )

  const openOfferPage = (offerId) => {
    setSelectedOfferId(offerId)
    setDetailQty(1)
    setView('detalle')
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  const handleAddToCart = (offer, qty = 1, goToCart = false) => {
    try {
      const comp = MARKET_COMPANIES.find(c => c.id === offer.companyId)
      const next = addToCart({
        cart,
        offer,
        qty,
        companyName: comp?.nombre || offer.companyId,
      })
      setCart(next)
      if (goToCart) {
        setView('carrito')
      } else {
        showToast(`Agregado al carrito: ${offer.descripcion} (x${qty})`)
      }
    } catch (err) {
      alert(err.message)
    }
  }

  const handleConfirmTestOrder = (e) => {
    e.preventDefault()
    setCheckoutError('')
    try {
      const res = confirmTestOrder({
        cart,
        companies: MARKET_COMPANIES,
        buyer: buyerForm,
        existingOrders: orders || [],
      })
      setOrders(res.orders)
      setLastCreatedOrder(res.order)
      setCart([])
      setView('exito')
    } catch (err) {
      setCheckoutError(err.message)
    }
  }

  // ── Administración de ofertas (lado proveedor) ────────────────────────────
  const handleTogglePublish = (offer) => {
    try {
      const nextStatus = offer.status === 'published' ? 'paused' : 'published'
      const res = upsertCompanyOffer({
        offers,
        activeCompanyId,
        actorUserId: activeDemoUser.id,
        organizationId: DEFAULT_ORG_ID,
        input: { ...offer, status: nextStatus },
      })
      setOffers(res.offers)
    } catch (err) {
      alert(err.message)
    }
  }

  const openNewOffer = () => {
    const ref = OBRA_RESOURCES_REFERENCE[0]
    setFormError('')
    setFormModal({
      mode: 'add',
      data: {
        resourceKey: ref.resourceKey,
        zencioCode: ref.zencioCode || '',
        ferreSku: ref.ferreSku,
        supplierSku: '',
        descripcion: ref.nombre,
        marca: '',
        familia: ref.familia,
        resourceType: ref.resourceType,
        presentationLabel: 'Bolsa 50 kg',
        presentationUnit: ref.gestBaseUnit,
        gestBaseUnit: ref.gestBaseUnit,
        conversionFactor: 1,
        contractUnit: 'H',
        priceDecimal: '12000',
        currencyCode: 'ARS',
        ivaIncluido: true,
        condicionFiscal: 'IVA 21% incluido',
        validUntil: '2026-12-31',
        status: 'published',
      },
    })
  }

  const openEditOffer = (offer) => {
    setFormError('')
    setFormModal({
      mode: 'edit',
      data: {
        ...offer,
        zencioCode: offer.zencioCode || '',
        priceDecimal: String(offer.priceMinor / 100),
      },
    })
  }

  const handleSaveOffer = (e) => {
    e.preventDefault()
    if (!formModal) return
    const d = formModal.data
    setFormError('')
    try {
      const res = upsertCompanyOffer({
        offers,
        activeCompanyId,
        actorUserId: activeDemoUser.id,
        organizationId: DEFAULT_ORG_ID,
        input: {
          id: formModal.mode === 'edit' ? d.id : undefined,
          resourceKey: d.resourceKey,
          zencioCode: d.zencioCode.trim() || null,
          ferreSku: d.ferreSku,
          supplierSku: d.supplierSku,
          descripcion: d.descripcion,
          marca: d.marca,
          familia: d.familia,
          resourceType: d.resourceType,
          presentationLabel: d.presentationLabel,
          presentationUnit: d.presentationUnit,
          gestBaseUnit: d.gestBaseUnit,
          conversionFactor: Number(d.conversionFactor),
          contractUnit: d.contractUnit,
          priceMinor: toMinorUnits(d.priceDecimal),
          currencyCode: d.currencyCode,
          ivaIncluido: Boolean(d.ivaIncluido),
          condicionFiscal: d.condicionFiscal,
          validUntil: d.validUntil,
          status: d.status,
        },
      })
      setOffers(res.offers)
      setFormModal(null)
    } catch (err) {
      setFormError(err.message)
    }
  }

  return (
    <div className="mkt-shell">
      {/* ── HEADER PROPIO DEL MARKETPLACE ── */}
      <header className="mkt-topbar">
        <div className="mkt-topbar-inner">
          <button className="mkt-brand" onClick={() => setView('portada')}>
            <div className="mkt-brand-badge">
              <Store size={20} />
            </div>
            <div>
              <div className="mkt-brand-title">FerrePro Market <span style={{ fontSize: 10, background: '#111827', color: '#ffe600', padding: '2px 6px', borderRadius: 4, verticalAlign: 'middle' }}>DEMO</span></div>
              <div className="mkt-brand-sub">Datos ficticios · No reales para GestObras</div>
            </div>
          </button>

          <form
            className="mkt-search-form"
            onSubmit={e => {
              e.preventDefault()
              setView('portada')
            }}
          >
            <input
              className="mkt-search-input"
              placeholder="Buscar materiales, herramientas, aberturas, servicios u oficios..."
              value={search}
              onChange={e => {
                setSearch(e.target.value)
                if (view !== 'portada') setView('portada')
              }}
            />
            <button type="submit" className="mkt-search-btn" aria-label="Buscar">
              <Search size={18} />
            </button>
          </form>

          <div className="mkt-topbar-actions">
            <button
              className={`mkt-nav-btn ${view === 'pedidos' ? 'is-active' : ''}`}
              onClick={() => setView('pedidos')}
            >
              <ClipboardList size={14} />
              Mis pedidos ({(orders || []).length})
            </button>
            <button
              className={`mkt-nav-btn ${view === 'admin' ? 'is-active' : ''}`}
              onClick={() => setView('admin')}
            >
              <Settings2 size={14} />
              Panel Proveedor
            </button>
            <button className="mkt-cart-btn" onClick={() => setView('carrito')} aria-label="Abrir carrito">
              <ShoppingCart size={16} />
              <span>Carrito</span>
              <span className="mkt-cart-count">{cartSummary.totalItems}</span>
            </button>
            {onBackToErp && (
              <button className="mkt-nav-btn" onClick={onBackToErp} title="Volver al ERP FerrePro">
                <ArrowLeft size={14} />
                ERP
              </button>
            )}
          </div>
        </div>

        {/* Barra de categorías en vistas de compra */}
        {view !== 'admin' && (
          <div className="mkt-catbar">
            <div className="mkt-catbar-inner">
              {familias.map(f => (
                <button
                  key={f}
                  className={`mkt-cat-pill ${familiaFilter === f && view === 'portada' ? 'is-active' : ''}`}
                  onClick={() => {
                    setFamiliaFilter(f)
                    setView('portada')
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="mkt-main">
        {toast && (
          <div style={{ background: '#111827', color: '#ffffff', padding: '10px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>✓ {toast}</span>
            <button className="mkt-btn-primary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => setView('carrito')}>
              Ir al carrito
            </button>
          </div>
        )}

        {/* ── 1. PORTADA Y CATÁLOGO PÚBLICO ── */}
        {view === 'portada' && (
          <>
            <section className="mkt-hero">
              <div>
                <h1>Materiales, insumos y mano de obra para tu obra o comercio</h1>
                <p>
                  Explorá publicaciones de 6 empresas proveedoras de prueba. Entrá a cada publicación para ver sus especificaciones, agregá al carrito y simulá un pedido de prueba sin pagos reales.
                </p>
              </div>
              <div className="mkt-hero-badges">
                <span className="mkt-hero-chip">🧱 {publishedOffers.filter(o => o.resourceType === 'material').length} Productos</span>
                <span className="mkt-hero-chip">🛠️ {publishedOffers.filter(o => o.resourceType !== 'material').length} Servicios / MO</span>
                <span className="mkt-hero-chip">🏢 6 Proveedores ficticios</span>
              </div>
            </section>

            <section className="mkt-filters">
              <div className="mkt-filter-group">
                <strong style={{ fontSize: 13 }}>Filtrar catálogo:</strong>
                <select className="mkt-select" value={tipoFilter} onChange={e => setTipoFilter(e.target.value)}>
                  <option value="todos">Productos y Servicios</option>
                  <option value="material">Solo Materiales e Insumos</option>
                  <option value="labor">Solo Mano de Obra y Servicios</option>
                </select>
                <select className="mkt-select" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)}>
                  <option value="Todas">Todas las empresas (6)</option>
                  {MARKET_COMPANIES.map(c => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>
              <div style={{ fontSize: 12.5, color: '#4b5563', fontWeight: 600 }}>
                Mostrando {filteredOffers.length} publicaciones activas
              </div>
            </section>

            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 className="mkt-section-title">
                  {familiaFilter === 'Todas' ? 'Catálogo de publicaciones' : familiaFilter}
                </h2>
              </div>

              {filteredOffers.length === 0 ? (
                <div className="mkt-panel" style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                  No encontramos publicaciones para tu búsqueda. Probá limpiando los filtros.
                </div>
              ) : (
                <div className="mkt-grid">
                  {filteredOffers.map(o => {
                    const comp = MARKET_COMPANIES.find(c => c.id === o.companyId)
                    const isMaterial = o.resourceType === 'material'
                    return (
                      <article key={o.id} className="mkt-card">
                        <div className="mkt-card-media" onClick={() => openOfferPage(o.id)}>
                          <OfferMedia offer={o} />
                          <span className="mkt-kind-tag">
                            {isMaterial ? 'Producto' : 'Servicio / MO'}
                          </span>
                        </div>
                        <div className="mkt-card-body">
                          <div className="mkt-card-cat">
                            <span>{o.familia}</span>
                            <span>{o.marca || ''}</span>
                          </div>
                          <h3 className="mkt-card-title" onClick={() => openOfferPage(o.id)}>
                            {o.descripcion}
                          </h3>
                          <div className="mkt-card-seller">
                            <Building2 size={13} color="#ea580c" />
                            <span>{comp?.nombre || o.companyId}</span>
                          </div>
                          <div className="mkt-card-unit">
                            {isMaterial
                              ? `${o.presentationLabel} (${o.conversionFactor} ${o.gestBaseUnit})`
                              : `Contratación por ${o.contractUnit}`}
                          </div>
                          <div className="mkt-card-price-row">
                            <div className="mkt-card-price">{formatMinorUnits(o.priceMinor, o.currencyCode)}</div>
                            <div className="mkt-card-iva">
                              {o.ivaIncluido ? 'IVA incluido' : 'IVA excluido'} · Vig. {o.validUntil}
                            </div>
                          </div>
                          <div className="mkt-card-actions">
                            <button className="mkt-btn-secondary" onClick={() => openOfferPage(o.id)}>
                              Ver producto
                            </button>
                            <button className="mkt-btn-primary" onClick={() => handleAddToCart(o, 1, false)}>
                              <ShoppingCart size={13} />
                              Agregar
                            </button>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* ── 2. PÁGINA INDIVIDUAL DE PUBLICACIÓN ── */}
        {view === 'detalle' && selectedOffer && (
          <>
            <nav className="mkt-breadcrumb" aria-label="Breadcrumb">
              <button onClick={() => setView('portada')}>Market</button>
              <ChevronRight size={14} />
              <button
                onClick={() => {
                  setFamiliaFilter(selectedOffer.familia)
                  setView('portada')
                }}
              >
                {selectedOffer.familia}
              </button>
              <ChevronRight size={14} />
              <span>{selectedOffer.descripcion}</span>
            </nav>

            <section className="mkt-detail-page">
              <div className="mkt-detail-gallery">
                <OfferMedia offer={selectedOffer} />
              </div>

              <div className="mkt-detail-info">
                <div style={{ fontSize: 12, fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' }}>
                  {selectedOffer.resourceType === 'material' ? 'Producto / Material' : 'Servicio / Mano de Obra'} · {selectedOffer.familia}
                </div>
                <h1>{selectedOffer.descripcion}</h1>
                <div style={{ fontSize: 13.5, color: '#4b5563', marginBottom: 12 }}>
                  Publicado por <strong>{MARKET_COMPANIES.find(c => c.id === selectedOffer.companyId)?.nombre}</strong>
                  {selectedOffer.marca ? ` · Marca: ${selectedOffer.marca}` : ''}
                </div>

                <div style={{ fontSize: 30, fontWeight: 800, color: '#111827' }}>
                  {formatMinorUnits(selectedOffer.priceMinor, selectedOffer.currencyCode)}{' '}
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#6b7280' }}>{selectedOffer.currencyCode}</span>
                </div>
                <div style={{ fontSize: 12.5, color: '#16a34a', fontWeight: 600, marginTop: 2 }}>
                  {selectedOffer.ivaIncluido ? 'IVA incluido' : 'IVA excluido'} · {selectedOffer.condicionFiscal}
                </div>

                {selectedOffer.resourceType !== 'material' && (
                  <div className="mkt-notice-banner" style={{ marginTop: 14, fontSize: 12 }}>
                    <AlertTriangle size={16} />
                    <span>
                      Servicio / mano de obra por <strong>{selectedOffer.contractUnit}</strong>. Podés agregarlo al pedido de prueba; no implica agenda ni contratación legal.
                    </span>
                  </div>
                )}

                <div className="mkt-detail-specs">
                  <div className="mkt-spec-item">
                    <div className="mkt-spec-label">Presentación / Unidad</div>
                    {selectedOffer.resourceType === 'material'
                      ? `${selectedOffer.presentationLabel} (${selectedOffer.conversionFactor} ${selectedOffer.gestBaseUnit})`
                      : `Unidad de contratación: ${selectedOffer.contractUnit}`}
                  </div>
                  <div className="mkt-spec-item">
                    <div className="mkt-spec-label">Vigencia / Actualización</div>
                    Hasta {selectedOffer.validUntil} (act. {selectedOffer.updatedAt?.slice(0, 10)})
                  </div>
                  <div className="mkt-spec-item">
                    <div className="mkt-spec-label">SKU FerrePro / Proveedor</div>
                    <code>{selectedOffer.ferreSku}</code> {selectedOffer.supplierSku ? `/ ${selectedOffer.supplierSku}` : ''}
                  </div>
                  <div className="mkt-spec-item">
                    <div className="mkt-spec-label">zencio_code (Gest)</div>
                    <strong>{selectedOffer.zencioCode || 'Pendiente de homologación'}</strong>
                  </div>
                </div>
              </div>

              <aside className="mkt-buy-box">
                <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>
                  Armar pedido de prueba
                </div>
                <div style={{ fontSize: 12.5, color: '#4b5563' }}>
                  Vendido por: <strong>{MARKET_COMPANIES.find(c => c.id === selectedOffer.companyId)?.nombre}</strong>
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                    Cantidad ({selectedOffer.resourceType === 'material' ? selectedOffer.presentationLabel : selectedOffer.contractUnit})
                  </div>
                  <div className="mkt-qty-picker">
                    <button
                      type="button"
                      className="mkt-qty-btn"
                      onClick={() => setDetailQty(q => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      className="mkt-qty-input"
                      value={detailQty}
                      onChange={e => setDetailQty(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                    />
                    <button
                      type="button"
                      className="mkt-qty-btn"
                      onClick={() => setDetailQty(q => q + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: 13, color: '#374151', borderTop: '1px solid #e5e7eb', paddingTop: 10 }}>
                  Subtotal estimado:{' '}
                  <strong>{formatMinorUnits(selectedOffer.priceMinor * detailQty, selectedOffer.currencyCode)}</strong>
                </div>

                <button
                  className="mkt-btn-primary"
                  style={{ padding: '12px 16px', fontSize: 14 }}
                  onClick={() => handleAddToCart(selectedOffer, detailQty, true)}
                >
                  Comprar ahora
                </button>
                <button
                  className="mkt-btn-secondary"
                  style={{ padding: '11px 16px', fontSize: 13.5 }}
                  onClick={() => handleAddToCart(selectedOffer, detailQty, false)}
                >
                  <ShoppingCart size={15} />
                  Agregar al carrito
                </button>
                <button className="mkt-btn-outline" onClick={() => setView('portada')}>
                  <ArrowLeft size={14} />
                  Volver al catálogo
                </button>
              </aside>
            </section>
          </>
        )}

        {/* ── 3. CARRITO FUNCIONAL AGRUPADO POR PROVEEDOR ── */}
        {view === 'carrito' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h1 className="mkt-section-title" style={{ fontSize: 22 }}>
                Carrito de compra de prueba ({cartSummary.totalItems} ítems)
              </h1>
              <button className="mkt-btn-outline" onClick={() => setView('portada')}>
                <ArrowLeft size={14} /> Seguir explorando Market
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="mkt-panel" style={{ textAlign: 'center', padding: 48 }}>
                <ShoppingCart size={40} color="#9ca3af" style={{ marginBottom: 10 }} />
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Tu carrito está vacío</div>
                <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 18 }}>
                  Explorá las publicaciones de las seis empresas proveedoras y agregá materiales o servicios.
                </div>
                <button className="mkt-btn-primary" onClick={() => setView('portada')}>
                  Ir a la portada del Market
                </button>
              </div>
            ) : (
              <div className="mkt-cart-layout">
                <div>
                  {cartSummary.groups.map(group => (
                    <div key={group.companyId} className="mkt-provider-group">
                      <div className="mkt-provider-group-head">
                        <span>🏢 {group.companyName}</span>
                        <span>Subtotal: {formatTotalsMap(group.subtotalsByCurrency)}</span>
                      </div>
                      {group.items.map(item => (
                        <div key={item.offerId} className="mkt-cart-line">
                          <div style={{ flex: '1 1 240px' }}>
                            <div style={{ fontWeight: 700, color: '#111827', cursor: 'pointer' }} onClick={() => openOfferPage(item.offerId)}>
                              {item.descripcion}
                            </div>
                            <div style={{ fontSize: 12, color: '#6b7280' }}>
                              {item.presentationLabel} · {formatMinorUnits(item.priceMinor, item.currencyCode)} c/u ({item.ivaIncluido ? 'IVA inc.' : 'Sin IVA'})
                            </div>
                          </div>

                          <div className="mkt-qty-picker">
                            <button
                              className="mkt-qty-btn"
                              aria-label="Restar cantidad"
                              onClick={() => {
                                if (item.qty <= 1) setCart(removeFromCart({ cart, offerId: item.offerId }))
                                else setCart(updateCartQty({ cart, offerId: item.offerId, qty: item.qty - 1 }))
                              }}
                            >
                              −
                            </button>
                            <span style={{ minWidth: 26, textAlign: 'center', fontWeight: 700 }}>{item.qty}</span>
                            <button
                              className="mkt-qty-btn"
                              aria-label="Sumar cantidad"
                              onClick={() => setCart(updateCartQty({ cart, offerId: item.offerId, qty: item.qty + 1 }))}
                            >
                              +
                            </button>
                          </div>

                          <div style={{ minWidth: 105, textAlign: 'right', fontWeight: 800 }}>
                            {formatMinorUnits(item.lineSubtotalMinor, item.currencyCode)}
                          </div>

                          <button
                            className="mkt-btn-outline"
                            style={{ padding: '6px 9px', color: '#dc2626' }}
                            aria-label="Quitar ítem"
                            onClick={() => setCart(removeFromCart({ cart, offerId: item.offerId }))}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                <aside className="mkt-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Resumen de compra</h2>
                  <div style={{ fontSize: 13, color: '#4b5563', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Proveedores incluidos</span>
                    <strong>{cartSummary.groups.length}</strong>
                  </div>
                  <div style={{ fontSize: 13, color: '#4b5563', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Cantidad total de unidades</span>
                    <strong>{cartSummary.totalItems}</strong>
                  </div>
                  <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontWeight: 700 }}>Total general</span>
                    <strong style={{ fontSize: 22 }}>{formatTotalsMap(cartSummary.totalsByCurrency)}</strong>
                  </div>
                  <button
                    className="mkt-btn-primary"
                    style={{ padding: '12px 16px', fontSize: 14 }}
                    onClick={() => {
                      setCheckoutError('')
                      setView('confirmacion')
                    }}
                  >
                    Continuar a confirmación
                  </button>
                </aside>
              </div>
            )}
          </>
        )}

        {/* ── 4. CONFIRMACIÓN DE PEDIDO DE PRUEBA ── */}
        {view === 'confirmacion' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h1 className="mkt-section-title" style={{ fontSize: 22 }}>Confirmación de pedido de prueba</h1>
              <button className="mkt-btn-outline" onClick={() => setView('carrito')}>
                <ArrowLeft size={14} /> Volver al carrito
              </button>
            </div>

            <div className="mkt-notice-banner">
              <AlertTriangle size={18} />
              <span>{TEST_ORDER_NOTICE}</span>
            </div>

            <form className="mkt-cart-layout" onSubmit={handleConfirmTestOrder}>
              <div className="mkt-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Datos del comprador de prueba</h2>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nombre / Razón social de prueba</label>
                  <input
                    className="mkt-select"
                    style={{ width: '100%' }}
                    value={buyerForm.nombre}
                    onChange={e => setBuyerForm(b => ({ ...b, nombre: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email de contacto (ficticio)</label>
                  <input
                    type="email"
                    className="mkt-select"
                    style={{ width: '100%' }}
                    value={buyerForm.email}
                    onChange={e => setBuyerForm(b => ({ ...b, email: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Observaciones del pedido</label>
                  <textarea
                    rows={3}
                    className="mkt-select"
                    style={{ width: '100%' }}
                    placeholder="Notas opcionales para este pedido simulado..."
                    value={buyerForm.notas}
                    onChange={e => setBuyerForm(b => ({ ...b, notas: e.target.value }))}
                  />
                </div>

                <h3 style={{ margin: '8px 0 0', fontSize: 15, fontWeight: 800 }}>Detalle agrupado por proveedor</h3>
                {cartSummary.groups.map(g => (
                  <div key={g.companyId} className="mkt-provider-group">
                    <div className="mkt-provider-group-head">
                      <span>{g.companyName}</span>
                      <span>{formatTotalsMap(g.subtotalsByCurrency)}</span>
                    </div>
                    {g.items.map(it => (
                      <div key={it.offerId} className="mkt-cart-line">
                        <span>{it.descripcion} × {it.qty} ({it.presentationLabel})</span>
                        <strong>{formatMinorUnits(it.lineSubtotalMinor, it.currencyCode)}</strong>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <aside className="mkt-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Total del pedido simulado</h2>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#111827' }}>
                  {formatTotalsMap(cartSummary.totalsByCurrency)}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  Se guardará un snapshot inmutable de precios, unidades y condiciones fiscales vigentes al momento de confirmar.
                </div>
                {checkoutError && (
                  <div style={{ color: '#dc2626', fontSize: 12.5, fontWeight: 600 }}>{checkoutError}</div>
                )}
                <button type="submit" className="mkt-btn-primary" style={{ padding: '12px 16px', fontSize: 14 }}>
                  Confirmar pedido de prueba
                </button>
              </aside>
            </form>
          </>
        )}

        {/* ── 5. PANTALLA DE ÉXITO DEL PEDIDO CONFIRMADO ── */}
        {view === 'exito' && lastCreatedOrder && (
          <section className="mkt-panel" style={{ maxWidth: 860, margin: '0 auto', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <CheckCircle2 size={32} color="#16a34a" />
              <div>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>¡Pedido de prueba confirmado!</h1>
                <div style={{ fontSize: 13, color: '#4b5563' }}>
                  Identificador único: <strong>{lastCreatedOrder.id}</strong> · Fecha: {lastCreatedOrder.createdAt.slice(0, 19).replace('T', ' ')}
                </div>
              </div>
            </div>

            <div className="mkt-notice-banner" style={{ marginBottom: 16 }}>
              <AlertTriangle size={18} />
              <span>{lastCreatedOrder.notice}</span>
            </div>

            {lastCreatedOrder.providerGroups.map(g => (
              <div key={g.companyId} className="mkt-provider-group">
                <div className="mkt-provider-group-head">
                  <span>{g.companyName}</span>
                  <span>Subtotal: {formatTotalsMap(g.subtotalsByCurrency)}</span>
                </div>
                {g.lines.map(l => (
                  <div key={l.offerId} className="mkt-cart-line">
                    <div>
                      <div style={{ fontWeight: 700 }}>{l.descripcion}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>
                        {l.qty} × {l.presentationLabel} · {l.condicionFiscal} · SKU: {l.ferreSku}
                      </div>
                    </div>
                    <strong>{formatMinorUnits(l.lineSubtotalMinor, l.currencyCode)}</strong>
                  </div>
                ))}
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, flexWrap: 'wrap', gap: 10 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>
                Total confirmado: {formatTotalsMap(lastCreatedOrder.totalsByCurrency)}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="mkt-btn-outline" onClick={() => setView('pedidos')}>
                  Ver todos mis pedidos
                </button>
                <button className="mkt-btn-primary" onClick={() => setView('portada')}>
                  Volver al Market
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ── 6. HISTORIAL DE PEDIDOS DE PRUEBA ── */}
        {view === 'pedidos' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h1 className="mkt-section-title" style={{ fontSize: 22 }}>
                Pedidos de prueba confirmados ({(orders || []).length})
              </h1>
              <button className="mkt-btn-outline" onClick={() => setView('portada')}>
                <ArrowLeft size={14} /> Volver al Market
              </button>
            </div>

            {(orders || []).length === 0 ? (
              <div className="mkt-panel" style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                Todavía no confirmaste ningún pedido de prueba.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {orders.map(ord => (
                  <div key={ord.id} className="mkt-panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                      <div>
                        <strong style={{ fontSize: 15 }}>{ord.id}</strong> ·{' '}
                        <span style={{ fontSize: 12.5, color: '#6b7280' }}>{ord.createdAt.slice(0, 19).replace('T', ' ')}</span>
                        <div style={{ fontSize: 12, color: '#4b5563' }}>Comprador: {ord.buyer?.nombre}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 18, fontWeight: 800 }}>{formatTotalsMap(ord.totalsByCurrency)}</div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#92400e', background: '#fef3c7', padding: '2px 8px', borderRadius: 999 }}>
                          Simulado / Prueba
                        </span>
                      </div>
                    </div>
                    {ord.providerGroups.map(g => (
                      <div key={g.companyId} className="mkt-provider-group" style={{ marginBottom: 8 }}>
                        <div className="mkt-provider-group-head">
                          <span>{g.companyName}</span>
                          <span>{formatTotalsMap(g.subtotalsByCurrency)}</span>
                        </div>
                        {g.lines.map(l => (
                          <div key={l.offerId} className="mkt-cart-line">
                            <span>{l.descripcion} × {l.qty} ({l.presentationLabel})</span>
                            <strong>{formatMinorUnits(l.lineSubtotalMinor, l.currencyCode)}</strong>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── 7. PANEL PROVEEDOR (ADMINISTRACIÓN SEPARADA POR EMPRESA) ── */}
        {view === 'admin' && (
          <section className="mkt-admin-shell">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                  Panel Proveedor — Administración aislada
                </h1>
                <div style={{ fontSize: 12.5, color: '#4b5563', marginTop: 3 }}>
                  Empresas ficticias de prueba. Solo podés crear, editar o pausar las publicaciones de la empresa activa.
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  aria-label="Usuario de prueba activo"
                  className="mkt-select"
                  value={activeDemoUser.id}
                  onChange={e => {
                    const u = DEMO_USERS.find(x => x.id === e.target.value)
                    if (u) setActiveCompanyId(u.companyId)
                  }}
                >
                  {DEMO_USERS.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} (@{u.username})
                    </option>
                  ))}
                </select>
                <button className="mkt-btn-primary" onClick={openNewOffer}>
                  <Plus size={14} /> Nueva oferta
                </button>
              </div>
            </div>

            <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 12.5 }}>
              <strong>ENTORNO DEMO ({activeDemoUser.id} / @{activeDemoUser.username})</strong> · Empresa: <strong>{activeCompany.nombre}</strong> · CUIT {activeCompany.cuit} · {activeCompany.ciudad} ({myCompanyOffers.length} ofertas aisladas) — Prohibido usar estos precios sintéticos como cotizaciones reales en GestObras.
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="mkt-admin-table">
                <thead>
                  <tr>
                    <th>Publicación</th>
                    <th>SKU / zencio_code</th>
                    <th>Presentación / Unidad</th>
                    <th>Precio</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {myCompanyOffers.map(o => {
                    const st = STATUS_LABEL[o.status] || STATUS_LABEL.paused
                    return (
                      <tr key={o.id}>
                        <td>
                          <strong>{o.descripcion}</strong>
                          <div style={{ fontSize: 11.5, color: '#6b7280' }}>{o.familia} · Vig. {o.validUntil}</div>
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: 11.5 }}>
                          <div>FerrePro: {o.ferreSku}</div>
                          {o.supplierSku && <div>Prov: {o.supplierSku}</div>}
                          <div>Gest: {o.zencioCode || 'Pendiente'}</div>
                        </td>
                        <td>
                          {o.resourceType === 'material'
                            ? `${o.presentationLabel} (${o.conversionFactor} ${o.gestBaseUnit})`
                            : `Por ${o.contractUnit}`}
                        </td>
                        <td>
                          <strong>{formatMinorUnits(o.priceMinor, o.currencyCode)}</strong>
                        </td>
                        <td>
                          <span style={{ fontSize: 11, fontWeight: 700, color: st.color, background: st.bg, padding: '3px 8px', borderRadius: 999 }}>
                            {st.label}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="mkt-btn-outline" onClick={() => openEditOffer(o)}>
                              <Edit3 size={12} /> Editar
                            </button>
                            <button className="mkt-btn-outline" onClick={() => handleTogglePublish(o)}>
                              {o.status === 'published' ? <><Pause size={12} /> Pausar</> : <><Play size={12} /> Publicar</>}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* ── MODAL CREAR / EDITAR OFERTA (ADMIN PROVEEDOR) ── */}
      {formModal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(17,24,39,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 90, padding: 16 }}
          onClick={() => setFormModal(null)}
        >
          <div className="mkt-panel" style={{ width: 580, maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 800 }}>
              {formModal.mode === 'add' ? `Nueva oferta — ${activeCompany.nombre}` : 'Editar oferta'}
            </h3>
            <form onSubmit={handleSaveOffer} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Recurso de catálogo / servicio</label>
                <select
                  className="mkt-select"
                  style={{ width: '100%' }}
                  value={formModal.data.resourceKey}
                  onChange={e => {
                    const ref = OBRA_RESOURCES_REFERENCE.find(r => r.resourceKey === e.target.value)
                    if (!ref) return
                    setFormModal(m => ({
                      ...m,
                      data: {
                        ...m.data,
                        resourceKey: ref.resourceKey,
                        zencioCode: ref.zencioCode || '',
                        ferreSku: ref.ferreSku,
                        descripcion: ref.nombre,
                        familia: ref.familia,
                        resourceType: ref.resourceType,
                        gestBaseUnit: ref.gestBaseUnit,
                        presentationUnit: ref.gestBaseUnit,
                        contractUnit: ref.resourceType === 'material' ? m.data.contractUnit : ref.gestBaseUnit,
                      },
                    }))
                  }}
                >
                  {OBRA_RESOURCES_REFERENCE.map(r => (
                    <option key={r.resourceKey} value={r.resourceKey}>{r.nombre} ({r.gestBaseUnit})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>SKU FerrePro</label>
                  <input className="mkt-select" style={{ width: '100%' }} value={formModal.data.ferreSku} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, ferreSku: e.target.value } }))} required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>SKU Proveedor</label>
                  <input className="mkt-select" style={{ width: '100%' }} value={formModal.data.supplierSku || ''} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, supplierSku: e.target.value } }))} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>zencio_code (Gest)</label>
                  <input className="mkt-select" style={{ width: '100%' }} placeholder="Vacío = pendiente" value={formModal.data.zencioCode} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, zencioCode: e.target.value } }))} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Descripción comercial</label>
                <input className="mkt-select" style={{ width: '100%' }} value={formModal.data.descripcion} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, descripcion: e.target.value } }))} required />
              </div>

              {formModal.data.resourceType === 'material' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>Presentación</label>
                    <input className="mkt-select" style={{ width: '100%' }} value={formModal.data.presentationLabel} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, presentationLabel: e.target.value } }))} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>Unidad</label>
                    <select className="mkt-select" style={{ width: '100%' }} value={formModal.data.presentationUnit} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, presentationUnit: e.target.value } }))}>
                      {Object.keys(UNIT_DIMENSIONS).map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>Factor a {formModal.data.gestBaseUnit}</label>
                    <input type="number" step="0.01" className="mkt-select" style={{ width: '100%' }} value={formModal.data.conversionFactor} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, conversionFactor: e.target.value } }))} required />
                  </div>
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Unidad de contratación</label>
                  <select className="mkt-select" style={{ width: '100%' }} value={formModal.data.contractUnit} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, contractUnit: e.target.value } }))}>
                    <option value="H">Hora (H)</option>
                    <option value="JORNADA">Jornada (JORNADA)</option>
                    <option value="M2">Metro cuadrado (M2)</option>
                    <option value="M3">Metro cúbico (M3)</option>
                    <option value="UN">Unidad (UN)</option>
                    <option value="GL">Global (GL)</option>
                  </select>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>Precio</label>
                  <input type="number" step="0.01" className="mkt-select" style={{ width: '100%' }} value={formModal.data.priceDecimal} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, priceDecimal: e.target.value } }))} required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>Moneda</label>
                  <select className="mkt-select" style={{ width: '100%' }} value={formModal.data.currencyCode} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, currencyCode: e.target.value } }))}>
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>Vigencia</label>
                  <input type="date" className="mkt-select" style={{ width: '100%' }} value={formModal.data.validUntil} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, validUntil: e.target.value } }))} required />
                </div>
              </div>

              {formError && (
                <div style={{ color: '#dc2626', fontSize: 12, fontWeight: 600 }}>{formError}</div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                <button type="button" className="mkt-btn-outline" onClick={() => setFormModal(null)}>Cancelar</button>
                <button type="submit" className="mkt-btn-primary">Guardar oferta</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
