import { getPendingChunks, invalidateEmbeddingsForModel, saveChunkEmbeddings } from '../storage/itemRepository.js'
import { createEmbeddings, getEmbeddingModel } from './embeddingService.js'

export async function embedPendingChunks(itemId = null) {
  invalidateEmbeddingsForModel(getEmbeddingModel())
  const pendingChunks = getPendingChunks(itemId)
  if (pendingChunks.length === 0) {
    return { embeddedChunks: 0, model: getEmbeddingModel() }
  }

  const { model, embeddings } = await createEmbeddings(
    pendingChunks.map((chunk) => chunk.content),
    'RETRIEVAL_DOCUMENT',
  )
  saveChunkEmbeddings(pendingChunks.map((chunk, index) => ({
    id: chunk.id,
    embedding: embeddings[index],
    model,
  })))

  return { embeddedChunks: pendingChunks.length, model }
}
