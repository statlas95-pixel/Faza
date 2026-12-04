import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import YAML from 'yaml'

function fazaSplitPlugin(mode: string): Plugin {
  const isSingle = mode === 'single'
  const rootDir = process.cwd()
  const topicsDir = path.join(rootDir, 'content', 'topics')
  const enPath = path.join(rootDir, 'content', 'locales', 'en.json')

  const VIRTUAL_CONTENT = 'virtual:faza-content'
  const RESOLVED_CONTENT = '\0' + VIRTUAL_CONTENT
  const VIRTUAL_EN_CORE = 'virtual:faza-en-core'
  const RESOLVED_EN_CORE = '\0' + VIRTUAL_EN_CORE
  const VIRTUAL_EN_LOADER = 'virtual:faza-en-loader'
  const RESOLVED_EN_LOADER = '\0' + VIRTUAL_EN_LOADER
  const EN_TOPIC_PREFIX = 'virtual:faza-en-topic/'
  const RESOLVED_EN_TOPIC_PREFIX = '\0' + EN_TOPIC_PREFIX

  let cachedEnSplit: { core: Record<string, string>; perTopic: Map<string, Record<string, string>> } | null = null

  function extractCitedSources(body: string): string[] {
    const out: string[] = []
    for (const m of body.matchAll(/\[@([^\]]+)\]/g)) {
      for (const raw of m[1].split(';')) {
        const id = raw.trim().replace(/^@/, '')
        if (id && !out.includes(id)) out.push(id)
      }
    }
    return out
  }

  function readAllTopicMeta() {
    const files = fs.readdirSync(topicsDir).filter((f) => f.endsWith('.md')).sort()
    return files.map((file) => {
      const raw = fs.readFileSync(path.join(topicsDir, file), 'utf8')
      const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
      if (!m) throw new Error(`Missing frontmatter in ${file}`)
      const fm = YAML.parse(m[1]) as Record<string, any>
      const body = m[2]
      const id = String(fm.id ?? file.replace(/\.md$/, ''))
      return {
        id,
        file,
        frontmatter: fm,
        citedSources: extractCitedSources(body),
        ...(isSingle ? { body } : {}),
      }
    })
  }

  function getEnSplit() {
    if (cachedEnSplit) return cachedEnSplit
    const en = JSON.parse(fs.readFileSync(enPath, 'utf8')) as Record<string, string>
    if (isSingle) {
      cachedEnSplit = { core: en, perTopic: new Map() }
      return cachedEnSplit
    }

    // Collect every key used in topic bodies per topic
    const bodyKeysByTopic = new Map<string, Set<string>>()
    const allBodyKeys = new Set<string>()
    const nonBodyKeys = new Set<string>()

    const addLines = (target: Set<string>, s: unknown) => {
      if (typeof s !== 'string') return
      for (const line of s.split('\n')) {
        const k = line.trim()
        if (k) target.add(k)
      }
    }
    const walkYaml = (target: Set<string>, val: unknown) => {
      if (typeof val === 'string') addLines(target, val)
      else if (Array.isArray(val)) val.forEach((v) => walkYaml(target, v))
      else if (val && typeof val === 'object') Object.values(val).forEach((v) => walkYaml(target, v))
    }

    for (const file of fs.readdirSync(topicsDir).filter((f) => f.endsWith('.md'))) {
      const raw = fs.readFileSync(path.join(topicsDir, file), 'utf8')
      const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
      if (!m) continue
      const fm = YAML.parse(m[1]) as Record<string, any>
      const id = String(fm.id ?? file.replace(/\.md$/, ''))
      walkYaml(nonBodyKeys, fm)
      const bSet = new Set<string>()
      addLines(bSet, m[2])
      bodyKeysByTopic.set(id, bSet)
      for (const k of bSet) allBodyKeys.add(k)
    }

    for (const file of fs.readdirSync(path.join(rootDir, 'content', 'labs')).filter((f) => f.endsWith('.yaml'))) {
      walkYaml(nonBodyKeys, YAML.parse(fs.readFileSync(path.join(rootDir, 'content', 'labs', file), 'utf8')))
    }
    for (const file of fs.readdirSync(path.join(rootDir, 'content')).filter((f) => f.endsWith('.yaml'))) {
      walkYaml(nonBodyKeys, YAML.parse(fs.readFileSync(path.join(rootDir, 'content', file), 'utf8')))
    }

    // Keys that belong ONLY to topic bodies go into per-topic lazy EN chunks; everything else stays in core.
    const core: Record<string, string> = {}
    for (const [k, v] of Object.entries(en)) {
      if (!allBodyKeys.has(k) || nonBodyKeys.has(k)) {
        core[k] = v
      }
    }

    const perTopic = new Map<string, Record<string, string>>()
    for (const [id, bSet] of bodyKeysByTopic.entries()) {
      const slice: Record<string, string> = {}
      for (const k of bSet) {
        if (Object.prototype.hasOwnProperty.call(en, k) && !Object.prototype.hasOwnProperty.call(core, k)) {
          slice[k] = en[k]
        }
      }
      perTopic.set(id, slice)
    }

    cachedEnSplit = { core, perTopic }
    return cachedEnSplit
  }

  return {
    name: 'faza-content-split',
    handleHotUpdate(ctx) {
      if (ctx.file.includes(`${path.sep}content${path.sep}`)) {
        cachedEnSplit = null
      }
    },
    resolveId(id) {
      if (id === VIRTUAL_CONTENT) return RESOLVED_CONTENT
      if (id === VIRTUAL_EN_CORE) return RESOLVED_EN_CORE
      if (id === VIRTUAL_EN_LOADER) return RESOLVED_EN_LOADER
      if (id.startsWith(EN_TOPIC_PREFIX)) return '\0' + id
      return null
    },
    load(id) {
      if (id === RESOLVED_EN_LOADER) {
        return isSingle
          ? `import enAll from '/content/locales/en.json'; export async function loadEnCore() { return enAll; }`
          : `export async function loadEnCore() { const mod = await import(${JSON.stringify(VIRTUAL_EN_CORE)}); return mod.default; }`
      }
      if (id === RESOLVED_EN_CORE) {
        const { core } = getEnSplit()
        return `export default ${JSON.stringify(core)};`
      }
      if (id.startsWith(RESOLVED_EN_TOPIC_PREFIX)) {
        const topicId = id.slice(RESOLVED_EN_TOPIC_PREFIX.length)
        const { perTopic } = getEnSplit()
        return `export default ${JSON.stringify(perTopic.get(topicId) ?? {})};`
      }
      if (id === RESOLVED_CONTENT) {
        const metas = readAllTopicMeta()
        if (isSingle) {
          return `
const mediaRawSvgs = import.meta.glob(['/content/media/*.svg', '/content/locales/en/media/*.svg'], { query: '?raw', import: 'default', eager: true });
import enAll from '/content/locales/en.json';
export const isSingleMode = true;
export const topicMetaList = ${JSON.stringify(metas.map(({ id: tid, frontmatter, citedSources, body }) => ({ id: tid, frontmatter, citedSources, body })))};
export const eagerRawSvgs = mediaRawSvgs;
export async function loadRawTopic(id) {
  const hit = topicMetaList.find((t) => t.id === id);
  return hit ? hit.body : undefined;
}
export async function loadRawSvg(lang, file) {
  return (lang === 'en' && mediaRawSvgs['/content/locales/en/media/' + file]) || mediaRawSvgs['/content/media/' + file];
}
export async function loadEnCore() { return enAll; }
export async function loadEnTopic() { return {}; }
`
        }

        const enTopicSwitch = metas
          .map((m) => `  ${JSON.stringify(m.id)}: () => import(${JSON.stringify(EN_TOPIC_PREFIX + m.id)}).then((x) => x.default),`)
          .join('\n')
        const idToFile = Object.fromEntries(metas.map((m) => [m.id, `/content/topics/${m.file}`]))

        return `
const lazyTopics = import.meta.glob('/content/topics/*.md', { query: '?raw', import: 'default' });
const lazySvgs = import.meta.glob(['/content/media/*.svg', '/content/locales/en/media/*.svg'], { query: '?raw', import: 'default' });
const idToTopicPath = ${JSON.stringify(idToFile)};
const enTopicLoaders = {
${enTopicSwitch}
};
export const isSingleMode = false;
export const topicMetaList = ${JSON.stringify(metas.map(({ id: tid, frontmatter, citedSources }) => ({ id: tid, frontmatter, citedSources })))};
export const eagerRawSvgs = null;
export async function loadRawTopic(id) {
  const p = idToTopicPath[id];
  const loader = p ? lazyTopics[p] : undefined;
  if (!loader) return undefined;
  const raw = await loader();
  const m = raw.match(/^---\\r?\\n([\\s\\S]*?)\\r?\\n---\\r?\\n([\\s\\S]*)$/);
  return m ? m[2] : raw;
}
export async function loadRawSvg(lang, file) {
  const enLoader = lang === 'en' ? lazySvgs['/content/locales/en/media/' + file] : undefined;
  if (enLoader) return await enLoader();
  const ruLoader = lazySvgs['/content/media/' + file];
  return ruLoader ? await ruLoader() : undefined;
}
export async function loadEnCore() {
  const mod = await import(${JSON.stringify(VIRTUAL_EN_CORE)});
  return mod.default;
}
export async function loadEnTopic(id) {
  const loader = enTopicLoaders[id];
  return loader ? await loader() : {};
}
`
      }
      return null
    },
  }
}

// npm run build        — обычная сборка для сервера: мелкие ленивые чанки с хэшами, кэшируются браузером.
// npm run build:single — всё приложение одним файлом dist-single/index.html: открыть двойным щелчком или переслать.
export default defineConfig(({ mode }) => ({
  base: mode === 'single' ? './' : '/',
  plugins: [fazaSplitPlugin(mode), react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: mode === 'single'
    ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 20000 }
    : {
        chunkSizeWarningLimit: 2500,
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (id.includes('node_modules')) {
                if (id.includes('katex')) return 'vendor-katex'
                if (id.includes('markdown-it') || id.includes('yaml')) return 'vendor-parsers'
                if (id.includes('react')) return 'vendor-react'
              }
              return undefined
            },
          },
        },
      },
  server: { open: true, proxy: { '/api': 'http://localhost:8787' } },
}))
