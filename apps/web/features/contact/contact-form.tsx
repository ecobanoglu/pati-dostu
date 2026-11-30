"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import {
  CONTACT_MESSAGE_MAX,
  CONTACT_MESSAGE_MIN,
  type ContactFormInput,
  contactFormSchema,
  contactTopics,
} from "@pati-dostu/validators"
import { CheckCircle2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"

import { Checkbox } from "@/components/form/checkbox"
import { Field } from "@/components/form/field"
import { Input, Select, Textarea } from "@/components/form/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { apiFetch } from "@/lib/api-browser"
import { useErrorMessage } from "@/lib/errors"
import { useResolved } from "@/lib/use-resolved"

/**
 * İletişim formu (tasarım 06-genel-sayfalar/04, 10): konu, ad soyad, e-posta ("Yanıtı bu adrese göndeririz"),
 * isteğe bağlı ilgili ilan bağlantısı, mesaj (en az 20 karakter, sayaç), KVKK aydınlatma metni onayı. Doğrulama API
 * ile aynı şemayla; içerik filtresine takılırsa nedeni mesaj alanının altında, istek sınırı / ağ hatası formun
 * üstünde gösterilir. Gönderilince teşekkür kutusu ("Yeni mesaj gönder" formu sıfırlar). Giriş yapmış kullanıcının
 * adı ve e-postası hazır gelir (değiştirilebilir).
 */
export function ContactForm({ defaults }: { defaults?: Promise<{ name: string; email: string } | undefined> }) {
  const t = useTranslations("Contact")
  const errorMessage = useErrorMessage()
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const successRef = useRef<HTMLDivElement>(null)

  const user = useResolved(defaults, undefined)
  const initial = {
    topic: "general" as const,
    name: user?.name ?? "",
    email: user?.email ?? "",
    listing: "",
    message: "",
  }
  const form = useForm<ContactFormInput>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { ...initial, kvkk: false as unknown as true },
  })

  // Üyenin adı / e-postası sonradan gelir: yalnız kullanıcının henüz dokunmadığı boş alanları doldur.
  useEffect(() => {
    if (!user) return
    for (const key of ["name", "email"] as const) {
      if (!form.getFieldState(key).isDirty && !form.getValues(key)) form.setValue(key, user[key])
    }
  }, [user, form])
  const { errors, isSubmitting } = form.formState
  const message = useWatch({ control: form.control, name: "message" }) ?? ""
  /** Alan hatasının çevirisi. */
  const fieldError = (name: keyof ContactFormInput) => errors[name] && errorMessage(errors[name]?.message)

  /** Formu API'ye gönderir. */
  async function onSubmit(values: ContactFormInput) {
    setFormError(null)
    const { error } = await apiFetch<void>("/contact", { method: "POST", body: JSON.stringify(values) })
    if (error) {
      if (error.code === "CONTENT_BLOCKED") {
        const field = error.details?.field === "name" ? "name" : "message"
        // Alan hatası çeviri anahtarı olarak saklanır (fieldError çevirir): CONTENT_BLOCKED_BANNED_TERM gibi.
        const reason = error.details?.reason
        const code = typeof reason === "string" ? `CONTENT_BLOCKED_${reason.toUpperCase()}` : "CONTENT_BLOCKED"
        form.setError(field, { message: code }, { shouldFocus: true })
        return
      }
      setFormError(errorMessage(error.code, error.details))
      return
    }
    setSent(true)
  }

  // Gönderildikten sonra odak teşekkür kutusuna taşınır (ekran okuyucu sonucu duyar, klavye oradan devam eder).
  useEffect(() => {
    if (sent) successRef.current?.focus()
  }, [sent])

  /** Teşekkür kutusundan yeni mesaj: form sıfırlanır (ad ve e-posta kalır). */
  function again() {
    const { name, email } = form.getValues()
    form.reset({ ...initial, name, email, kvkk: false as unknown as true })
    setSent(false)
  }

  if (sent) {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="grid justify-items-start gap-3 focus:outline-none">
        <CheckCircle2 aria-hidden="true" className="size-10 text-success" />
        <h2 className="text-h4 font-extrabold text-heading">{t("sentTitle")}</h2>
        <p className="leading-7 text-body">{t("sentText")}</p>
        <Button type="button" variant="outline" onClick={again}>
          {t("sendAnother")}
        </Button>
      </div>
    )
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <h2 className="text-h4 font-extrabold text-heading">{t("formTitle")}</h2>
      {formError && (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <Field id="contact-topic" label={t("topic")} required error={fieldError("topic")}>
        {(control) => (
          <Select {...control} {...form.register("topic")}>
            {contactTopics.map((topic) => (
              <option key={topic} value={topic}>
                {t(`topics.${topic}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="contact-name" label={t("name")} required error={fieldError("name")}>
          {(control) => <Input {...control} autoComplete="name" maxLength={80} {...form.register("name")} />}
        </Field>
        <Field id="contact-email" label={t("email")} required description={t("emailHint")} error={fieldError("email")}>
          {(control) => (
            <Input
              {...control}
              type="email"
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              {...form.register("email")}
            />
          )}
        </Field>
      </div>
      <Field id="contact-listing" label={t("listing")} description={t("listingHint")} error={fieldError("listing")}>
        {(control) => (
          <Input
            {...control}
            inputMode="url"
            placeholder={t("listingPlaceholder")}
            maxLength={300}
            {...form.register("listing")}
          />
        )}
      </Field>
      <Field
        id="contact-message"
        label={t("message")}
        required
        description={t("messageHint", {
          min: CONTACT_MESSAGE_MIN,
          count: message.trim().length,
          max: CONTACT_MESSAGE_MAX,
        })}
        error={fieldError("message")}
      >
        {(control) => <Textarea {...control} rows={7} maxLength={CONTACT_MESSAGE_MAX} {...form.register("message")} />}
      </Field>
      <Checkbox
        id="contact-kvkk"
        error={fieldError("kvkk") || undefined}
        label={t.rich("kvkk", {
          link: (chunks) => (
            <Link
              href={{ pathname: "/legal/[slug]", params: { slug: "kvkk" } }}
              target="_blank"
              className="text-primary underline"
            >
              {chunks}
            </Link>
          ),
        })}
        {...form.register("kvkk")}
      />
      <div>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? t("sending") : t("submit")}
        </Button>
      </div>
    </form>
  )
}
