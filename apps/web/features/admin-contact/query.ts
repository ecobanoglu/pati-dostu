import type { ContactStatus } from "@pati-dostu/validators"

type SearchParams = Record<string, string | string[] | undefined>

/** Durum ↔ adresteki Türkçe karşılığı (yeni varsayılan, yazılmaz). */
const STATUS_PARAM = { read: "okundu", replied: "yanitlandi" } as const

/** İletişim kutusunun adres durumu: `durum`, `mesaj` (seçili kimlik), `sayfa`. */
export type ContactInboxState = { status: ContactStatus; selected: string | null; page: number }

/** Tek değerli sorgu parametresi. */
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Adresten durum (bilinmeyen değerler yok sayılır). */
export function parseContactQuery(sp: SearchParams): ContactInboxState {
  const durum = one(sp.durum)
  const id = one(sp.mesaj)
  const page = Number(one(sp.sayfa))
  return {
    status: durum === STATUS_PARAM.read ? "read" : durum === STATUS_PARAM.replied ? "replied" : "new",
    selected: id && /^[0-9a-f-]{36}$/i.test(id) ? id : null,
    page: Number.isInteger(page) && page > 1 && page <= 1000 ? page : 1,
  }
}

/** Durumdan sayfa adresi (varsayılanlar yazılmaz). */
export function contactHref(state: ContactInboxState) {
  const query: Record<string, string> = {}
  if (state.status !== "new") query.durum = STATUS_PARAM[state.status]
  if (state.selected) query.mesaj = state.selected
  if (state.page > 1) query.sayfa = String(state.page)
  return { pathname: "/admin/contact" as const, query }
}
