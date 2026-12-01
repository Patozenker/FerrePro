import React, { useMemo, useState } from 'react'
import {
  Store,
  Search,
  Settings2,
  Plus,
  Pause,
  Play,
  Edit3,
  AlertTriangle,
  Building2,
  Package,
  Wrench,
  Hammer,
  Zap,
  Droplets,
  PaintBucket,
  Layers,
  DoorOpen,
} from 'lucide-react'
import { useTheme } from '../ThemeContext'
import { MARKET_COMPANIES } from '../market/companies'
import { OBRA_RESOURCES_REFERENCE } from '../market/gestCatalogRef'
import { UNIT_DIMENSIONS, formatMinorUnits, toMinorUnits } from '../market/unitConversions'
import { upsertCompanyOffer } from '../market/marketService'
import { DEFAULT_ORG_ID } from '../market/marketSeed'
import './Market.css'

const STATUS_BADGE = {
  published: { label: 'Publicada', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.16)' },
  paused: { label: 'Pausada', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.16)' },
}

const HOMOLOG_BADGE = {
  homologado: { label: 'Homologado Gest', color: '#3b82f6' },
  pendiente_homologacion: { label: 'Pendiente de homologación', color: '#eab308' },
  pendiente_correccion: { label: 'Pendiente corrección', color: '#ef4444' },
}

function CategoryPlaceholderIcon({ familia, resourceType, color }) {
  const f = (familia || '').toLowerCase()
  if (resourceType !== 'material' || f.includes('mano de obra') || f.includes('subcontrato')) {
    return <Hammer size={34} color={color} strokeWidth={1.6} />
  }
  if (f.includes('electric')) return <Zap size={34} color={color} strokeWidth={1.6} />
  if (f.includes('plomer')) return <Droplets size={34} color={color} strokeWidth={1.6} />
  if (f.includes('pintur')) return <PaintBucket size={34} color={color} strokeWidth={1.6} />
  if (f.includes('abertura')) return <DoorOpen size={34} color={color} strokeWidth={1.6} />
  if (f.includes('herramienta')) return <Wrench size={34} color={color} strokeWidth={1.6} />
  if (f.includes('acero') || f.includes('seco') || f.includes('encofrado')) {
    return <Layers size={34} color={color} strokeWidth={1.6} />
  }
  return <Package size={34} color={color} strokeWidth={1.6} />
}

function OfferMedia({ offer, accentColor }) {
  const [imgError, setImgError] = useState(false)
  const hasPhoto = Boolean(offer.foto) && !imgError

  if (hasPhoto) {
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
      <CategoryPlaceholderIcon
        familia={offer.familia}
        resourceType={offer.resourceType}
        color={accentColor}
      />
      <span style={{ fontSize: 11, fontWeight: 600 }}>{offer.familia || 'Catálogo'}</span>
    </div>
  )
}

