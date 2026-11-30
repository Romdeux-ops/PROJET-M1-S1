import { api, unwrap } from '@/lib/api/client'

import type { AddSetInput, CreateSessionInput, PersonalRecord, TrainingSession } from '../schemas'

function toSessionBody(input: CreateSessionInput) {
  return {
    title: input.title,
    performedAt: new Date(input.performedAt).toISOString(),
    durationMinutes: input.durationMinutes,
    notes: input.notes || undefined,
  }
}

/**
 * Contrat du module training (backend) :
 *   GET    /api/training/sessions                   -> PageResponse<TrainingSession> (tri date desc ; .content extrait cote client, size=100)
 *   GET    /api/training/sessions/{id}               -> TrainingSession
 *   POST   /api/training/sessions                    -> TrainingSession (201)
 *   DELETE /api/training/sessions/{id}               -> 204
 *   POST   /api/training/sessions/{id}/sets          -> TrainingSession (ajoute une serie, met a jour les records)
 *   DELETE /api/training/sessions/{id}/sets/{setId}  -> TrainingSession
 *   GET    /api/training/personal-records            -> PersonalRecord[]
 */
const EXPORT_PAGE_SIZE = 100
/** Garde-fou : 5 000 séances, bien au-delà d'un carnet réel, pour ne jamais boucler sur une réponse anormale. */
const EXPORT_MAX_PAGES = 50

export const trainingApi = {
  /** Toutes les séances, page après page (le serveur plafonne chaque page à 100). Sert aux exports. */
  listAll: async () => {
    const sessions: TrainingSession[] = []
    for (let page = 0; page < EXPORT_MAX_PAGES; page += 1) {
      const result = await unwrap(
        api.GET('/api/training/sessions', { params: { query: { page, size: EXPORT_PAGE_SIZE } } }),
      )
      sessions.push(...((result.content ?? []) as TrainingSession[]))
      if (page + 1 >= (result.totalPages ?? 1)) break
    }
    return sessions
  },
  list: async () => {
    const page = await unwrap(
      api.GET('/api/training/sessions', { params: { query: { size: 100 } } }),
    )
    return (page.content ?? []) as TrainingSession[]
  },
  get: (sessionId: string) =>
    unwrap(
      api.GET('/api/training/sessions/{sessionId}', { params: { path: { sessionId } } }),
    ) as Promise<TrainingSession>,
  create: (input: CreateSessionInput) =>
    unwrap(
      api.POST('/api/training/sessions', { body: toSessionBody(input) }),
    ) as Promise<TrainingSession>,
  remove: (sessionId: string) =>
    unwrap(api.DELETE('/api/training/sessions/{sessionId}', { params: { path: { sessionId } } })),
  addSet: (sessionId: string, input: AddSetInput) =>
    unwrap(
      api.POST('/api/training/sessions/{sessionId}/sets', {
        params: { path: { sessionId } },
        body: input,
      }),
    ) as Promise<TrainingSession>,
  removeSet: (sessionId: string, setId: string) =>
    unwrap(
      api.DELETE('/api/training/sessions/{sessionId}/sets/{setId}', {
        params: { path: { sessionId, setId } },
      }),
    ) as Promise<TrainingSession>,
  personalRecords: () =>
    unwrap(api.GET('/api/training/personal-records')) as Promise<PersonalRecord[]>,
}
