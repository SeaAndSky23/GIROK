import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '../../lib/supabase'
import { fetchAuthorNames, fetchGenres, fetchTagNames } from '../../lib/catalog'
import { coverUrl, removeCover, uploadCover, validateCoverFile } from '../../lib/covers'
import { authorRoleLabel, publicationStatusLabel, workTypeLabel } from '../../lib/labels'
import { slugify } from '../../lib/slug'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import {
  toPayload,
  validate,
  type AuthorRole,
  type AuthorRow,
  type CharacterRow,
  type FormErrors,
  type FormValues,
  type PubStatus,
  type TitleRow,
  type WorkType,
} from './formModel'

const LANGUAGES = [
  { value: 'es', label: 'Español' },
  { value: 'en', label: 'Inglés' },
  { value: 'ko', label: 'Coreano' },
  { value: 'ja', label: 'Japonés' },
  { value: 'zh', label: 'Chino' },
  { value: 'pt', label: 'Portugués' },
  { value: 'fr', label: 'Francés' },
]

function describeError(err: unknown): string {
  const e = err as { code?: string; message?: string } | null
  if (e?.code === '42501') return 'No tienes permiso para guardar obras.'
  if (e?.message?.includes('manhwas_slug_key')) {
    return 'Ya existe otra obra con ese identificador (slug). Cámbialo por uno distinto.'
  }
  if (e?.code === '23505') return 'Hay datos repetidos (por ejemplo, un título duplicado). Revísalos.'
  if (e?.code === '22023' && e.message) return e.message
  return 'No se pudo guardar la obra. Inténtalo de nuevo.'
}

function Section({ title, error, children }: { title: string; error?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line p-5">
      <h2 className="text-xl font-bold">{title}</h2>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {children}
    </section>
  )
}

interface Props {
  id: number | null
  initial: FormValues
}

