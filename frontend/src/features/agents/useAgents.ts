import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api, unwrap, type Schemas } from '../../api/client'
import { useToast } from '../../components/ui/useToast'
import { changes, forEditing } from '../../lib/editing'
import { text, useApiForm } from '../../lib/useApiForm'
import { useDebounced } from '../../lib/useDebounced'
import { useUrlFilters } from '../../lib/useUrlFilters'

export type Agent = Schemas['Agent']

/** The agent list with its filters, which live in the address. */
export function useAgentList() {
  const { filters, page, ...url } = useUrlFilters(['q', 'status'])
  const query = {
    q: useDebounced(filters.q) || undefined,
    status: (filters.status || undefined) as Agent['status'] | undefined,
    page,
  }
  const list = useQuery({
    queryKey: ['agents', query],
    queryFn: () => unwrap(api.GET('/agents', { params: { query } })),
    placeholderData: keepPreviousData,
  })

  return { filters, ...url, page, list }
}

/** One agent for the edit form. */
export function useAgentToEdit(id: number) {
  return useQuery({
    queryKey: ['agents', 'edit', id],
    queryFn: () => unwrap(api.GET('/agents/{id}', { params: { path: { id } } })),
    ...forEditing,
  })
}

/** The form for a new agent, or for one that is already saved. */
export function useAgentForm(saved?: Agent) {
  const navigate = useNavigate()
  const showToast = useToast()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (input: Schemas['AgentInput']) =>
      unwrap(
        saved
          ? // The API never sends a password back, so an empty one counts as unchanged.
            api.PATCH('/agents/{id}', { params: { path: { id: saved.id } }, body: changes(input, { ...saved, password: '' }) })
          : api.POST('/agents', { body: input }),
      ),
    onSuccess: async (agent) => {
      showToast({ tone: 'success', text: `${agent.name} is saved.` })
      await navigate('/admin/agents')
      await queryClient.invalidateQueries({ queryKey: ['agents'] })
    },
  })

  return useApiForm(mutation, ['name', 'email', 'phone', 'password'], (values) => ({
    name: text(values, 'name'),
    email: text(values, 'email'),
    phone: text(values, 'phone'),
    password: text(values, 'password'),
  }))
}

/** Switches an agent's account off, or on again. */
export function useAgentSwitch({ id, status }: Agent, onDone: (agent: Agent) => void) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => {
      const request = { params: { path: { id } } }
      return unwrap(status === 'active' ? api.POST('/agents/{id}/deactivate', request) : api.POST('/agents/{id}/activate', request))
    },
    onSuccess: async (agent) => {
      onDone(agent)
      await queryClient.invalidateQueries({ queryKey: ['agents'] })
    },
  })
}
