import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, unwrap, type Schemas } from '../../api/client'
import { useToast } from '../../components/ui/useToast'
import { changes } from '../../lib/editing'
import { number, text, useApiForm } from '../../lib/useApiForm'
import { useRentalRefresh } from '../rentals/useRentals'
import { motorcycleName, type Motorcycle } from './labels'

type MotorcycleInput = Schemas['MotorcycleInput']

const fields = [
  'plate_number',
  'brand',
  'model',
  'year',
  'category',
  'engine_cc',
  'daily_rate',
  'odometer_km',
  'status',
  'image_url',
  'description',
] as const

/** The form for a new motorcycle, or for one that is already saved. */
export function useMotorcycleForm(saved?: Motorcycle) {
  const [picture, setPicture] = useState(saved?.image_url ?? '')
  const navigate = useNavigate()
  const showToast = useToast()
  const refresh = useRentalRefresh()

  const mutation = useMutation({
    mutationFn: (input: MotorcycleInput) =>
      unwrap(
        saved
          ? api.PATCH('/motorcycles/{id}', { params: { path: { id: saved.id } }, body: changes(input, saved) })
          : api.POST('/motorcycles', { body: input }),
      ),
    onSuccess: async (motorcycle) => {
      showToast({ tone: 'success', text: `${motorcycleName(motorcycle)} is saved.` })
      await navigate('/admin/motorcycles')
      await refresh()
    },
  })
  const form = useApiForm(mutation, fields, (values) => ({
    plate_number: text(values, 'plate_number'),
    brand: text(values, 'brand'),
    model: text(values, 'model'),
    year: number(text(values, 'year')),
    category: text(values, 'category') as MotorcycleInput['category'],
    engine_cc: number(text(values, 'engine_cc')),
    daily_rate: text(values, 'daily_rate'),
    odometer_km: number(text(values, 'odometer_km')),
    status: text(values, 'status') as MotorcycleInput['status'],
    image_url: picture,
    description: text(values, 'description'),
  }))

  return { form, picture, setPicture }
}
