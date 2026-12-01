import React, { useMemo, useState } from 'react'
import { Store, Search, BarChart3, Settings2, Plus, Pause, Play, Edit3, CheckCircle2, AlertTriangle, Building2, Camera } from 'lucide-react'
import { useTheme } from '../ThemeContext'
import { MARKET_COMPANIES } from '../market/companies'
import { OBRA_RESOURCES_REFERENCE, GEST_MASTER_CATALOG_ITEMS } from '../market/gestCatalogRef'
import { UNIT_DIMENSIONS, formatMinorUnits, toMinorUnits, computeNormalizedUnitPriceMinor } from '../market/unitConversions'
import { buildComparisonMatrix, createOfferSnapshot, upsertCompanyOffer } from '../market/marketService'
import { DEFAULT_ORG_ID } from '../market/marketSeed'

const STATUS_BADGE = {
  published: { label: 'Publicada', color: '#22c55e' },
  paused: { label: 'Pausada', color: '#94a3b8' },
}

const HOMOLOG_BADGE = {
  homologado: { label: 'Homologado Gest', color: '#3b82f6' },
  pendiente_homologacion: { label: 'Pendiente homologación', color: '#eab308' },
  pendiente_correccion: { label: 'Pendiente corrección', color: '#ef4444' },
}

