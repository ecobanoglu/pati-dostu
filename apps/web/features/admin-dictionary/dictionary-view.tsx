import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { AdminTopBar } from "@/components/layout/admin/admin-top-bar"
import { Link } from "@/i18n/navigation"
import { requireAdmin } from "@/lib/admin"
import { apiServer } from "@/lib/server-api"
import { cn } from "@/lib/utils"

import { CategoriesTab } from "./categories-tab"
import { CitiesTab } from "./cities-tab"
import { FiltersTab } from "./filters-tab"
import { DICTIONARY_TABS, type DictionaryTab, dictionaryHref, parseDictionaryQuery } from "./query"
import { ReasonsTab } from "./reasons-tab"
import { SpeciesTab } from "./species-tab"
import type {
  AdminBreed,
  AdminCategory,
  AdminCity,
  AdminDistrict,
  AdminReason,
  AdminSpecies,
  BannedTermPage,
  ModerationOverview,
} from "./types"

type SearchParams = Record<string, string | string[] | undefined>

/** Sekme başlığı: "Sözlük". */
export async function dictionaryMetadata(): Promise<Metadata> {
  const t = await getTranslations("AdminDictionary")
  return { title: t("title") }
}

/**
 * Admin › Sözlük (tasarım 07-admin/07): üst çubukta "Admin / Sözlük / {sekme}", kartın üstünde sekmeler (Türler ve
 * ırklar, Topluluk kategorileri, Blog kategorileri, Şehir / ilçe, İçerik filtreleri, Red gerekçeleri), altta seçili
 * sekmenin içeriği; İçerik filtrelerinde başlık sekmenin adıdır (tasarım 07-admin/09). Veri sunucuda okunur (önbelleksiz), düzenleme istemci bileşenlerinde. <Suspense> içinde.
 */
export async function DictionaryView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin()
  const state = parseDictionaryQuery(await searchParams)
  const t = await getTranslations("AdminDictionary")
  const tabLabel = t(`tabs.${state.tab}`)

  let content
  if (state.tab === "species") {
    const species = (await apiServer<AdminSpecies[]>("/admin/dictionary/species")) ?? []
    const selected = species.find((s) => s.slug === state.species) ?? species[0] ?? null
    const breeds = selected
      ? ((await apiServer<AdminBreed[]>(`/admin/dictionary/species/${selected.id}/breeds`)) ?? [])
      : []
    content = <SpeciesTab key={selected?.id} species={species} selected={selected} breeds={breeds} />
  } else if (state.tab === "forum") {
    const items = (await apiServer<AdminCategory[]>("/admin/dictionary/forum-categories")) ?? []
    content = <CategoriesTab kind="forum" postType="blog" items={items} />
  } else if (state.tab === "posts") {
    const items = (await apiServer<AdminCategory[]>(`/admin/dictionary/post-categories?type=${state.postType}`)) ?? []
    content = <CategoriesTab key={state.postType} kind="posts" postType={state.postType} items={items} />
  } else if (state.tab === "cities") {
    const cities = (await apiServer<AdminCity[]>("/admin/dictionary/cities")) ?? []
    const selected = cities.find((c) => c.slug === state.city) ?? null
    const districts = selected
      ? ((await apiServer<AdminDistrict[]>(`/admin/dictionary/cities/${selected.id}/districts`)) ?? [])
      : []
    content = <CitiesTab key={selected?.id ?? "none"} cities={cities} selected={selected} districts={districts} />
  } else if (state.tab === "filters") {
    const params = new URLSearchParams({ page: String(state.termPage) })
    if (state.termQuery) params.set("q", state.termQuery)
    if (state.termCategory) params.set("category", state.termCategory)
    const [overview, terms] = await Promise.all([
      apiServer<ModerationOverview>("/admin/moderation"),
      apiServer<BannedTermPage>(`/admin/moderation/terms?${params.toString()}`),
    ])
    if (!overview || !terms) throw new Error("İçerik filtreleri okunamadı")
    content = <FiltersTab key={params.toString()} overview={overview} terms={terms} state={state} />
  } else {
    const items = (await apiServer<AdminReason[]>("/admin/dictionary/rejection-reasons")) ?? []
    content = <ReasonsTab items={items} />
  }

  return (
    <>
      <AdminTopBar
        title={state.tab === "filters" ? tabLabel : t("title")}
        crumbs={[{ label: t("title"), href: "/admin/dictionary" }, { label: tabLabel }]}
      />
      <div className="px-4 py-5 lg:px-7 lg:py-6">
        <section aria-label={t("title")} className="overflow-hidden rounded-card border border-border bg-background">
          <nav aria-label={t("tabsLabel")} className="overflow-x-auto border-b border-border">
            <ul className="flex min-w-max gap-1 px-3">
              {(Object.keys(DICTIONARY_TABS) as DictionaryTab[]).map((tab) => {
                const active = state.tab === tab
                return (
                  <li key={tab}>
                    <Link
                      href={dictionaryHref({ tab })}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex min-h-13 items-center border-b-3 px-3 font-extrabold whitespace-nowrap",
                        active ? "border-primary text-primary" : "border-transparent text-heading hover:text-primary"
                      )}
                    >
                      {t(`tabs.${tab}`)}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          {content}
        </section>
      </div>
    </>
  )
}
