import { getEmbeddedChunks } from '../storage/itemRepository.js'
import { createEmbeddings } from './embeddingService.js'

function cosineSimilarity(left, right) {
  if (left.length !== right.length || left.length === 0) return -1

  let dotProduct = 0
  let leftMagnitude = 0
  let rightMagnitude = 0
  for (let index = 0; index < left.length; index += 1) {
    dotProduct += left[index] * right[index]
    leftMagnitude += left[index] * left[index]
    rightMagnitude += right[index] * right[index]
  }

  if (leftMagnitude === 0 || rightMagnitude === 0) return -1
  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude))
}

export async function searchChunks(query, limit = 4) {
  const chunks = getEmbeddedChunks()
  if (chunks.length === 0) return []

  const { embeddings } = await createEmbeddings([query])
  const queryEmbedding = embeddings[0]

  return chunks
    .map(({ embedding, ...chunk }) => ({
      ...chunk,
      similarity: cosineSimilarity(queryEmbedding, embedding),
    }))
    .filter((result) => result.similarity >= 0)
    .sort((left, right) => right.similarity - left.similarity)
    .slice(0, limit)
}
