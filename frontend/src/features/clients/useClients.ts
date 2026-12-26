import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api, unwrap, type Schemas } from '../../api/client'
import { text, useApiForm } from '../../lib/useApiForm'
import { useDebounced } from '../../lib/useDebounced'

export type Client = Schemas['Client']

/** Lets staff look up a client while they type. */
export function useClientSearch() {
  const [search, setSearch] = useState('')
  const q = useDebounced(search).trim()
  const results = useQuery({
    queryKey: ['clients', q],
    queryFn: () => unwrap(api.GET('/clients', { params: { query: { q, 'per-page': 5 } } })),
    enabled: q !== '',
    placeholderData: keepPreviousData,
  })

  return { search, setSearch, hasSearched: q !== '', results }
}

/** The form that adds a walk-in client. */
export function useNewClient(onAdded: (client: Client) => void) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (body: Schemas['ClientInput']) => unwrap(api.POST('/clients', { body })),
    onSuccess: async (client) => {
      onAdded(client)
      await queryClient.invalidateQueries({ queryKey: ['clients'] })
    },
  })

  return useApiForm(mutation, ['name', 'email', 'phone'], (values) => ({
    name: text(values, 'name'),
    email: text(values, 'email'),
    phone: text(values, 'phone'),
  }))
}