export default function Market({
  offers,
  setOffers,
  snapshots,
  setSnapshots,
  activeCompanyId,
  setActiveCompanyId,
}) {
  const { C, s } = useTheme()
  const [subTab, setSubTab] = useState('catalogo') // 'catalogo' | 'comparativa' | 'admin'
  const [search, setSearch] = useState('')
  const [tipoFilter, setTipoFilter] = useState('todos') // 'todos' | 'material' | 'labor'
  const [familiaFilter, setFamiliaFilter] = useState('Todas')
  const [companyFilter, setCompanyFilter] = useState('Todas')
  const [statusFilter, setStatusFilter] = useState('todos')
  const [detailOffer, setDetailOffer] = useState(null)
  const [compareResourceKey, setCompareResourceKey] = useState('MAT-CEM-50')
  const [lastSnapshot, setLastSnapshot] = useState(null)
  const [formModal, setFormModal] = useState(null) // null | { mode: 'add' | 'edit', data }
  const [formError, setFormError] = useState('')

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

  const comparison = useMemo(
    () =>
      buildComparisonMatrix({
        offers,
        companies: MARKET_COMPANIES,
        organizationId: DEFAULT_ORG_ID,
        resourceKey: compareResourceKey,
      }),
    [offers, compareResourceKey]
  )

  const handleSelectForApu = (offerId) => {
    const offer = offers.find(o => o.id === offerId)
    if (!offer) return
    const company = MARKET_COMPANIES.find(c => c.id === offer.companyId)
    const snap = createOfferSnapshot({ offer, company, selectedBy: 'GestObras APU (Prueba)' })
    setLastSnapshot(snap)
    setSnapshots(prev => [snap, ...(prev || []).slice(0, 19)])
  }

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Cabecera Market + Selector de Empresa Activa */}
      <div style={{ ...s.card, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Store size={20} color={C.accent} />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: C.white }}>
              Marketplace MVP — Consulta de Precios para ZencioGest Obras
            </h2>
            <span style={s.badge(C.blue)}>v1.0 Contrato</span>
          </div>
          <div style={{ fontSize: 12, color: C.subtle, marginTop: 4 }}>
            6 empresas proveedoras ficticias independientes · Conserva SKU FerrePro y vincula <code style={{ color: C.accent }}>zencio_code</code> de Gest ({GEST_MASTER_CATALOG_ITEMS.length} códigos Gest confirmados · {OBRA_RESOURCES_REFERENCE.length} recursos de Obra cubiertos).
          </div>
        </div>

        {/* Selector real de empresa proveedora */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: '8px 12px' }}>
          <Building2 size={15} color={C.accent} />
          <div>
            <div style={{ fontSize: 10, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.6 }}>Empresa activa (administración)</div>
            <select
              aria-label="Empresa proveedora activa"
              value={activeCompanyId}
              onChange={e => setActiveCompanyId(e.target.value)}
              style={{ background: 'transparent', border: 'none', color: C.white, fontWeight: 700, fontSize: 13, outline: 'none', cursor: 'pointer' }}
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

      {/* Sub-navegación Market */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button style={s.pill(subTab === 'catalogo')} onClick={() => setSubTab('catalogo')}>
            <Search size={12} style={{ marginRight: 5, verticalAlign: '-2px' }} />
            Catálogo Market ({filteredOffers.length})
          </button>
          <button style={s.pill(subTab === 'comparativa')} onClick={() => setSubTab('comparativa')}>
            <BarChart3 size={12} style={{ marginRight: 5, verticalAlign: '-2px' }} />
            Matriz Comparativa Multiproveedor
          </button>
          <button style={s.pill(subTab === 'admin')} onClick={() => setSubTab('admin')}>
            <Settings2 size={12} style={{ marginRight: 5, verticalAlign: '-2px' }} />
            Administrar: {activeCompany.nombre} ({myCompanyOffers.length})
          </button>
        </div>

        {lastSnapshot && (
          <div style={{ fontSize: 11, color: C.green, background: `${C.green}18`, border: `1px solid ${C.green}40`, borderRadius: 8, padding: '5px 10px' }}>
            ✓ Último snapshot APU: <strong>{lastSnapshot.zencioCode || lastSnapshot.resourceKey}</strong> · {formatMinorUnits(lastSnapshot.normalizedPriceMinor, lastSnapshot.currencyCode)}/{lastSnapshot.unitCode} ({lastSnapshot.companyName})
          </div>
        )}
      </div>

      {/* ── SUBTAB 1: CATÁLOGO MARKET (las 6 empresas en conjunto) ── */}
      {subTab === 'catalogo' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ ...s.card, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: C.muted }} />
              <input
                style={{ ...s.input, paddingLeft: 32 }}
                placeholder="Buscar por nombre, SKU FerrePro, SKU proveedor, zencio_code..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select style={{ ...s.input, width: 170 }} value={tipoFilter} onChange={e => setTipoFilter(e.target.value)}>
              <option value="todos">Todos los tipos</option>
              <option value="material">Materiales e insumos</option>
              <option value="labor">Mano de obra y servicios</option>
            </select>
            <select style={{ ...s.input, width: 200 }} value={familiaFilter} onChange={e => setFamiliaFilter(e.target.value)}>
              {familias.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <select style={{ ...s.input, width: 230 }} value={companyFilter} onChange={e => setCompanyFilter(e.target.value)}>
              <option value="Todas">Todas las empresas (6)</option>
              {MARKET_COMPANIES.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <select style={{ ...s.input, width: 185 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="todos">Todos los estados</option>
              <option value="published">Publicadas</option>
              <option value="paused">Pausadas</option>
              <option value="pendiente">Pendiente homologación</option>
            </select>
          </div>

          <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Recurso / Oferta</th>
                  <th style={s.th}>Empresa Proveedora</th>
                  <th style={s.th}>SKU / zencio_code</th>
                  <th style={s.th}>Presentación / Unidad</th>
                  <th style={s.th}>Precio Oferta</th>
                  <th style={s.th}>Normalizado Gest</th>
                  <th style={s.th}>Estado</th>
                  <th style={s.th}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredOffers.map(o => {
                  const comp = MARKET_COMPANIES.find(c => c.id === o.companyId)
                  const st = STATUS_BADGE[o.status] || STATUS_BADGE.paused
                  const hm = HOMOLOG_BADGE[o.homologationStatus] || HOMOLOG_BADGE.pendiente_homologacion
                  const normMinor = computeNormalizedUnitPriceMinor({
                    priceMinor: o.priceMinor,
                    conversionFactor: o.conversionFactor,
                    resourceType: o.resourceType,
                  })
                  const normUnit = o.resourceType === 'material' ? o.gestBaseUnit : o.contractUnit
                  return (
                    <tr key={o.id}>
                      <td style={s.td}>
                        <div style={{ fontWeight: 600, color: C.white }}>{o.descripcion}</div>
                        <div style={{ fontSize: 11, color: C.muted }}>{o.familia} · {o.marca || 'Sin marca'}</div>
                      </td>
                      <td style={s.td}>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>{comp?.nombre || o.companyId}</div>
                        <div style={{ fontSize: 11, color: C.muted }}>{o.condicionFiscal}</div>
                      </td>
                      <td style={s.td}>
                        <div style={{ fontFamily: 'monospace', fontSize: 11 }}>
                          <div>FerrePro: <strong>{o.ferreSku}</strong></div>
                          {o.supplierSku && <div style={{ color: C.subtle }}>Prov: {o.supplierSku}</div>}
                          <div>
                            Gest:{' '}
                            {o.zencioCode
                              ? <span style={{ color: C.blue, fontWeight: 700 }}>{o.zencioCode}</span>
                              : <span style={{ color: C.yellow }}>Pendiente</span>}
                          </div>
                        </div>
                      </td>
                      <td style={s.td}>
                        <div style={{ fontSize: 12 }}>
                          {o.resourceType === 'material'
                            ? `${o.presentationLabel} (${o.conversionFactor} ${o.gestBaseUnit})`
                            : `Contratación por ${o.contractUnit}`}
                        </div>
                        <div style={{ fontSize: 11, color: C.muted }}>Vigencia: {o.validUntil}</div>
                      </td>
                      <td style={s.td}>
                        <div style={{ fontWeight: 700, color: C.white }}>{formatMinorUnits(o.priceMinor, o.currencyCode)}</div>
                        <div style={{ fontSize: 10, color: C.muted }}>{o.ivaIncluido ? 'IVA inc.' : 'Sin IVA'}</div>
                      </td>
                      <td style={s.td}>
                        <span style={{ fontWeight: 700, color: C.accent }}>
                          {normMinor !== null ? `${formatMinorUnits(normMinor, o.currencyCode)} / ${normUnit}` : 'N/A'}
                        </span>
                      </td>
                      <td style={s.td}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                          <span style={s.badge(st.color)}>{st.label}</span>
                          <span style={s.badge(hm.color)}>{hm.label}</span>
                        </div>
                      </td>
                      <td style={s.td}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button style={s.btn('secondary')} onClick={() => setDetailOffer(o)}>Ficha</button>
                          <button
                            style={s.btn('primary')}
                            onClick={() => {
                              setCompareResourceKey(o.resourceKey)
                              setSubTab('comparativa')
                            }}
                          >
                            Comparar
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filteredOffers.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ ...s.td, textAlign: 'center', color: C.muted, padding: 28 }}>
                      No se encontraron ofertas con los filtros actuales.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── SUBTAB 2: MATRIZ COMPARATIVA MULTIPROVEEDOR ── */}
      {subTab === 'comparativa' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ ...s.card, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ flex: '1 1 360px' }}>
              <label style={s.label}>Material / Recurso de Mano de Obra a comparar</label>
              <select
                aria-label="Recurso a comparar"
                style={s.input}
                value={compareResourceKey}
                onChange={e => setCompareResourceKey(e.target.value)}
              >
                {OBRA_RESOURCES_REFERENCE.map(r => (
                  <option key={r.resourceKey} value={r.resourceKey}>
                    [{r.resourceType === 'material' ? 'Material' : 'Mano de obra/Sub'}] {r.nombre} ({r.gestBaseUnit}) {r.zencioCode ? `— ${r.zencioCode}` : '— Pend. homologación'}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ fontSize: 12, color: C.subtle }}>
              {comparison.allComparable
                ? `Comparación normalizada en unidad base: ${comparison.comparableUnit || 'N/A'}`
                : '⚠️ Atención: existen ofertas con unidades no homogéneas; revisar columna de comparabilidad.'}
            </div>
          </div>

          <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Empresa Proveedora</th>
                  <th style={s.th}>SKU FerrePro / Prov.</th>
                  <th style={s.th}>zencio_code</th>
                  <th style={s.th}>Presentación</th>
                  <th style={s.th}>Factor</th>
                  <th style={s.th}>Precio Oferta</th>
                  <th style={s.th}>Unitario Normalizado</th>
                  <th style={s.th}>IVA / Fiscal</th>
                  <th style={s.th}>Vigencia</th>
                  <th style={s.th}>Obras APU</th>
                </tr>
              </thead>
              <tbody>
                {comparison.rows.map((row, idx) => (
                  <tr key={row.offerId} style={{ background: idx === 0 && row.comparable ? `${C.green}0e` : 'transparent' }}>
                    <td style={s.td}>
                      <div style={{ fontWeight: 700, color: C.white }}>{row.companyName}</div>
                      <div style={{ fontSize: 11, color: C.muted }}>{row.marca}</div>
                    </td>
                    <td style={s.td}>
                      <div style={{ fontFamily: 'monospace', fontSize: 11 }}>
                        <div>{row.ferreSku}</div>
                        {row.supplierSku && <div style={{ color: C.subtle }}>{row.supplierSku}</div>}
                      </div>
                    </td>
                    <td style={s.td}>
                      {row.zencioCode
                        ? <span style={s.badge(C.blue)}>{row.zencioCode}</span>
                        : <span style={s.badge(C.yellow)}>Pendiente</span>}
                    </td>
                    <td style={s.td}>{row.presentationLabel}</td>
                    <td style={s.td}>{row.conversionFactor} {row.gestBaseUnit}</td>
                    <td style={s.td}>{formatMinorUnits(row.priceMinor, row.currencyCode)}</td>
                    <td style={s.td}>
                      {row.comparable
                        ? <strong style={{ color: idx === 0 ? C.green : C.accent }}>{formatMinorUnits(row.normalizedPriceMinor, row.currencyCode)} / {row.gestBaseUnit}</strong>
                        : <span style={{ color: C.red, fontSize: 11 }}>{row.comparabilityNote}</span>}
                    </td>
                    <td style={s.td}>
                      <div style={{ fontSize: 12 }}>{row.ivaIncluido ? 'IVA incluido' : 'IVA excluido'}</div>
                      <div style={{ fontSize: 11, color: C.muted }}>{row.condicionFiscal}</div>
                    </td>
                    <td style={s.td}>
                      <div style={{ fontSize: 11 }}>{row.validUntil}</div>
                      <div style={{ fontSize: 10, color: C.muted }}>{row.updatedAt?.slice(0, 10)}</div>
                    </td>
                    <td style={s.td}>
                      <button style={s.btn('primary')} onClick={() => handleSelectForApu(row.offerId)}>
                        Seleccionar APU
                      </button>
                    </td>
                  </tr>
                ))}
                {comparison.rows.length === 0 && (
                  <tr>
                    <td colSpan={10} style={{ ...s.td, textAlign: 'center', color: C.muted, padding: 24 }}>
                      No hay ofertas publicadas actualmente para este recurso.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {lastSnapshot && (
            <div style={s.card}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Camera size={16} color={C.green} />
                <strong style={{ color: C.white }}>Snapshot Histórico Inmutable generado para GestObras APU</strong>
              </div>
              <pre style={{ margin: 0, padding: 12, background: C.surface, borderRadius: 8, fontSize: 11, color: C.text, overflowX: 'auto' }}>
                {JSON.stringify(lastSnapshot, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* ── SUBTAB 3: ADMINISTRAR OFERTAS DE LA EMPRESA ACTIVA ── */}
      {subTab === 'admin' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ ...s.card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 700, color: C.white }}>
                Administración aislada: {activeCompany.nombre}
              </div>
              <div style={{ fontSize: 12, color: C.subtle }}>
                CUIT {activeCompany.cuit} · {activeCompany.condicionIva} · {activeCompany.ciudad} — Solo podés editar ofertas pertenecientes a esta empresa.
              </div>
            </div>
            <button style={s.btn('primary')} onClick={openNewOffer}>
              <Plus size={14} /> Nueva oferta
            </button>
          </div>

          <div style={{ ...s.card, padding: 0, overflowX: 'auto' }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Descripción</th>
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
                      <div style={{ fontSize: 11, color: C.muted }}>Actualizado: {o.updatedAt?.slice(0, 10)} · Vence: {o.validUntil}</div>
                    </td>
                    <td style={s.td}>
                      <div style={{ fontFamily: 'monospace', fontSize: 11 }}>
                        {o.ferreSku} {o.supplierSku ? `/ ${o.supplierSku}` : ''} · {o.zencioCode || 'Pendiente'}
                      </div>
                    </td>
                    <td style={s.td}>
                      {o.resourceType === 'material'
                        ? `${o.presentationLabel} (${o.conversionFactor} ${o.gestBaseUnit})`
                        : o.contractUnit}
                    </td>
                    <td style={s.td}>
                      <strong>{formatMinorUnits(o.priceMinor, o.currencyCode)}</strong>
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

      {/* ── MODAL FICHA DE OFERTA ── */}
      {detailOffer && (
        <div style={s.modal} onClick={() => setDetailOffer(null)}>
          <div style={{ ...s.card, width: 520, maxWidth: '94vw' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, color: C.white, fontSize: 16 }}>Ficha de Oferta Market</h3>
              <button style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 18 }} onClick={() => setDetailOffer(null)}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12 }}>
              <div><span style={{ color: C.muted }}>Proveedor:</span><br /><strong>{MARKET_COMPANIES.find(c => c.id === detailOffer.companyId)?.nombre}</strong></div>
              <div><span style={{ color: C.muted }}>zencio_code Gest:</span><br /><strong>{detailOffer.zencioCode || 'Pendiente de homologación'}</strong></div>
              <div><span style={{ color: C.muted }}>SKU FerrePro:</span><br /><code>{detailOffer.ferreSku}</code></div>
              <div><span style={{ color: C.muted }}>SKU Proveedor:</span><br /><code>{detailOffer.supplierSku || 'N/A'}</code></div>
              <div><span style={{ color: C.muted }}>Presentación / Unidad:</span><br />{detailOffer.resourceType === 'material' ? `${detailOffer.presentationLabel} (${detailOffer.conversionFactor} ${detailOffer.gestBaseUnit})` : detailOffer.contractUnit}</div>
              <div><span style={{ color: C.muted }}>Precio y Moneda:</span><br /><strong>{formatMinorUnits(detailOffer.priceMinor, detailOffer.currencyCode)}</strong></div>
              <div><span style={{ color: C.muted }}>IVA / Fiscal:</span><br />{detailOffer.ivaIncluido ? 'IVA incluido' : 'IVA excluido'} · {detailOffer.condicionFiscal}</div>
              <div><span style={{ color: C.muted }}>Actualización / Vigencia:</span><br />{detailOffer.updatedAt?.slice(0, 10)} / {detailOffer.validUntil}</div>
            </div>
            <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button style={s.btn('secondary')} onClick={() => setDetailOffer(null)}>Cerrar</button>
              <button
                style={s.btn('primary')}
                onClick={() => {
                  setCompareResourceKey(detailOffer.resourceKey)
                  setDetailOffer(null)
                  setSubTab('comparativa')
                }}
              >
                Ver Matriz Comparativa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL CREAR / EDITAR OFERTA ── */}
      {formModal && (
        <div style={s.modal} onClick={() => setFormModal(null)}>
          <div style={{ ...s.card, width: 600, maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 14px', color: C.white }}>
              {formModal.mode === 'add' ? `Nueva oferta — ${activeCompany.nombre}` : 'Editar oferta'}
            </h3>
            <form onSubmit={handleSaveOffer} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={s.label}>Recurso de Obra / Catálogo</label>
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
