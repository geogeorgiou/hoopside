import { CATALOG_ID, catalogDefinitions } from '@hoopside/surfaces'
import { expect, it } from 'vite-plus/test'

import { catalog } from '@/features/surfaces/catalog'

it('draws every component the agent may use', () => {
  expect(catalog.id).toBe(CATALOG_ID)
  expect([...catalog.components.keys()].toSorted()).toEqual(
    Object.keys(catalogDefinitions).toSorted(),
  )
})
