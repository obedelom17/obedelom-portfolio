import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpRight,
  Check,
  Copy,
  Github,
  MapPin,
  MessageCircle,
  Share2,
  UserPlus,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-context";
import { EMAIL, GITHUB_URL, PHONE_DISPLAY, WHATSAPP_URL } from "@/lib/content";
import { submitContact } from "@/lib/contact.functions";
import { contactSchema } from "@/lib/contact.schema";
import { confetti } from "@/lib/confetti";
import { play } from "@/lib/sound";

const field =
  "mt-2 w-full rounded-xl border border-input bg-background/60 px-4 py-3 text-foreground outline-hidden transition-colors placeholder:text-muted-foreground/60 focus:border-primary";
const chip =
  "label-mono inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 transition-colors hover:border-primary hover:text-primary";

export function ContactApp() {
  const { t, lang } = useApp();
  const c = t.contact;
  const formRef = useRef<HTMLFormElement>(null);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const send = useServerFn(submitContact);
  const mutation = useMutation({ mutationFn: send });

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      play("pop");
      toast(c.emailCopied);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: c.shareTitle, url });
      else {
        await navigator.clipboard.writeText(url);
        toast(c.linkCopied);
      }
    } catch {
      /* share cancelled */
    }
  };

  const saveContact = () => {
    const card = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:AGBEBAVI;Elom Obed;;;",
      "FN:AGBEBAVI Elom Obed",
      "TITLE:Ingénieur en informatique",
      "TEL;TYPE=CELL:+22897459518",
      `EMAIL:${EMAIL}`,
      `URL:${window.location.origin}`,
      "ADR;TYPE=WORK:;;;Lomé;;;Togo",
      "END:VCARD",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([card], { type: "text/vcard;charset=utf-8" }));
    a.download = "elom-obed-agbebavi.vcf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(c.contactSaved);
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    const data = new FormData(e.currentTarget);
    const parsed = contactSchema.safeParse({
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      website: String(data.get("website") ?? ""),
      lang,
    });
    if (!parsed.success) {
      setError(c.form.invalid);
      return;
    }
    mutation.mutate(
      { data: parsed.data },
      {
        onSuccess: (result) => {
          if (!result.ok) {
            setError(c.form.error);
            return;
          }
          const rect = formRef.current?.getBoundingClientRect();
          if (rect) confetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
          play("success");
          setSent(true);
        },
        onError: () => {
          play("error");
          setError(c.form.error);
        },
      },
    );
  };

  return (
    <div className="grid gap-8 p-5 @3xl:grid-cols-12 @3xl:p-8">
      <div className="@3xl:col-span-5">
        <h2 className="font-display text-3xl font-black uppercase leading-[0.95]">{c.title}</h2>
        <p className="mt-3 text-muted-foreground">{c.text}</p>
        <a
          href={`mailto:${EMAIL}`}
          className="mt-6 block break-words border-b border-primary pb-1 font-accent text-xl font-medium tracking-tight hover:text-primary"
        >
          {EMAIL}
        </a>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={copyEmail} className={chip}>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? c.copied : c.copy}
          </button>
          <button type="button" onClick={share} className={chip}>
            <Share2 className="h-3.5 w-3.5" />
            {c.share}
          </button>
          <button type="button" onClick={saveContact} className={chip}>
            <UserPlus className="h-3.5 w-3.5" />
            {c.saveContact}
          </button>
        </div>
        <dl className="mt-6">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-t border-border py-4">
            <dt className="label-mono flex w-28 items-center gap-2 text-muted-foreground">
              <MessageCircle className="h-4 w-4 text-primary" /> WhatsApp
            </dt>
            <dd>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="font-semibold hover:text-primary"
              >
                {PHONE_DISPLAY}
              </a>
            </dd>
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-t border-border py-4">
            <dt className="label-mono flex w-28 items-center gap-2 text-muted-foreground">
              <Github className="h-4 w-4 text-primary" /> GitHub
            </dt>
            <dd>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="font-semibold hover:text-primary"
              >
                github.com/obedelom17
              </a>
            </dd>
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-y border-border py-4">
            <dt className="label-mono flex w-28 items-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4 text-primary" /> {c.location}
            </dt>
            <dd className="font-semibold">Lomé, Togo</dd>
          </div>
        </dl>
      </div>

      <div className="@3xl:col-span-7">
        <div className="rounded-2xl border border-border bg-card p-5 @3xl:p-7">
          {sent ? (
            <div className="flex min-h-72 flex-col items-start justify-center" role="status">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-7 w-7" />
              </span>
              <h3 className="mt-5 font-display text-2xl font-black uppercase">
                {c.form.successTitle}
              </h3>
              <p className="mt-2 text-muted-foreground">{c.form.successText}</p>
              <button type="button" onClick={() => setSent(false)} className={`${chip} mt-6`}>
                {c.form.again}
              </button>
            </div>
          ) : (
            <form
              ref={formRef}
              onSubmit={onSubmit}
              noValidate
              className="relative grid gap-4 @xl:grid-cols-2"
            >
              <label className="label-mono text-muted-foreground">
                {c.form.name}
                <input
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  placeholder={c.form.namePlaceholder}
                  className={`${field} font-sans text-base normal-case tracking-normal`}
                />
              </label>
              <label className="label-mono text-muted-foreground">
                {c.form.email}
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={200}
                  placeholder={c.form.emailPlaceholder}
                  className={`${field} font-sans text-base normal-case tracking-normal`}
                />
              </label>
              <label className="label-mono text-muted-foreground @xl:col-span-2">
                {c.form.message}
                <textarea
                  name="message"
                  required
                  rows={6}
                  maxLength={4000}
                  placeholder={c.form.messagePlaceholder}
                  className={`${field} resize-none font-sans text-base normal-case tracking-normal`}
                />
              </label>
              <input
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                className="absolute -left-[9999px] h-0 w-0 opacity-0"
              />
              {error && (
                <p role="alert" className="text-sm text-destructive @xl:col-span-2">
                  {error}
                </p>
              )}
              <div className="@xl:col-span-2">
                <button
                  type="submit"
                  disabled={mutation.isPending}
                  className="group flex items-center gap-3 rounded-full bg-primary py-1.5 pl-6 pr-1.5 font-semibold text-primary-foreground disabled:opacity-60"
                >
                  {mutation.isPending ? c.form.sending : c.form.send}
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-foreground text-primary transition-transform group-hover:rotate-45">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