export default function Market({
  offers,
  setOffers,
  activeCompanyId,
  setActiveCompanyId,
}) {
  const { C, s } = useTheme()
  const [subTab, setSubTab] = useState('catalogo') // 'catalogo' | 'admin'
  const [search, setSearch] = useState('')
  const [tipoFilter, setTipoFilter] = useState('todos') // 'todos' | 'material' | 'labor'
  const [familiaFilter, setFamiliaFilter] = useState('Todas')
  const [companyFilter, setCompanyFilter] = useState('Todas')
  const [statusFilter, setStatusFilter] = useState('published')
  const [detailOffer, setDetailOffer] = useState(null)
  const [formModal, setFormModal] = useState(null)
  const [formError, setFormError] = useState('')

  const themeVars = {
    '--mkt-bg': C.bg,
    '--mkt-surface': C.surface,
    '--mkt-card': C.card,
    '--mkt-border': C.border,
    '--mkt-accent': C.accent,
    '--mkt-accent-dim': C.accentDim,
    '--mkt-text': C.text,
    '--mkt-muted': C.muted,
    '--mkt-subtle': C.subtle,
    '--mkt-white': C.white,
    '--mkt-input-bg': C.inputBg,
  }

  const activeCompany = useMemo(
    () => MARKET_COMPANIES.find(c => c.id === activeCompanyId) || MARKET_COMPANIES[0],
    [activeCompanyId]
  )

  const familias = useMemo(
    () => ['Todas', ...new Set(offers.map(o => o.familia).filter(Boolean))],
    [offers]
  )

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return offers.filter(o => {
      if (tipoFilter === 'material' && o.resourceType !== 'material') return false
      if (tipoFilter === 'labor' && o.resourceType === 'material') return false
      if (familiaFilter !== 'Todas' && o.familia !== familiaFilter) return false
      if (companyFilter !== 'Todas' && o.companyId !== companyFilter) return false
      if (statusFilter === 'published' && o.status !== 'published') return false
      if (statusFilter === 'paused' && o.status !== 'paused') return false
      if (statusFilter === 'pendiente' && o.homologationStatus === 'homologado') return false
      if (q) {
        const compName = MARKET_COMPANIES.find(c => c.id === o.companyId)?.nombre.toLowerCase() || ''
        const hit =
          o.descripcion.toLowerCase().includes(q) ||
          (o.marca || '').toLowerCase().includes(q) ||
          (o.ferreSku || '').toLowerCase().includes(q) ||
          (o.supplierSku || '').toLowerCase().includes(q) ||
          (o.zencioCode || '').toLowerCase().includes(q) ||
          (o.familia || '').toLowerCase().includes(q) ||
          compName.includes(q)
        if (!hit) return false
      }
      return true
    })
  }, [offers, search, tipoFilter, familiaFilter, companyFilter, statusFilter])

  const myCompanyOffers = useMemo(
    () => offers.filter(o => o.companyId === activeCompanyId),
    [offers, activeCompanyId]
  )

  const handleTogglePublish = (offer) => {
    try {
      const nextStatus = offer.status === 'published' ? 'paused' : 'published'
      const res = upsertCompanyOffer({
        offers,
        activeCompanyId,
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
    <div className="mkt-root" style={themeVars}>
      {/* Cabecera Market + Selector de Empresa Proveedora Activa */}
      <div className="mkt-header-card">
        <div>
          <div className="mkt-title-row">
            <Store size={20} color={C.accent} />
            <h2 className="mkt-title">FerrePro Market — Catálogo de Proveedores</h2>
            <span style={s.badge(C.blue)}>6 empresas de prueba</span>
          </div>
          <div className="mkt-subtitle">
            Publicación y consulta de materiales, insumos y servicios de proveedores ficticios de prueba. Conserva SKU FerrePro y vincula <code style={{ color: C.accent }}>zencio_code</code> cuando está homologado.
          </div>
        </div>

        <div className="mkt-company-switcher">
          <Building2 size={16} color={C.accent} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.6 }}>
              Empresa activa (administración)
            </div>
            <select
              aria-label="Empresa proveedora activa"
              value={activeCompanyId}
              onChange={e => setActiveCompanyId(e.target.value)}
            >
              {MARKET_COMPANIES.map(c => (
                <option key={c.id} value={c.id} style={{ background: C.surface, color: C.text }}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Navegación Market */}
      <div className="mkt-tabs-bar">
        <div className="mkt-tabs">
          <button
            className={`mkt-tab-btn ${subTab === 'catalogo' ? 'is-active' : ''}`}
            onClick={() => setSubTab('catalogo')}
          >
            <Store size={13} />
            Catálogo Market ({filteredOffers.length})
          </button>
          <button
            className={`mkt-tab-btn ${subTab === 'admin' ? 'is-active' : ''}`}
            onClick={() => setSubTab('admin')}
          >
            <Settings2 size={13} />
            Administrar ofertas: {activeCompany.nombre} ({myCompanyOffers.length})
          </button>
        </div>
      </div>

      {/* ── VISTA PRINCIPAL: GRILLA DE TARJETAS DE PRODUCTOS Y SERVICIOS ── */}
      {subTab === 'catalogo' && (
        <>
          <div className="mkt-filters-bar">
            <div className="mkt-search-wrap">
              <Search size={14} className="mkt-search-icon" />
              <input
                className="mkt-control has-icon"
                placeholder="Buscar producto, servicio, marca, proveedor o SKU..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select className="mkt-control" value={tipoFilter} onChange={e => setTipoFilter(e.target.value)}>
              <option value="todos">Productos y servicios</option>
              <option value="material">Solo materiales</option>
              <option value="labor">Solo mano de obra / servicios</option>
            </select>
            <select className="mkt-control" value={familiaFilter} onChange={e => setFamiliaFilter(e.target.value)}>
              {familias.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <select className="mkt-control" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)}>
              <option value="Todas">Todas las empresas (6)</option>
              {MARKET_COMPANIES.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <select className="mkt-control" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="published">Publicadas</option>
              <option value="todos">Todos los estados</option>
              <option value="paused">Pausadas</option>
              <option value="pendiente">Pendiente homologación</option>
            </select>
          </div>

          <div className="mkt-grid">
            {filteredOffers.map(o => {
              const comp = MARKET_COMPANIES.find(c => c.id === o.companyId)
              const st = STATUS_BADGE[o.status] || STATUS_BADGE.paused
              const isMaterial = o.resourceType === 'material'
              return (
                <article key={o.id} className="mkt-product-card">
                  <div className="mkt-card-media">
                    <OfferMedia offer={o} accentColor={C.accent} />
                    <span className="mkt-card-kind-chip">
                      {isMaterial ? 'Producto' : 'Servicio / MO'}
                    </span>
                    <span
                      className="mkt-card-status-chip"
                      style={{ color: st.color, background: st.bg, border: `1px solid ${st.color}44` }}
                    >
                      {st.label}
                    </span>
                  </div>

                  <div className="mkt-card-body">
                    <div className="mkt-card-meta">
                      <span>{o.familia}</span>
                      <strong>{o.marca || 'Sin marca'}</strong>
                    </div>

                    <h3 className="mkt-card-title" title={o.descripcion}>{o.descripcion}</h3>

                    <div className="mkt-card-provider">
                      <Building2 size={13} color={C.accent} />
                      <span>{comp?.nombre || o.companyId}</span>
                    </div>

                    <div className="mkt-card-pres">
                      {isMaterial
                        ? `Presentación: ${o.presentationLabel} (${o.conversionFactor} ${o.gestBaseUnit})`
                        : `Unidad de contratación: ${o.contractUnit}`}
                    </div>

                    <div className="mkt-card-footer">
                      <div>
                        <div className="mkt-price">{formatMinorUnits(o.priceMinor, o.currencyCode)}</div>
                        <div className="mkt-price-sub">
                          {o.ivaIncluido ? 'IVA incluido' : 'IVA excluido'} · Vig. {o.validUntil}
                        </div>
                      </div>
                      <button className="mkt-card-action" onClick={() => setDetailOffer(o)}>
                        Ver detalle
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {filteredOffers.length === 0 && (
            <div style={{ ...s.card, textAlign: 'center', color: C.muted, padding: 36 }}>
              No hay publicaciones que coincidan con los filtros seleccionados.
            </div>
          )}
        </>
      )}

      {/* ── ADMINISTRACIÓN AISLADA DE LA EMPRESA ACTIVA ── */}
      {subTab === 'admin' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ ...s.card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 700, color: C.white }}>
                Administración de ofertas — {activeCompany.nombre}
              </div>
              <div style={{ fontSize: 12, color: C.subtle }}>
                Datos ficticios de prueba · CUIT {activeCompany.cuit} · {activeCompany.condicionIva} · {activeCompany.ciudad}. Solo administrás las ofertas de esta empresa.
              </div>
            </div>
            <button style={s.btn('primary')} onClick={openNewOffer}>
              <Plus size={14} /> Nueva oferta
            </button>
          </div>

          <div className="mkt-admin-table-wrap">
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Producto / Servicio</th>
                  <th style={s.th}>SKU / zencio_code</th>
                  <th style={s.th}>Presentación / Factor</th>
                  <th style={s.th}>Precio</th>
                  <th style={s.th}>Estado</th>
                  <th style={s.th}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {myCompanyOffers.map(o => (
                  <tr key={o.id}>
                    <td style={s.td}>
                      <div style={{ fontWeight: 600, color: C.white }}>{o.descripcion}</div>
                      <div style={{ fontSize: 11, color: C.muted }}>
                        {o.marca || 'Sin marca'} · Actualizado {o.updatedAt?.slice(0, 10)} · Vig. {o.validUntil}
                      </div>
                    </td>
                    <td style={s.td}>
                      <div style={{ fontFamily: 'monospace', fontSize: 11 }}>
                        <div>FerrePro: {o.ferreSku}</div>
                        {o.supplierSku && <div style={{ color: C.subtle }}>Prov: {o.supplierSku}</div>}
                        <div>Gest: {o.zencioCode || 'Pendiente de homologación'}</div>
                      </div>
                    </td>
                    <td style={s.td}>
                      {o.resourceType === 'material'
                        ? `${o.presentationLabel} (${o.conversionFactor} ${o.gestBaseUnit})`
                        : `Por ${o.contractUnit}`}
                    </td>
                    <td style={s.td}>
                      <strong>{formatMinorUnits(o.priceMinor, o.currencyCode)}</strong>
                      <div style={{ fontSize: 10, color: C.muted }}>{o.ivaIncluido ? 'IVA inc.' : 'Sin IVA'}</div>
                    </td>
                    <td style={s.td}>
                      <span style={s.badge((STATUS_BADGE[o.status] || STATUS_BADGE.paused).color)}>
                        {(STATUS_BADGE[o.status] || STATUS_BADGE.paused).label}
                      </span>
                    </td>
                    <td style={s.td}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button style={s.btn('secondary')} onClick={() => openEditOffer(o)}>
                          <Edit3 size={12} /> Editar
                        </button>
                        <button style={s.btn(o.status === 'published' ? 'danger' : 'green')} onClick={() => handleTogglePublish(o)}>
                          {o.status === 'published' ? <><Pause size={12} /> Pausar</> : <><Play size={12} /> Publicar</>}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MODAL FICHA INFORMATIVA DE PRODUCTO / SERVICIO ── */}
      {detailOffer && (
        <div style={s.modal} onClick={() => setDetailOffer(null)}>
          <div style={{ ...s.card, width: 680, maxWidth: '94vw', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 11, color: C.accent, fontWeight: 700, textTransform: 'uppercase' }}>
                  {detailOffer.familia} · {detailOffer.marca || 'Sin marca'}
                </div>
                <h3 style={{ margin: '4px 0 0', color: C.white, fontSize: 18 }}>{detailOffer.descripcion}</h3>
              </div>
              <button style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 20 }} onClick={() => setDetailOffer(null)}>✕</button>
            </div>

            <div className="mkt-detail-grid">
              <div className="mkt-detail-media">
                <OfferMedia offer={detailOffer} accentColor={C.accent} />
              </div>

              <div className="mkt-detail-specs">
                <div className="mkt-spec-box">
                  <div className="mkt-spec-label">Proveedor</div>
                  <strong>{MARKET_COMPANIES.find(c => c.id === detailOffer.companyId)?.nombre}</strong>
                </div>
                <div className="mkt-spec-box">
                  <div className="mkt-spec-label">Precio publicado</div>
                  <strong style={{ color: C.accent, fontSize: 16 }}>
                    {formatMinorUnits(detailOffer.priceMinor, detailOffer.currencyCode)}
                  </strong>
                  <div style={{ fontSize: 11, color: C.muted }}>{detailOffer.currencyCode}</div>
                </div>
                <div className="mkt-spec-box">
                  <div className="mkt-spec-label">Presentación / Unidad</div>
                  {detailOffer.resourceType === 'material'
                    ? `${detailOffer.presentationLabel} (${detailOffer.conversionFactor} ${detailOffer.gestBaseUnit})`
                    : `Contratación por ${detailOffer.contractUnit}`}
                </div>
                <div className="mkt-spec-box">
                  <div className="mkt-spec-label">IVA / Condición fiscal</div>
                  {detailOffer.ivaIncluido ? 'IVA incluido' : 'IVA excluido'} · {detailOffer.condicionFiscal}
                </div>
                <div className="mkt-spec-box">
                  <div className="mkt-spec-label">SKU FerrePro / Proveedor</div>
                  <code>{detailOffer.ferreSku}</code> {detailOffer.supplierSku ? ` / ${detailOffer.supplierSku}` : ''}
                </div>
                <div className="mkt-spec-box">
                  <div className="mkt-spec-label">zencio_code (Gest)</div>
                  {detailOffer.zencioCode ? (
                    <span style={s.badge(C.blue)}>{detailOffer.zencioCode}</span>
                  ) : (
                    <span style={s.badge(HOMOLOG_BADGE.pendiente_homologacion.color)}>Pendiente de homologación</span>
                  )}
                </div>
                <div className="mkt-spec-box">
                  <div className="mkt-spec-label">Vigencia / Actualización</div>
                  Hasta {detailOffer.validUntil} (act. {detailOffer.updatedAt?.slice(0, 10)})
                </div>
                <div className="mkt-spec-box">
                  <div className="mkt-spec-label">Estado de publicación</div>
                  <span style={s.badge((STATUS_BADGE[detailOffer.status] || STATUS_BADGE.paused).color)}>
                    {(STATUS_BADGE[detailOffer.status] || STATUS_BADGE.paused).label}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
              <button style={s.btn('secondary')} onClick={() => setDetailOffer(null)}>Cerrar ficha</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL CREAR / EDITAR OFERTA DE LA EMPRESA ACTIVA ── */}
      {formModal && (
        <div style={s.modal} onClick={() => setFormModal(null)}>
          <div style={{ ...s.card, width: 600, maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 14px', color: C.white }}>
              {formModal.mode === 'add' ? `Nueva oferta — ${activeCompany.nombre}` : 'Editar oferta'}
            </h3>
            <form onSubmit={handleSaveOffer} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={s.label}>Recurso de catálogo / servicio</label>
                <select
                  style={s.input}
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

              <div style={s.grid(3)}>
                <div>
                  <label style={s.label}>SKU FerrePro</label>
                  <input style={s.input} value={formModal.data.ferreSku} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, ferreSku: e.target.value } }))} required />
                </div>
                <div>
                  <label style={s.label}>SKU Proveedor</label>
                  <input style={s.input} value={formModal.data.supplierSku || ''} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, supplierSku: e.target.value } }))} />
                </div>
                <div>
                  <label style={s.label}>zencio_code (Gest)</label>
                  <input style={s.input} placeholder="Vacío = pendiente" value={formModal.data.zencioCode} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, zencioCode: e.target.value } }))} />
                </div>
              </div>

              <div>
                <label style={s.label}>Descripción comercial</label>
                <input style={s.input} value={formModal.data.descripcion} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, descripcion: e.target.value } }))} required />
              </div>

              {formModal.data.resourceType === 'material' ? (
                <div style={s.grid(3)}>
                  <div>
                    <label style={s.label}>Presentación</label>
                    <input style={s.input} value={formModal.data.presentationLabel} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, presentationLabel: e.target.value } }))} required />
                  </div>
                  <div>
                    <label style={s.label}>Unidad presentación</label>
                    <select style={s.input} value={formModal.data.presentationUnit} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, presentationUnit: e.target.value } }))}>
                      {Object.keys(UNIT_DIMENSIONS).map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={s.label}>Factor a {formModal.data.gestBaseUnit}</label>
                    <input type="number" step="0.01" style={s.input} value={formModal.data.conversionFactor} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, conversionFactor: e.target.value } }))} required />
                  </div>
                </div>
              ) : (
                <div>
                  <label style={s.label}>Unidad de contratación (Mano de obra / Servicio)</label>
                  <select style={s.input} value={formModal.data.contractUnit} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, contractUnit: e.target.value } }))}>
                    <option value="H">Hora (H)</option>
                    <option value="JORNADA">Jornada (JORNADA)</option>
                    <option value="M2">Metro cuadrado (M2)</option>
                    <option value="M3">Metro cúbico (M3)</option>
                    <option value="UN">Unidad (UN)</option>
                    <option value="GL">Global (GL)</option>
                  </select>
                </div>
              )}

              <div style={s.grid(3)}>
                <div>
                  <label style={s.label}>Precio</label>
                  <input type="number" step="0.01" style={s.input} value={formModal.data.priceDecimal} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, priceDecimal: e.target.value } }))} required />
                </div>
                <div>
                  <label style={s.label}>Moneda</label>
                  <select style={s.input} value={formModal.data.currencyCode} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, currencyCode: e.target.value } }))}>
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
                <div>
                  <label style={s.label}>Vigencia hasta</label>
                  <input type="date" style={s.input} value={formModal.data.validUntil} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, validUntil: e.target.value } }))} required />
                </div>
              </div>

              <div style={s.grid(2)}>
                <div>
                  <label style={s.label}>Condición fiscal</label>
                  <input style={s.input} value={formModal.data.condicionFiscal} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, condicionFiscal: e.target.value } }))} required />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 20 }}>
                  <input type="checkbox" checked={Boolean(formModal.data.ivaIncluido)} onChange={e => setFormModal(m => ({ ...m, data: { ...m.data, ivaIncluido: e.target.checked } }))} />
                  <span style={{ fontSize: 12 }}>IVA incluido en el precio</span>
                </div>
              </div>

              {formError && (
                <div style={{ padding: 10, borderRadius: 8, background: `${C.red}20`, color: C.red, fontSize: 12 }}>
                  <AlertTriangle size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                  {formError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                <button type="button" style={s.btn('secondary')} onClick={() => setFormModal(null)}>Cancelar</button>
                <button type="submit" style={s.btn('primary')}>Guardar oferta</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
