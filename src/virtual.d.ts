declare module 'virtual:faza-content' {
  export interface RawTopicMeta {
    id: string
    frontmatter: Record<string, any>
    citedSources: string[]
    body?: string
  }
  export const isSingleMode: boolean
  export const topicMetaList: RawTopicMeta[]
  export const eagerRawSvgs: Record<string, string> | null
  export function loadRawTopic(id: string): Promise<string | undefined>
  export function loadRawSvg(lang: 'ru' | 'en', file: string): Promise<string | undefined>
  export function loadEnCore(): Promise<Record<string, string>>
  export function loadEnTopic(id: string): Promise<Record<string, string>>
}

declare module 'virtual:faza-en-core' {
  const dict: Record<string, string>
  export default dict
}

declare module 'virtual:faza-en-loader' {
  export function loadEnCore(): Promise<Record<string, string>>
}
