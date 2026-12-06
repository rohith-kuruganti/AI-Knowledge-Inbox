const DEFAULT_MODEL = 'gemini-embedding-001'
const MAX_INPUTS_PER_REQUEST = 100

export class EmbeddingConfigurationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'EmbeddingConfigurationError'
  }
}

export function getEmbeddingModel() {
  return process.env.GEMINI_EMBEDDING_MODEL || DEFAULT_MODEL
}

function getApiKey() {
  if (!process.env.GEMINI_API_KEY) {
    throw new EmbeddingConfigurationError(
      'Set GEMINI_API_KEY in server/.env, then restart the backend.',
    )
  }
  return process.env.GEMINI_API_KEY
}

export class GeminiApiError extends Error {
  constructor(status, code) {
    super('Gemini embedding request failed.')
    this.name = 'GeminiApiError'
    this.status = status
    this.code = code
  }
}

async function postGemini(method, body) {
  const model = getEmbeddingModel()
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:${method}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': getApiKey(),
    },
    body: JSON.stringify(body),
  })
  const data = await response.json()

  if (!response.ok) {
    throw new GeminiApiError(response.status, data.error?.status || data.error?.code || null)
  }
  return data
}

export async function createEmbeddings(texts, taskType) {
  const model = getEmbeddingModel()
  if (texts.length === 0) return { model, embeddings: [] }

  const embeddings = []
  for (let offset = 0; offset < texts.length; offset += MAX_INPUTS_PER_REQUEST) {
    const batch = texts.slice(offset, offset + MAX_INPUTS_PER_REQUEST)
    const response = await postGemini('batchEmbedContents', {
      requests: batch.map((text) => ({
        model: `models/${model}`,
        content: { parts: [{ text }] },
        taskType,
      })),
    })

    const batchEmbeddings = response.embeddings?.map((result) => result.values)
    if (!batchEmbeddings || batchEmbeddings.length !== batch.length || batchEmbeddings.some((embedding) => !embedding)) {
      throw new Error('Gemini returned an incomplete embedding batch.')
    }
    embeddings.push(...batchEmbeddings)
  }

  return { model, embeddings }
}

export async function createQueryEmbedding(query) {
  const model = getEmbeddingModel()
  const response = await postGemini('embedContent', {
    content: { parts: [{ text: query }] },
    taskType: 'RETRIEVAL_QUERY',
  })
  const embedding = response.embedding?.values
  if (!embedding) throw new Error('Gemini returned an incomplete query embedding.')
  return { model, embedding }
}