export function ManhwaForm({ id, initial }: Props) {
  const navigate = useNavigate()
  const [v, setV] = useState<FormValues>(initial)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverError, setCoverError] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [tagDraft, setTagDraft] = useState('')
  const [genres, setGenres] = useState<{ id: number; name: string }[]>([])
  const [knownAuthors, setKnownAuthors] = useState<string[]>([])
  const [knownTags, setKnownTags] = useState<string[]>([])

  useEffect(() => {
    Promise.all([fetchGenres(), fetchAuthorNames(), fetchTagNames()])
      .then(([g, a, t]) => {
        setGenres(g)
        setKnownAuthors(a)
        setKnownTags(t)
      })
      .catch(() => {
        /* las sugerencias son opcionales */
      })
  }, [])

  const preview = useMemo(() => (coverFile ? URL.createObjectURL(coverFile) : null), [coverFile])
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )
  const shownCover = preview ?? coverUrl(v.coverPath)

  function patch(p: Partial<FormValues>) {
    setV((prev) => ({ ...prev, ...p }))
  }

  // Mientras no toques el identificador, se genera solo a partir del título principal
  function applyTitles(titles: TitleRow[]) {
    const primary = titles.find((t) => t.is_primary)?.title ?? ''
    patch(v.slugTouched ? { titles } : { titles, slug: slugify(primary) })
  }
  const updateTitle = (i: number, p: Partial<TitleRow>) =>
    applyTitles(v.titles.map((t, idx) => (idx === i ? { ...t, ...p } : t)))
  const setPrimary = (i: number) => applyTitles(v.titles.map((t, idx) => ({ ...t, is_primary: idx === i })))
  function removeTitle(i: number) {
    const rest = v.titles.filter((_, idx) => idx !== i)
    if (rest.length && !rest.some((t) => t.is_primary)) rest[0] = { ...rest[0], is_primary: true }
    applyTitles(rest)
  }

  const updateAuthor = (i: number, p: Partial<AuthorRow>) =>
    patch({ authors: v.authors.map((a, idx) => (idx === i ? { ...a, ...p } : a)) })
  const updateCharacter = (i: number, p: Partial<CharacterRow>) =>
    patch({ characters: v.characters.map((c, idx) => (idx === i ? { ...c, ...p } : c)) })

  function addTag() {
    const name = tagDraft.trim()
    if (name && !v.tags.some((t) => t.toLowerCase() === name.toLowerCase())) patch({ tags: [...v.tags, name] })
    setTagDraft('')
  }

  function toggleGenre(gid: number) {
    patch({ genreIds: v.genreIds.includes(gid) ? v.genreIds.filter((x) => x !== gid) : [...v.genreIds, gid] })
  }

  function handleCover(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const invalid = validateCoverFile(file)
    if (invalid) {
      setCoverError(invalid)
      return
    }
    setCoverError('')
    setCoverFile(file)
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFormError('')
    const next = validate(v)
    setErrors(next)
    if (Object.keys(next).length > 0) {
      setFormError('Revisa los campos marcados en rojo.')
      return
    }

    setSaving(true)
    let newCover: string | null = null
    try {
      if (coverFile) newCover = await uploadCover(coverFile)
      const coverPath = newCover ?? v.coverPath
      const { error } = await supabase.rpc('save_manhwa', { p: toPayload(v, id, coverPath) })
      if (error) throw error
      // Guardado: ahora sí se borra la portada anterior si fue reemplazada o quitada
      if (initial.coverPath && initial.coverPath !== coverPath) {
        await removeCover(initial.coverPath).catch(() => {})
      }
      navigate('/admin')
    } catch (err) {
      if (newCover) await removeCover(newCover).catch(() => {})
      setFormError(describeError(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {formError && <Alert>{formError}</Alert>}

      <Section title="Portada">
        <div className="flex items-center gap-5">
          <div className="aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-sm border border-line bg-raised">
            {shownCover && <img src={shownCover} alt="Vista previa de la portada" className="h-full w-full object-cover" />}
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex w-fit cursor-pointer items-center rounded-md border border-line bg-surface px-4 py-2 text-sm font-semibold hover:bg-raised has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-celadon">
              {shownCover ? 'Cambiar portada' : 'Subir portada'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleCover} />
            </label>
            {shownCover && (
              <button
                type="button"
                className="w-fit text-sm text-muted hover:text-paper"
                onClick={() => {
                  setCoverFile(null)
                  patch({ coverPath: null })
                }}
              >
                Quitar portada
              </button>
            )}
            <p className="text-xs text-muted">JPG, PNG o WebP. Se recorta en proporción 2:3 automáticamente.</p>
            {coverError && <p className="text-sm text-danger">{coverError}</p>}
          </div>
        </div>
      </Section>

      <Section title="Títulos" error={errors.titles}>
        {v.titles.map((t, i) => (
          <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_9rem_auto_auto]">
            <Input
              label={`Título ${i + 1}`}
              value={t.title}
              maxLength={255}
              onChange={(e) => updateTitle(i, { title: e.target.value })}
            />
            <Select
              label={`Idioma del título ${i + 1}`}
              value={t.language}
              onChange={(e) => updateTitle(i, { language: e.target.value })}
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </Select>
            <label className="flex items-center gap-2 py-2 text-sm">
              <input
                type="radio"
                name="primary-title"
                checked={t.is_primary}
                onChange={() => setPrimary(i)}
                className="accent-celadon"
              />
              Principal
            </label>
            <Button
              type="button"
              variant="ghost"
              disabled={v.titles.length === 1}
              onClick={() => removeTitle(i)}
              aria-label={`Quitar título ${i + 1}`}
            >
              Quitar
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          className="w-fit"
          onClick={() => patch({ titles: [...v.titles, { title: '', language: 'es', is_primary: false }] })}
        >
          Agregar otro título
        </Button>
      </Section>

      <Section title="Datos generales" error={errors.years ?? errors.chapters}>
        <Input
          label="Identificador en la URL (slug)"
          value={v.slug}
          error={errors.slug}
          onChange={(e) => patch({ slug: e.target.value.toLowerCase().trim(), slugTouched: true })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Tipo" value={v.type} onChange={(e) => patch({ type: e.target.value as WorkType })}>
            {Object.entries(workTypeLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Select label="Estado" value={v.status} onChange={(e) => patch({ status: e.target.value as PubStatus })}>
            {Object.entries(publicationStatusLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Año de publicación"
            inputMode="numeric"
            value={v.publicationYear}
            onChange={(e) => patch({ publicationYear: e.target.value.trim() })}
          />
          <Input
            label="Año de finalización"
            inputMode="numeric"
            value={v.endYear}
            onChange={(e) => patch({ endYear: e.target.value.trim() })}
          />
          <Input
            label="Número de capítulos"
            inputMode="numeric"
            value={v.chapterCount}
            onChange={(e) => patch({ chapterCount: e.target.value.trim() })}
          />
        </div>
        <Textarea label="Sinopsis" value={v.synopsis} onChange={(e) => patch({ synopsis: e.target.value })} />
      </Section>

      <Section title="Géneros">
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => (
            <label key={g.id} className="cursor-pointer">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={v.genreIds.includes(g.id)}
                onChange={() => toggleGenre(g.id)}
              />
              <span className="inline-block rounded-full border border-line bg-surface px-3 py-1 text-sm text-muted transition-colors peer-checked:border-celadon peer-checked:bg-celadon peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-celadon">
                {g.name}
              </span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="Etiquetas" error={errors.tags}>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <Input
              label="Nueva etiqueta"
              list="known-tags"
              value={tagDraft}
              maxLength={100}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addTag()
                }
              }}
            />
          </div>
          <Button type="button" variant="secondary" onClick={addTag}>
            Agregar
          </Button>
        </div>
        <datalist id="known-tags">
          {knownTags.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        {v.tags.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {v.tags.map((t) => (
              <li key={t} className="flex items-center gap-1 rounded-sm bg-raised px-2 py-1 text-sm">
                {t}
                <button
                  type="button"
                  aria-label={`Quitar etiqueta ${t}`}
                  className="px-1 text-muted hover:text-danger"
                  onClick={() => patch({ tags: v.tags.filter((x) => x !== t) })}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Autores">
        <datalist id="known-authors">
          {knownAuthors.map((a) => (
            <option key={a} value={a} />
          ))}
        </datalist>
        {v.authors.map((a, i) => (
          <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_12rem_auto]">
            <Input
              label={`Autor ${i + 1}`}
              list="known-authors"
              value={a.name}
              maxLength={150}
              onChange={(e) => updateAuthor(i, { name: e.target.value })}
            />
            <Select
              label={`Rol del autor ${i + 1}`}
              value={a.role}
              onChange={(e) => updateAuthor(i, { role: e.target.value as AuthorRole })}
            >
              {Object.entries(authorRoleLabel).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Button
              type="button"
              variant="ghost"
              aria-label={`Quitar autor ${i + 1}`}
              onClick={() => patch({ authors: v.authors.filter((_, idx) => idx !== i) })}
            >
              Quitar
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          className="w-fit"
          onClick={() => patch({ authors: [...v.authors, { name: '', role: 'story' }] })}
        >
          Agregar autor
        </Button>
      </Section>

      <Section title="Personajes" error={errors.characters}>
        {v.characters.map((c, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-md border border-line p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={`Nombre del personaje ${i + 1}`}
                value={c.name}
                maxLength={150}
                onChange={(e) => updateCharacter(i, { name: e.target.value })}
              />
              <Input
                label="Rol (protagonista, villano…)"
                value={c.role}
                maxLength={100}
                onChange={(e) => updateCharacter(i, { role: e.target.value })}
              />
            </div>
            <Textarea
              label="Descripción"
              value={c.description}
              maxLength={2000}
              onChange={(e) => updateCharacter(i, { description: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              className="w-fit"
              onClick={() => patch({ characters: v.characters.filter((_, idx) => idx !== i) })}
            >
              Quitar personaje
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          className="w-fit"
          onClick={() => patch({ characters: [...v.characters, { name: '', role: '', description: '' }] })}
        >
          Agregar personaje
        </Button>
      </Section>

      <div className="flex gap-3">
        <Button type="submit" loading={saving}>
          Guardar obra
        </Button>
        <Link
          to="/admin"
          className="inline-flex items-center rounded-md px-4 py-2 text-sm font-semibold text-muted hover:text-paper"
        >
          Cancelar
        </Link>
      </div>
    </form>
  )
}
